import { sendFcmWebPush } from '../_shared/fcm.ts';
import {
  buildUniqueEventId,
  computeNextReminderIso,
  DEFAULT_REMINDER_INTERVAL_HOURS,
} from '../_shared/reminderLogic.ts';
import { jsonResponse, parseJsonBody, verifyCronRequest } from '../_shared/security.ts';
import { createServiceClient, logMonitoringEvent } from '../_shared/supabaseClient.ts';

interface ProcessRemindersBody {
  dryRun?: boolean;
  batchLimit?: number;
}

interface ClaimedReminder {
  alert_id: string;
  user_id: string;
  mission_id: string;
  mission_name: string;
  mission_slug: string;
  mission_status: string;
  registration_status: string;
  registration_url: string;
  reminder_count: number;
  reminder_interval_hours: number;
  push_enabled: boolean;
  repeat_reminders_enabled: boolean;
}

/**
 * process-reminders (Scheduled every 5 minutes via Supabase Cron)
 * Runs entirely server-side — works even when the Vercel frontend is closed.
 * Uses PostgreSQL FOR UPDATE SKIP LOCKED via claim_due_reminders() so
 * concurrent cron executions can never send duplicate notifications.
 */
Deno.serve(async (req) => {
  const authError = verifyCronRequest(req);
  if (authError) return authError;

  const body = await parseJsonBody<ProcessRemindersBody>(req);
  const dryRun = body.dryRun === true;
  const batchLimit = Math.min(Math.max(Number(body.batchLimit ?? 50), 1), 200);
  const supabase = createServiceClient();
  const nowIso = new Date().toISOString();

  const { data: claimed, error: claimErr } = await supabase.rpc('claim_due_reminders', {
    batch_limit: batchLimit,
  });

  if (claimErr) {
    await logMonitoringEvent(supabase, 'process-reminders', 'ERROR', claimErr.message);
    return jsonResponse({ error: claimErr.message }, 500);
  }

  const rows = (claimed ?? []) as ClaimedReminder[];
  let sentCount = 0;
  let skippedCount = 0;
  let cleanedTokens = 0;

  for (const item of rows) {
    const nextSequence = item.reminder_count + 1;
    const uniqueEventId = buildUniqueEventId(
      item.user_id,
      item.mission_id,
      'REMINDER',
      nextSequence
    );

    // Reserve idempotent event slot in notification_history
    const { error: reserveErr } = await supabase.from('notification_history').insert({
      user_id: item.user_id,
      mission_id: item.mission_id,
      notification_type: 'REMINDER',
      sent_at: nowIso,
      delivery_status: dryRun ? 'SKIPPED' : 'PENDING',
      unique_event_id: uniqueEventId,
    });

    if (reserveErr) {
      // Already processed by a previous or concurrent execution
      await supabase
        .from('registration_alerts')
        .update({ locked_until: null })
        .eq('id', item.alert_id);
      skippedCount++;
      continue;
    }

    const { data: devices } = await supabase
      .from('push_subscriptions')
      .select('id, device_token')
      .eq('user_id', item.user_id)
      .eq('is_active', true);

    let anySuccess = false;
    let shouldRetry = false;

    for (const dev of devices ?? []) {
      const sendRes = await sendFcmWebPush(
        {
          token: dev.device_token,
          title: '🚀 Reminder: ISRO Registration Still OPEN',
          body: `Launch View Gallery registration for ${item.mission_name} at Sriharikota is still OPEN. Mark as registered or acknowledge to stop reminders.`,
          url: `/launches/${item.mission_slug}`,
          missionId: item.mission_id,
          missionSlug: item.mission_slug,
          alertId: item.alert_id,
          tag: `reg-reminder-${item.mission_id}`,
        },
        { dryRun }
      );

      if (sendRes.ok) {
        anySuccess = true;
      } else if (sendRes.invalidToken) {
        await supabase
          .from('push_subscriptions')
          .update({ is_active: false, last_error: sendRes.error ?? 'Invalid token' })
          .eq('id', dev.id);
        cleanedTokens++;
      } else if (sendRes.retryable) {
        shouldRetry = true;
      }
    }

    await supabase
      .from('notification_history')
      .update({
        delivery_status: dryRun ? 'SKIPPED' : anySuccess ? 'SENT' : 'FAILED',
      })
      .eq('unique_event_id', uniqueEventId);

    const intervalHours = item.reminder_interval_hours || DEFAULT_REMINDER_INTERVAL_HOURS;
    const nextReminderAt = shouldRetry && !anySuccess
      ? new Date(Date.now() + 30 * 60 * 1000).toISOString() // Retry transient errors in 30m
      : computeNextReminderIso(nowIso, intervalHours);

    await supabase
      .from('registration_alerts')
      .update({
        reminder_count: anySuccess || dryRun ? nextSequence : item.reminder_count,
        next_reminder_at: nextReminderAt,
        locked_until: null,
      })
      .eq('id', item.alert_id);

    if (anySuccess) sentCount++;
  }

  await logMonitoringEvent(
    supabase,
    'process-reminders',
    'SUCCESS',
    `Processed=${rows.length}, sent=${sentCount}, skipped=${skippedCount}, cleanedTokens=${cleanedTokens}`
  );

  return jsonResponse({
    function: 'process-reminders',
    checkedAt: nowIso,
    claimedCount: rows.length,
    sentCount,
    skippedCount,
    cleanedTokens,
    dryRun,
  });
});
