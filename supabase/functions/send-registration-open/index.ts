import { sendFcmWebPush } from '../_shared/fcm.ts';
import {
  buildRegistrationOpenMessage,
  buildUniqueEventId,
  computeNextReminderIso,
  DEFAULT_REMINDER_INTERVAL_HOURS,
} from '../_shared/reminderLogic.ts';
import { jsonResponse, parseJsonBody, verifyCronRequest } from '../_shared/security.ts';
import { createServiceClient, logMonitoringEvent } from '../_shared/supabaseClient.ts';

interface OpenEventBody {
  missionId?: string;
  dryRun?: boolean;
}

/**
 * send-registration-open (Internal protected Edge Function)
 * Invoked ONLY when monitor-registration detects a genuine transition to OPEN.
 * Creates per-user registration alerts, sends immediate push notifications,
 * records idempotent notification_history events, and schedules the 48h reminder.
 */
Deno.serve(async (req) => {
  const authError = verifyCronRequest(req);
  if (authError) return authError;

  const body = await parseJsonBody<OpenEventBody>(req);
  const dryRun = body.dryRun === true;
  if (!body.missionId) {
    return jsonResponse({ error: 'missionId is required.' }, 400);
  }

  const supabase = createServiceClient();
  const nowIso = new Date().toISOString();

  // Verify mission & confirm registration status is genuinely OPEN
  const [{ data: mission }, { data: regStatus }] = await Promise.all([
    supabase
      .from('missions')
      .select('id, mission_name, slug, mission_status')
      .eq('id', body.missionId)
      .maybeSingle(),
    supabase
      .from('registration_status')
      .select('status, registration_url')
      .eq('mission_id', body.missionId)
      .maybeSingle(),
  ]);

  if (!mission || !regStatus || regStatus.status !== 'OPEN') {
    return jsonResponse(
      {
        skipped: true,
        reason: 'Mission not found or official registration status is not OPEN.',
      },
      200
    );
  }

  // Fetch opted-in users with active push preferences
  const { data: prefsList } = await supabase
    .from('notification_preferences')
    .select('user_id, push_enabled, repeat_reminders_enabled, reminder_interval_hours')
    .eq('push_enabled', true);

  const msg = buildRegistrationOpenMessage(mission.mission_name);
  let sentCount = 0;
  let skippedDuplicates = 0;
  let cleanedTokens = 0;

  for (const pref of prefsList ?? []) {
    const intervalHours = pref.reminder_interval_hours ?? DEFAULT_REMINDER_INTERVAL_HOURS;
    const uniqueEventId = buildUniqueEventId(
      pref.user_id,
      mission.id,
      'REGISTRATION_OPEN',
      1
    );

    // Ensure alert exists for this user + mission
    const { data: alert } = await supabase
      .from('registration_alerts')
      .upsert(
        {
          user_id: pref.user_id,
          mission_id: mission.id,
          alert_status: 'ACTIVE',
          acknowledged: false,
          registered: false,
          first_notification_at: nowIso,
          next_reminder_at: pref.repeat_reminders_enabled
            ? computeNextReminderIso(nowIso, intervalHours)
            : null,
          reminder_count: 1,
        },
        { onConflict: 'user_id,mission_id', ignoreDuplicates: true }
      )
      .select('id')
      .maybeSingle();

    const alertId = alert?.id ?? '';

    // Idempotency check via unique_event_id in notification_history
    const { error: historyInsertErr } = await supabase
      .from('notification_history')
      .insert({
        user_id: pref.user_id,
        mission_id: mission.id,
        notification_type: 'REGISTRATION_OPEN',
        sent_at: nowIso,
        delivery_status: dryRun ? 'SKIPPED' : 'PENDING',
        unique_event_id: uniqueEventId,
      });

    if (historyInsertErr) {
      // Duplicate event — do not re-send!
      skippedDuplicates++;
      continue;
    }

    const { data: devices } = await supabase
      .from('push_subscriptions')
      .select('id, device_token')
      .eq('user_id', pref.user_id)
      .eq('is_active', true);

    let anySuccess = false;
    for (const dev of devices ?? []) {
      const sendRes = await sendFcmWebPush(
        {
          token: dev.device_token,
          title: msg.title,
          body: msg.body,
          url: regStatus.registration_url || 'https://lvg.shar.gov.in/VSCREGISTRATION/index.jsp',
          missionId: mission.id,
          missionSlug: mission.slug,
          alertId,
          tag: `reg-open-${mission.id}`,
        },
        { dryRun }
      );

      if (sendRes.ok) {
        anySuccess = true;
      } else if (sendRes.invalidToken) {
        await supabase
          .from('push_subscriptions')
          .update({ is_active: false, last_error: sendRes.error ?? 'Invalid FCM token' })
          .eq('id', dev.id);
        cleanedTokens++;
      }
    }

    await supabase
      .from('notification_history')
      .update({
        delivery_status: dryRun ? 'SKIPPED' : anySuccess ? 'SENT' : 'FAILED',
      })
      .eq('unique_event_id', uniqueEventId);

    if (anySuccess) sentCount++;
  }

  await logMonitoringEvent(
    supabase,
    'send-registration-open',
    'SUCCESS',
    `Processed mission ${mission.mission_name}: sent=${sentCount}, duplicates=${skippedDuplicates}, cleanedTokens=${cleanedTokens}`
  );

  return jsonResponse({
    function: 'send-registration-open',
    missionId: mission.id,
    dryRun,
    sentCount,
    skippedDuplicates,
    cleanedTokens,
  });
});
