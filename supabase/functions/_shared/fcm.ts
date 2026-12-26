/**
 * Server-side Firebase Cloud Messaging (HTTP v1 API) sender using Web Crypto RS256.
 * Reads FIREBASE_SERVICE_ACCOUNT_JSON strictly from Supabase Edge Function secrets.
 * NEVER import this module into frontend code.
 */

interface ServiceAccount {
  project_id: string;
  client_email: string;
  private_key: string;
  token_uri?: string;
}

export interface FcmPayload {
  token: string;
  title: string;
  body: string;
  url: string;
  missionId: string;
  missionSlug: string;
  alertId: string;
  tag: string;
  ttlSeconds?: number;
}

export interface FcmSendResult {
  ok: boolean;
  invalidToken: boolean;
  retryable: boolean;
  messageId?: string;
  error?: string;
}

let cachedAccessToken: { token: string; expiresAtMs: number; projectId: string } | null = null;

function base64UrlEncode(input: Uint8Array | string): string {
  const bytes =
    typeof input === 'string' ? new TextEncoder().encode(input) : input;
  let binary = '';
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function pemToArrayBuffer(pem: string): ArrayBuffer {
  const cleaned = pem
    .replace(/-----BEGIN PRIVATE KEY-----/, '')
    .replace(/-----END PRIVATE KEY-----/, '')
    .replace(/\s+/g, '');
  const binary = atob(cleaned);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes.buffer;
}

async function getAccessToken(): Promise<{ token: string; projectId: string }> {
  if (cachedAccessToken && cachedAccessToken.expiresAtMs > Date.now() + 60_000) {
    return { token: cachedAccessToken.token, projectId: cachedAccessToken.projectId };
  }

  const rawJson = Deno.env.get('FIREBASE_SERVICE_ACCOUNT_JSON');
  if (!rawJson) {
    throw new Error('FIREBASE_SERVICE_ACCOUNT_JSON secret is not configured.');
  }

  const sa = JSON.parse(rawJson) as ServiceAccount;
  const nowSec = Math.floor(Date.now() / 1000);
  const tokenUri = sa.token_uri ?? 'https://oauth2.googleapis.com/token';

  const header = base64UrlEncode(JSON.stringify({ alg: 'RS256', typ: 'JWT' }));
  const claim = base64UrlEncode(
    JSON.stringify({
      iss: sa.client_email,
      scope: 'https://www.googleapis.com/auth/firebase.messaging',
      aud: tokenUri,
      iat: nowSec,
      exp: nowSec + 3600,
    })
  );

  const signingInput = `${header}.${claim}`;
  const cryptoKey = await crypto.subtle.importKey(
    'pkcs8',
    pemToArrayBuffer(sa.private_key),
    { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' },
    false,
    ['sign']
  );

  const signature = await crypto.subtle.sign(
    'RSASSA-PKCS1-v1_5',
    cryptoKey,
    new TextEncoder().encode(signingInput)
  );
  const jwt = `${signingInput}.${base64UrlEncode(new Uint8Array(signature))}`;

  const tokenRes = await fetch(tokenUri, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer',
      assertion: jwt,
    }),
  });

  if (!tokenRes.ok) {
    const errText = await tokenRes.text();
    throw new Error(`Failed to obtain Firebase OAuth token: ${tokenRes.status} ${errText}`);
  }

  const tokenData = (await tokenRes.json()) as { access_token: string; expires_in: number };
  cachedAccessToken = {
    token: tokenData.access_token,
    expiresAtMs: Date.now() + tokenData.expires_in * 1000,
    projectId: sa.project_id,
  };

  return { token: cachedAccessToken.token, projectId: cachedAccessToken.projectId };
}

export async function sendFcmWebPush(
  payload: FcmPayload,
  options: { dryRun?: boolean } = {}
): Promise<FcmSendResult> {
  if (options.dryRun) {
    return { ok: true, invalidToken: false, retryable: false, messageId: 'dry-run' };
  }

  try {
    const { token: accessToken, projectId } = await getAccessToken();
    const endpoint = `https://fcm.googleapis.com/v1/projects/${projectId}/messages:send`;

    const res = await fetch(endpoint, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        message: {
          token: payload.token,
          data: {
            title: payload.title,
            body: payload.body,
            url: payload.url,
            missionId: payload.missionId,
            missionSlug: payload.missionSlug,
            alertId: payload.alertId,
            tag: payload.tag,
          },
          webpush: {
            headers: {
              Urgency: 'high',
              TTL: String(payload.ttlSeconds ?? 172800), // 48h offline delivery window
            },
            notification: {
              title: payload.title,
              body: payload.body,
              icon: '/icons/icon-192.png',
              badge: '/icons/icon-192.png',
              tag: payload.tag,
              renotify: true,
              actions: [
                { action: 'mark_registered', title: 'Mark as Registered' },
                { action: 'acknowledge', title: 'Acknowledge' },
              ],
            },
            fcm_options: {
              link: payload.url,
            },
          },
        },
      }),
    });

    if (res.ok) {
      const data = (await res.json()) as { name?: string };
      return { ok: true, invalidToken: false, retryable: false, messageId: data.name };
    }

    const errText = await res.text();
    const invalidToken =
      res.status === 404 ||
      errText.includes('UNREGISTERED') ||
      errText.includes('INVALID_ARGUMENT') ||
      errText.includes('registration-token-not-registered');

    const retryable = res.status === 429 || res.status >= 500;

    return {
      ok: false,
      invalidToken,
      retryable,
      error: `FCM HTTP ${res.status}: ${errText.slice(0, 240)}`,
    };
  } catch (err) {
    return {
      ok: false,
      invalidToken: false,
      retryable: true,
      error: err instanceof Error ? err.message : 'Unknown FCM error',
    };
  }
}
