export interface FetchResult {
  ok: boolean;
  status: number;
  text: string;
  finalUrl: string;
  blockedReason?: string;
  error?: string;
}

const lastRequestByHost = new Map<string, number>();
const MIN_HOST_INTERVAL_MS = 1200;

async function applyRateLimit(url: string): Promise<void> {
  try {
    const host = new URL(url).hostname;
    const last = lastRequestByHost.get(host) ?? 0;
    const elapsed = Date.now() - last;
    if (elapsed < MIN_HOST_INTERVAL_MS) {
      await new Promise((resolve) => setTimeout(resolve, MIN_HOST_INTERVAL_MS - elapsed));
    }
    lastRequestByHost.set(host, Date.now());
  } catch {
    // Let fetch handle malformed URLs
  }
}

/**
 * Detects CAPTCHA / anti-bot / login gates so monitoring NEVER attempts
 * to bypass website security mechanisms.
 */
function detectSecurityGate(html: string): string | null {
  const lower = html.toLowerCase();
  if (
    lower.includes('g-recaptcha') ||
    lower.includes('hcaptcha') ||
    lower.includes('cf-turnstile') ||
    lower.includes('verify you are human')
  ) {
    return 'Security gate / CAPTCHA detected — skipped without bypassing.';
  }
  return null;
}

export async function fetchWithRetry(
  url: string,
  options: { timeoutMs?: number; retries?: number } = {}
): Promise<FetchResult> {
  const timeoutMs = options.timeoutMs ?? 12000;
  const retries = options.retries ?? 2;

  let lastError = 'Unknown network error';

  for (let attempt = 0; attempt <= retries; attempt++) {
    await applyRateLimit(url);
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);

    try {
      const response = await fetch(url, {
        method: 'GET',
        redirect: 'follow',
        signal: controller.signal,
        headers: {
          'User-Agent': 'LaunchAlertBot/1.0 (Independent ISRO Launch Tracker; polite monitoring)',
          Accept: 'text/html,application/xhtml+xml,application/json;q=0.9,*/*;q=0.8',
        },
      });

      const text = await response.text();
      clearTimeout(timer);

      if (!response.ok) {
        if (response.status === 401 || response.status === 403 || response.status === 429) {
          return {
            ok: false,
            status: response.status,
            text: '',
            finalUrl: response.url,
            blockedReason: `HTTP ${response.status} access restriction — skipped safely.`,
          };
        }
        lastError = `HTTP ${response.status}`;
      } else {
        const gate = detectSecurityGate(text);
        if (gate) {
          return {
            ok: false,
            status: response.status,
            text: '',
            finalUrl: response.url,
            blockedReason: gate,
          };
        }
        return {
          ok: true,
          status: response.status,
          text,
          finalUrl: response.url,
        };
      }
    } catch (err) {
      clearTimeout(timer);
      lastError = err instanceof Error ? err.message : 'Request failed';
    }

    if (attempt < retries) {
      const backoffMs = 800 * Math.pow(2, attempt);
      await new Promise((resolve) => setTimeout(resolve, backoffMs));
    }
  }

  return {
    ok: false,
    status: 0,
    text: '',
    finalUrl: url,
    error: lastError,
  };
}
