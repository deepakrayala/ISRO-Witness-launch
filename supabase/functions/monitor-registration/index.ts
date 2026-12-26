import { LVG_PORTAL_URL } from '../_shared/constants.ts';
import { fetchWithRetry } from '../_shared/http.ts';
import { jsonResponse, parseJsonBody, verifyCronRequest } from '../_shared/security.ts';
import { createServiceClient, logMonitoringEvent } from '../_shared/supabaseClient.ts';
import { stripHtmlTags } from '../_shared/verification.ts';

interface RegCheckBody {
  dryRun?: boolean;
}

type RegStatus = 'OPEN' | 'CLOSED' | 'NOT_YET_OPEN' | 'UNKNOWN';

/**
 * Strictly parses the official SDSC SHAR LVG portal text.
 * Never infers OPEN from news reports or launch dates.
 * If uncertain or ambiguous, returns UNKNOWN.
 */
function parseOfficialLvgPortal(html: string): { status: RegStatus; note: string } {
  const text = stripHtmlTags(html).toLowerCase();

  if (text.length < 120) {
    return {
      status: 'UNKNOWN',
      note: 'Portal response was too short to verify registration state reliably.',
    };
  }

  const explicitlyOpen =
    text.includes('registration is open') ||
    text.includes('click here to register') ||
    text.includes('register now for') ||
    text.includes('apply online');

  const explicitlyClosed =
    text.includes('registration is closed') ||
    text.includes('registration closed') ||
    text.includes('no active launch') ||
    text.includes('seats are full');

  if (explicitlyOpen && !explicitlyClosed) {
    return {
      status: 'OPEN',
      note: 'Official LVG portal text explicitly indicates registration is open.',
    };
  }

  if (explicitlyClosed && !explicitlyOpen) {
    return {
      status: 'CLOSED',
      note: 'Official LVG portal text explicitly indicates registration is closed or inactive.',
    };
  }

  return {
    status: 'UNKNOWN',
    note: 'Could not unambiguously determine registration state from official portal HTML.',
  };
}

/**
 * monitor-registration (Scheduled every 10-15 minutes via Supabase Cron)
 * Checks ONLY the official SDSC SHAR Launch View Gallery portal.
 * Never bypasses CAPTCHA/auth/access controls.
 * Never triggers false OPEN alerts if portal is unreachable or ambiguous.
 */
Deno.serve(async (req) => {
  const authError = verifyCronRequest(req);
  if (authError) return authError;

  const body = await parseJsonBody<RegCheckBody>(req);
  const dryRun = body.dryRun === true;
  const supabase = createServiceClient();

  const { data: upcomingMissions, error: missionErr } = await supabase
    .from('missions')
    .select('id, mission_name')
    .eq('mission_status', 'upcoming')
    .order('expected_launch_date', { ascending: true, nullsFirst: false })
    .limit(5);

  if (missionErr) {
    await logMonitoringEvent(supabase, 'lvg-portal', 'ERROR', missionErr.message);
    return jsonResponse({ error: missionErr.message }, 500);
  }

  if (dryRun) {
    await logMonitoringEvent(
      supabase,
      'lvg-portal',
      'SKIPPED',
      'Dry-run mode enabled: official LVG portal fetch skipped.'
    );
    return jsonResponse({
      function: 'monitor-registration',
      dryRun: true,
      status: 'SKIPPED',
      checkedAt: new Date().toISOString(),
    });
  }

  const fetchRes = await fetchWithRetry(LVG_PORTAL_URL, { timeoutMs: 12000, retries: 2 });
  const nowIso = new Date().toISOString();

  let parsedStatus: RegStatus = 'UNKNOWN';
  let parsedNote = '';

  if (!fetchRes.ok) {
    parsedStatus = 'UNKNOWN';
    parsedNote = fetchRes.blockedReason ?? fetchRes.error ?? `HTTP ${fetchRes.status}`;
    await logMonitoringEvent(
      supabase,
      'lvg-portal',
      fetchRes.blockedReason ? 'WARNING' : 'ERROR',
      parsedNote
    );
  } else {
    const parsed = parseOfficialLvgPortal(fetchRes.text);
    parsedStatus = parsed.status;
    parsedNote = parsed.note;
    await logMonitoringEvent(
      supabase,
      'lvg-portal',
      parsedStatus === 'UNKNOWN' ? 'WARNING' : 'SUCCESS',
      parsedStatus === 'UNKNOWN' ? parsedNote : null
    );
  }

  const transitions: Array<{ mission: string; from: string | null; to: RegStatus }> = [];
  const portalLower = fetchRes.ok ? fetchRes.text.toLowerCase() : '';

  // Avoid incorrect mission association: only apply an OPEN/CLOSED status to
  // the single mission explicitly named on the portal page, or to the single
  // nearest upcoming mission when the portal text does not disambiguate.
  const missionsToUpdate = (() => {
    const list = upcomingMissions ?? [];
    if (list.length <= 1) return list;
    const namedMatches = list.filter((m) =>
      portalLower.includes(m.mission_name.toLowerCase())
    );
    if (namedMatches.length > 0) return namedMatches;
    // Fallback strictly to the nearest upcoming mission (never bulk-open all 5)
    return [list[0]];
  })();

  for (const mission of missionsToUpdate) {
    const { data: existing } = await supabase
      .from('registration_status')
      .select('id, status')
      .eq('mission_id', mission.id)
      .maybeSingle();

    const prevStatus = existing?.status ?? null;

    await supabase.from('registration_status').upsert(
      {
        mission_id: mission.id,
        status: parsedStatus,
        registration_url: LVG_PORTAL_URL,
        last_checked_at: nowIso,
        evidence_url: fetchRes.ok ? fetchRes.finalUrl : null,
      },
      { onConflict: 'mission_id' }
    );

    if (prevStatus !== parsedStatus) {
      await supabase.from('registration_status_history').insert({
        mission_id: mission.id,
        previous_status: prevStatus,
        new_status: parsedStatus,
        evidence_url: fetchRes.ok ? fetchRes.finalUrl : null,
        note: parsedNote,
        changed_at: nowIso,
      });

      transitions.push({ mission: mission.mission_name, from: prevStatus, to: parsedStatus });

      // Trigger instant registration open alert ONLY on genuine transition to OPEN
      if (parsedStatus === 'OPEN' && prevStatus !== 'OPEN') {
        const supabaseUrl = Deno.env.get('SUPABASE_URL');
        const cronSecret = Deno.env.get('CRON_SECRET');
        if (supabaseUrl && cronSecret) {
          try {
            await fetch(`${supabaseUrl}/functions/v1/send-registration-open`, {
              method: 'POST',
              headers: {
                'Content-Type': 'application/json',
                'x-cron-secret': cronSecret,
              },
              body: JSON.stringify({ missionId: mission.id, dryRun: false }),
            });
          } catch (dispatchErr) {
            await logMonitoringEvent(
              supabase,
              'send-registration-open-dispatch',
              'ERROR',
              dispatchErr instanceof Error ? dispatchErr.message : 'Dispatch failed'
            );
          }
        }
      }
    }
  }

  return jsonResponse({
    function: 'monitor-registration',
    checkedAt: nowIso,
    detectedStatus: parsedStatus,
    note: parsedNote,
    transitions,
  });
});
