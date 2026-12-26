import { jsonResponse, parseJsonBody, verifyCronRequest } from '../_shared/security.ts';
import { createServiceClient, logMonitoringEvent } from '../_shared/supabaseClient.ts';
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
      'id, mission_name, expected_launch_date, expected_launch_window, date_confidence, has_source_disagreement'
    )
    .in('mission_status', ['upcoming', 'postponed']);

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

    if (dateChanged || outcome.hasDisagreement !== mission.has_source_disagreement) {
      const { error: updErr } = await supabase
        .from('missions')
        .update({
          expected_launch_date: outcome.bestDate,
          expected_launch_window: outcome.bestWindow,
          date_confidence: outcome.bestConfidence,
          has_source_disagreement: outcome.hasDisagreement,
          disagreement_summary: outcome.disagreementSummary,
        })
        .eq('id', mission.id);

      if (!updErr) updatedCount++;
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
