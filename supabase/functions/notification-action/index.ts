import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.49.1';
import { CORS_HEADERS, jsonResponse, parseJsonBody } from '../_shared/security.ts';

interface ActionRequestBody {
  alertId?: string;
  missionId?: string;
  action?: 'mark_registered' | 'acknowledge';
}

/**
 * notification-action (Authenticated User Endpoint)
 * Verifies the user's Supabase JWT so one user can NEVER modify another user's alerts.
 * Only explicit user action (Mark as Registered / Acknowledge) stops reminders.
 */
Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: CORS_HEADERS });
  }
  if (req.method !== 'POST') {
    return jsonResponse({ error: 'Method not allowed. Use POST.' }, 405);
  }

  const authHeader = req.headers.get('Authorization');
  if (!authHeader?.startsWith('Bearer ')) {
    return jsonResponse({ error: 'Missing Authorization bearer token.' }, 401);
  }

  const supabaseUrl = Deno.env.get('SUPABASE_URL');
  const anonKey = Deno.env.get('SUPABASE_ANON_KEY');
  if (!supabaseUrl || !anonKey) {
    return jsonResponse({ error: 'Server configuration error.' }, 500);
  }

  // Client scoped to the caller's JWT (RLS strictly enforced!)
  const userClient = createClient(supabaseUrl, anonKey, {
    global: { headers: { Authorization: authHeader } },
  });

  const {
    data: { user },
    error: authErr,
  } = await userClient.auth.getUser();

  if (authErr || !user) {
    return jsonResponse({ error: 'Invalid or expired session token.' }, 401);
  }

  const body = await parseJsonBody<ActionRequestBody>(req);
  if (body.action !== 'mark_registered' && body.action !== 'acknowledge') {
    return jsonResponse(
      { error: 'Invalid action. Use "mark_registered" or "acknowledge".' },
      400
    );
  }
  if (!body.alertId && !body.missionId) {
    return jsonResponse({ error: 'Provide either alertId or missionId.' }, 400);
  }

  const patch =
    body.action === 'mark_registered'
      ? {
          alert_status: 'REGISTERED',
          registered: true,
          acknowledged: true,
          next_reminder_at: null,
          locked_until: null,
        }
      : {
          alert_status: 'ACKNOWLEDGED',
          acknowledged: true,
          next_reminder_at: null,
          locked_until: null,
        };

  let query = userClient
    .from('registration_alerts')
    .update(patch)
    .eq('user_id', user.id);

  if (body.alertId) {
    query = query.eq('id', body.alertId);
  } else if (body.missionId) {
    query = query.eq('mission_id', body.missionId);
  }

  const { data, error } = await query.select().maybeSingle();
  if (error) {
    return jsonResponse({ error: error.message }, 500);
  }
  if (!data) {
    return jsonResponse({ error: 'Alert not found for authenticated user.' }, 404);
  }

  return jsonResponse({ ok: true, alert: data });
});
