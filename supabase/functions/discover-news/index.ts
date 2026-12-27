import { DISCOVERY_QUERIES, TRUSTED_NEWS_DOMAINS } from '../_shared/constants.ts';
import { fetchWithRetry } from '../_shared/http.ts';
import { jsonResponse, parseJsonBody, verifyCronRequest } from '../_shared/security.ts';
import { createServiceClient, logMonitoringEvent } from '../_shared/supabaseClient.ts';
import { extractTentativeWindowFromText, isTrustedDomain } from '../_shared/verification.ts';

interface DiscoverRequestBody {
  dryRun?: boolean;
  maxQueries?: number;
}

interface GoogleCseItem {
  title?: string;
  link?: string;
  snippet?: string;
  displayLink?: string;
}

interface GoogleCseResponse {
  items?: GoogleCseItem[];
}

/**
 * discover-news (Scheduled every 30-60 minutes via Supabase Cron)
 * Uses Google Programmable Search Engine (CSE) API to discover reports from
 * trusted sources. Snippets are NEVER treated as confirmed proof — discovered
 * URLs are stored with UNKNOWN/REPORTED confidence pending page verification.
 */
Deno.serve(async (req) => {
  const authError = verifyCronRequest(req);
  if (authError) return authError;

  const body = await parseJsonBody<DiscoverRequestBody>(req);
  const dryRun = body.dryRun === true;
  const maxQueries = Math.min(Math.max(Number(body.maxQueries ?? 3), 1), 6);
  const supabase = createServiceClient();

  const apiKey = Deno.env.get('GOOGLE_CSE_API_KEY');
  const cseId = Deno.env.get('GOOGLE_CSE_CX');

  if (dryRun || !apiKey || !cseId) {
    const message = dryRun
      ? 'Dry-run mode enabled: Google CSE search skipped.'
      : 'GOOGLE_CSE_API_KEY or GOOGLE_CSE_CX is not configured in Supabase secrets.';
    await logMonitoringEvent(supabase, 'google-cse-news-discovery', 'SKIPPED', message);
    return jsonResponse({
      function: 'discover-news',
      status: 'SKIPPED',
      reason: message,
      discoveredCount: 0,
    });
  }

  // Load existing upcoming missions to associate discovered URLs
  const { data: missions } = await supabase
    .from('missions')
    .select('id, mission_name, launch_vehicle')
    .in('mission_status', ['upcoming', 'postponed']);

  let discoveredCount = 0;
  let errorsCount = 0;
  const seenUrls = new Set<string>();

  for (const query of DISCOVERY_QUERIES.slice(0, maxQueries)) {
    const endpoint = new URL('https://www.googleapis.com/customsearch/v1');
    endpoint.searchParams.set('key', apiKey);
    endpoint.searchParams.set('cx', cseId);
    endpoint.searchParams.set('q', query);
    endpoint.searchParams.set('num', '5');
    endpoint.searchParams.set('dateRestrict', 'd30');

    const res = await fetchWithRetry(endpoint.toString(), { timeoutMs: 10000, retries: 1 });
    if (!res.ok) {
      errorsCount++;
      await logMonitoringEvent(
        supabase,
        `google-cse:${query}`,
        res.blockedReason ? 'WARNING' : 'ERROR',
        res.blockedReason ?? res.error ?? `HTTP ${res.status}`
      );
      continue;
    }

    let payload: GoogleCseResponse;
    try {
      payload = JSON.parse(res.text) as GoogleCseResponse;
    } catch {
      errorsCount++;
      await logMonitoringEvent(
        supabase,
        `google-cse:${query}`,
        'ERROR',
        'Invalid JSON returned from Google CSE.'
      );
      continue;
    }

    for (const item of payload.items ?? []) {
      const link = item.link?.trim();
      if (!link || seenUrls.has(link)) continue;
      if (!isTrustedDomain(link, TRUSTED_NEWS_DOMAINS)) continue;
      seenUrls.add(link);

      const textToMatch = `${item.title ?? ''} ${item.snippet ?? ''}`.toLowerCase();
      const matchedMission = (missions ?? []).find((m) => {
        const nameMatch = textToMatch.includes(m.mission_name.toLowerCase());
        const vehicleToken = m.launch_vehicle.split(/[\s-]/)[0]?.toLowerCase() ?? '';
        const vehicleMatch = vehicleToken.length >= 4 && textToMatch.includes(vehicleToken);
        return nameMatch || vehicleMatch;
      });

      if (!matchedMission) continue;

      const isOfficial =
        link.includes('isro.gov.in') ||
        link.includes('shar.gov.in') ||
        link.includes('pib.gov.in');

      const tentativeWindow = extractTentativeWindowFromText(`${item.title ?? ''} ${item.snippet ?? ''}`);

      // IMPORTANT: Discovery snippets never grant OFFICIAL_CONFIRMED or OPEN registration.
      // Approximate phrases (e.g. "mid-January 2027", "Q1 2027") are preserved as estimates only.
      const { error: upsertErr } = await supabase.from('launch_sources').upsert(
        {
          mission_id: matchedMission.id,
          source_name: item.displayLink ?? new URL(link).hostname,
          source_url: link,
          source_type: isOfficial ? 'isro_official' : 'news_media',
          reported_launch_date: null,
          reported_launch_window: tentativeWindow ? `Expected around ${tentativeWindow}` : null,
          confidence_level: 'REPORTED',
          publication_date: null,
          last_verified_at: new Date().toISOString(),
        },
        { onConflict: 'mission_id,source_url', ignoreDuplicates: true }
      );

      if (!upsertErr) {
        discoveredCount++;
      }
    }
  }

  await logMonitoringEvent(
    supabase,
    'google-cse-news-discovery',
    errorsCount > 0 ? 'WARNING' : 'SUCCESS',
    errorsCount > 0 ? `${errorsCount} search queries failed.` : null
  );

  return jsonResponse({
    function: 'discover-news',
    checkedAt: new Date().toISOString(),
    discoveredCount,
    errorsCount,
  });
});
