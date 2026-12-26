export const CORS_HEADERS: Record<string, string> = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type, x-cron-secret',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

export function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      ...CORS_HEADERS,
      'Content-Type': 'application/json',
    },
  });
}

function constantTimeEquals(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let mismatch = 0;
  for (let i = 0; i < a.length; i++) {
    mismatch |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return mismatch === 0;
}

/**
 * Protects scheduled Edge Functions using CRON_SECRET stored in Supabase secrets.
 * Clients calling without the matching `x-cron-secret` header receive 401.
 */
export function verifyCronRequest(req: Request): Response | null {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: CORS_HEADERS });
  }

  if (req.method !== 'POST') {
    return jsonResponse({ error: 'Method not allowed. Use POST.' }, 405);
  }

  const expectedSecret = Deno.env.get('CRON_SECRET');
  if (!expectedSecret) {
    return jsonResponse(
      { error: 'Server misconfiguration: CRON_SECRET is not set.' },
      500
    );
  }

  const providedSecret = req.headers.get('x-cron-secret') ?? '';
  if (!constantTimeEquals(providedSecret, expectedSecret)) {
    return jsonResponse({ error: 'Unauthorized: invalid cron secret.' }, 401);
  }

  return null;
}

export async function parseJsonBody<T extends Record<string, unknown>>(
  req: Request
): Promise<T> {
  try {
    const text = await req.text();
    if (!text.trim()) return {} as T;
    const parsed = JSON.parse(text);
    if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) {
      return {} as T;
    }
    return parsed as T;
  } catch {
    return {} as T;
  }
}
