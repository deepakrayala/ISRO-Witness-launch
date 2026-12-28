import { jsonResponse, parseJsonBody, verifyCronRequest } from '../_shared/security.ts';
import { createServiceClient, logMonitoringEvent } from '../_shared/supabaseClient.ts';
import { sendFcmWebPush } from '../_shared/fcm.ts';
import {
  buildPostponementEventKey,
  classifyMissionStatus,
} from '../_shared/postponementLogic.ts';
import {
  resolveMissionSchedule,
  type SourceRecordForVerification,
} from '../_shared/verification.ts';

interface VerifyRequestBody {
  missionId?: string;
}

/**
 * verify-launch-sources (Scheduled every 30 minutes via Supabase Cron)
 * Evaluates all stored launch_sources per mission, enforces official-source
 * priority, flags disagreements, and records date change history.
 */
Deno.serve(async (req) => {
  const authError = verifyCronRequest(req);
  if (authError) return authError;

  const body = await parseJsonBody<VerifyRequestBody>(req);
  const supabase = createServiceClient();

  let query = supabase
    .from('missions')
    .select(
      'id, slug, mission_name, mission_status, expected_launch_date, expected_launch_window, original_launch_date, original_launch_window, postponement_count, date_confidence, has_source_disagreement, cancellation_verified'
    )
    .in('mission_status', ['upcoming', 'postponed', 'delayed', 'unknown']);

  if (body.missionId) {
    query = query.eq('id', body.missionId);
  }

  const { data: missions, error: missionsError } = await query;
  if (missionsError) {
    await logMonitoringEvent(supabase, 'verify-launch-sources', 'ERROR', missionsError.message);
    return jsonResponse({ error: missionsError.message }, 500);
  }

  let updatedCount = 0;
  let disagreementsFound = 0;

  for (const mission of missions ?? []) {
    const { data: sources, error: srcErr } = await supabase
      .from('launch_sources')
      .select(
        'source_name, source_url, source_type, reported_launch_date, reported_launch_window, confidence_level, publication_date'
      )
      .eq('mission_id', mission.id);

    if (srcErr) {
      await logMonitoringEvent(
        supabase,
        `verify:${mission.mission_name}`,
        'ERROR',
        srcErr.message
      );
      continue;
    }

    const outcome = resolveMissionSchedule((sources ?? []) as SourceRecordForVerification[]);
    if (outcome.hasDisagreement) disagreementsFound++;

    const dateChanged =
      outcome.bestDate !== mission.expected_launch_date ||
      outcome.bestWindow !== mission.expected_launch_window ||
      outcome.bestConfidence !== mission.date_confidence;

    if (dateChanged && outcome.winningSourceUrl) {
      await supabase.from('mission_date_history').insert({
        mission_id: mission.id,
        previous_date: mission.expected_launch_date,
        new_date: outcome.bestDate,
        previous_window: mission.expected_launch_window,
        new_window: outcome.bestWindow,
        previous_confidence: mission.date_confidence,
        new_confidence: outcome.bestConfidence,
        source_url: outcome.winningSourceUrl,
        reason: outcome.hasDisagreement
          ? 'Updated with conflict warning from verify-launch-sources.'
          : 'Updated from highest-priority verified source.',
      });
    }

    let nextPostponementCount = Number(mission.postponement_count ?? 0);

    // Record a distinct postponement ONLY when a genuine previous->new date change occurs
    const hasPreviousSchedule = Boolean(
      mission.expected_launch_date || mission.expected_launch_window
    );
    const hasNewSchedule = Boolean(outcome.bestDate || outcome.bestWindow);
    const scheduleMoved =
      hasPreviousSchedule &&
      hasNewSchedule &&
      (outcome.bestDate !== mission.expected_launch_date ||
        outcome.bestWindow !== mission.expected_launch_window);

    if (scheduleMoved && outcome.winningSourceUrl) {
      const prevVal = mission.expected_launch_date ?? mission.expected_launch_window;
      const newVal = outcome.bestDate ?? outcome.bestWindow;
      const eventKey = buildPostponementEventKey(mission.id, prevVal, newVal);

      const { error: ppErr } = await supabase.from('mission_postponements').insert({
        mission_id: mission.id,
        event_key: eventKey,
        previous_date: mission.expected_launch_date,
        previous_window: mission.expected_launch_window,
        new_date: outcome.bestDate,
        new_window: outcome.bestWindow,
        reason: outcome.hasDisagreement
          ? 'Schedule changed with conflicting source estimates.'
          : 'Schedule change detected from verified source.',
        source_url: outcome.winningSourceUrl,
        verification_level:
          outcome.bestConfidence === 'OFFICIAL_CONFIRMED' ||
          outcome.bestConfidence === 'OFFICIAL_TARGET'
            ? 'OFFICIAL_CONFIRMED'
            : 'REPORTED',
      });

      // Only increment count when a brand-new event_key row was inserted (no duplicate counting)
      if (!ppErr) {
        nextPostponementCount += 1;
      }
    }

    const classified = classifyMissionStatus({
      currentStatus: mission.mission_status,
      postponementCount: nextPostponementCount,
      isCompletedVerified: false,
      isInProgress: mission.mission_status === 'in_progress',
      isCancelledOfficial: Boolean(mission.cancellation_verified),
      isCancelledReported: false,
      hasSufficientEvidence: Boolean(outcome.bestDate || outcome.bestWindow || (sources ?? []).length > 0),
    });

    if (dateChanged || outcome.hasDisagreement !== mission.has_source_disagreement || nextPostponementCount !== mission.postponement_count) {
      const { error: updErr } = await supabase
        .from('missions')
        .update({
          expected_launch_date: outcome.bestDate,
          expected_launch_window: outcome.bestWindow,
          original_launch_date: mission.original_launch_date ?? mission.expected_launch_date,
          original_launch_window: mission.original_launch_window ?? mission.expected_launch_window,
          postponement_count: nextPostponementCount,
          mission_status: classified.status,
          status_verification_level: classified.verificationLevel,
          date_confidence: outcome.bestConfidence,
          has_source_disagreement: outcome.hasDisagreement,
          disagreement_summary: outcome.disagreementSummary,
        })
        .eq('id', mission.id);

      if (!updErr) {
        updatedCount++;

        // Send immediate FCM push when an OFFICIAL_CONFIRMED launch date is newly announced or revised
        const becameConfirmed =
          outcome.bestConfidence === 'OFFICIAL_CONFIRMED' &&
          Boolean(outcome.bestDate) &&
          (mission.date_confidence !== 'OFFICIAL_CONFIRMED' ||
            mission.expected_launch_date !== outcome.bestDate);

        if (becameConfirmed && outcome.bestDate) {
          const { data: prefsList } = await supabase
            .from('notification_preferences')
            .select('user_id')
            .eq('push_enabled', true);

          for (const pref of prefsList ?? []) {
            const uniqueEventId = `CONFIRMED_DATE:${mission.id}:${pref.user_id}:${outcome.bestDate}`;
            const { error: histErr } = await supabase.from('notification_history').insert({
              user_id: pref.user_id,
              mission_id: mission.id,
              notification_type: 'CONFIRMED_DATE',
              sent_at: new Date().toISOString(),
              delivery_status: 'PENDING',
              unique_event_id: uniqueEventId,
            });
            if (histErr) continue; // Already notified for this confirmed date

            const { data: devices } = await supabase
              .from('push_subscriptions')
              .select('id, device_token')
              .eq('user_id', pref.user_id)
              .eq('is_active', true);

            let anySent = false;
            for (const dev of devices ?? []) {
              const sendRes = await sendFcmWebPush({
                token: dev.device_token,
                title: 'ISRO Launch Date CONFIRMED!',
                body: `Official launch date announced for ${mission.mission_name}: ${outcome.bestDate}. Countdown is now live!`,
                url: `/launches/${mission.slug}`,
                missionId: mission.id,
                missionSlug: mission.slug,
                alertId: '',
                tag: `confirmed-date-${mission.id}`,
              });
              if (sendRes.ok) {
                anySent = true;
              } else if (sendRes.invalidToken) {
                await supabase
                  .from('push_subscriptions')
                  .update({ is_active: false, last_error: sendRes.error ?? 'Invalid token' })
                  .eq('id', dev.id);
              }
            }

            await supabase
              .from('notification_history')
              .update({ delivery_status: anySent ? 'SENT' : 'FAILED' })
              .eq('unique_event_id', uniqueEventId);
          }
        }
      }
    }
  }

  await logMonitoringEvent(supabase, 'verify-launch-sources', 'SUCCESS', null);

  return jsonResponse({
    function: 'verify-launch-sources',
    checkedAt: new Date().toISOString(),
    missionsEvaluated: (missions ?? []).length,
    updatedCount,
    disagreementsFound,
  });
});
