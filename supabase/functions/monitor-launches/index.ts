import { OFFICIAL_SOURCES } from '../_shared/constants.ts';
import { fetchWithRetry } from '../_shared/http.ts';
import { jsonResponse, parseJsonBody, verifyCronRequest } from '../_shared/security.ts';
import { createServiceClient, logMonitoringEvent } from '../_shared/supabaseClient.ts';
import { stripHtmlTags } from '../_shared/verification.ts';

interface MonitorRequestBody {
  dryRun?: boolean;
}

/**
 * monitor-launches (Scheduled every 15 minutes via Supabase Cron)
 * Checks official ISRO, Department of Space, PIB, and SDSC SHAR pages
 * and logs availability and content snapshots safely without inventing dates.
 */
Deno.serve(async (req) => {
  const authError = verifyCronRequest(req);
  if (authError) return authError;

  const body = await parseJsonBody<MonitorRequestBody>(req);
  const dryRun = body.dryRun === true;
  const supabase = createServiceClient();

  const missionSources = OFFICIAL_SOURCES.filter((s) => s.sourceType !== 'lvg_portal');
  const results: Array<{ source: string; status: string; message?: string }> = [];

  for (const source of missionSources) {
    if (dryRun) {
      await logMonitoringEvent(
        supabase,
        source.name,
        'SKIPPED',
        'Dry-run mode enabled: external fetch skipped.'
      );
      results.push({ source: source.name, status: 'SKIPPED', message: 'dryRun' });
      continue;
    }

    const res = await fetchWithRetry(source.url, { timeoutMs: 12000, retries: 2 });

    if (!res.ok) {
      const reason = res.blockedReason ?? res.error ?? `HTTP ${res.status}`;
      await logMonitoringEvent(
        supabase,
        source.name,
        res.blockedReason ? 'WARNING' : 'ERROR',
        reason
      );
      results.push({
        source: source.name,
        status: res.blockedReason ? 'WARNING' : 'ERROR',
        message: reason,
      });
      continue;
    }

    // Parse safely for vehicle keywords without inventing dates.
    const plainText = stripHtmlTags(res.text);
    const hasLaunchKeywords = /\b(PSLV|GSLV|LVM3|SSLV|Gaganyaan|SHAR|Sriharikota)\b/i.test(
      plainText
    );

    if (!hasLaunchKeywords) {
      await logMonitoringEvent(
        supabase,
        source.name,
        'WARNING',
        'Fetched successfully, but expected launch keywords were not reliably detected.'
      );
      results.push({
        source: source.name,
        status: 'WARNING',
        message: 'Keywords not detected; manual parser review advised.',
      });
      continue;
    }

    // Update last_verified_at for matching stored official sources
    await supabase
      .from('launch_sources')
      .update({ last_verified_at: new Date().toISOString() })
      .eq('source_url', source.url);

    await logMonitoringEvent(supabase, source.name, 'SUCCESS', null);
    results.push({ source: source.name, status: 'SUCCESS' });
  }

  return jsonResponse({
    function: 'monitor-launches',
    dryRun,
    checkedAt: new Date().toISOString(),
    results,
  });
});
