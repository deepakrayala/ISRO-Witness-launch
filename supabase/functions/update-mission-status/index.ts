import { jsonResponse, verifyCronRequest } from '../_shared/security.ts';
import { createServiceClient, logMonitoringEvent } from '../_shared/supabaseClient.ts';

/**
 * update-mission-status (Scheduled every 15 minutes via Supabase Cron)
 * Keeps mission statuses consistent (e.g., archives confirmed launches whose
 * launch_time has passed by more than 24 hours, closes stale alerts).
 * Never assumes a tentative/unknown launch actually lifted off.
 */
Deno.serve(async (req) => {
  const authError = verifyCronRequest(req);
  if (authError) return authError;

  const supabase = createServiceClient();
  const cutoffIso = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();

  // Only transition missions whose launch time was OFFICIAL_CONFIRMED and >24h ago
  const { data: candidates, error: fetchErr } = await supabase
    .from('missions')
    .select('id, mission_name, launch_time')
    .eq('mission_status', 'upcoming')
    .eq('date_confidence', 'OFFICIAL_CONFIRMED')
    .not('launch_time', 'is', null)
    .lt('launch_time', cutoffIso);

  if (fetchErr) {
    await logMonitoringEvent(supabase, 'update-mission-status', 'ERROR', fetchErr.message);
    return jsonResponse({ error: fetchErr.message }, 500);
  }

  let archivedCount = 0;

  for (const mission of candidates ?? []) {
    const { error: updErr } = await supabase
      .from('missions')
      .update({ mission_status: 'completed' })
      .eq('id', mission.id);

    if (!updErr) {
      archivedCount++;
      await supabase
        .from('registration_status')
        .update({ status: 'CLOSED', last_checked_at: new Date().toISOString() })
        .eq('mission_id', mission.id);

      await supabase
        .from('registration_alerts')
        .update({ alert_status: 'CLOSED', next_reminder_at: null })
        .eq('mission_id', mission.id)
        .eq('alert_status', 'ACTIVE');
    }
  }

  await logMonitoringEvent(
    supabase,
    'update-mission-status',
    'SUCCESS',
    archivedCount > 0 ? `Archived ${archivedCount} confirmed past missions.` : null
  );

  return jsonResponse({
    function: 'update-mission-status',
    checkedAt: new Date().toISOString(),
    archivedCount,
  });
});
