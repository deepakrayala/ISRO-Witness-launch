export type ConfidenceLevel =
  | 'OFFICIAL_CONFIRMED'
  | 'OFFICIAL_TARGET'
  | 'REPORTED'
  | 'ESTIMATED'
  | 'UNKNOWN';

export const CONFIDENCE_PRIORITY: Record<ConfidenceLevel, number> = {
  OFFICIAL_CONFIRMED: 5,
  OFFICIAL_TARGET: 4,
  REPORTED: 3,
  ESTIMATED: 2,
  UNKNOWN: 1,
};

export function slugify(input: string): string {
  return input
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80);
}

export function isTrustedDomain(urlString: string, allowlist: readonly string[]): boolean {
  try {
    const hostname = new URL(urlString).hostname.toLowerCase();
    return allowlist.some(
      (domain) => hostname === domain || hostname.endsWith(`.${domain}`)
    );
  } catch {
    return false;
  }
}

export function stripHtmlTags(html: string): string {
  return html
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function extractIsoDatesFromText(text: string): string[] {
  const matches = new Set<string>();
  const isoPattern = /\b(20\d{2}-\d{2}-\d{2})\b/g;
  let m: RegExpExecArray | null;
  while ((m = isoPattern.exec(text)) !== null) {
    matches.add(m[1]);
  }
  return Array.from(matches);
}

/**
 * Extracts approximate/tentative launch window phrases (e.g. "mid-January 2027",
 * "early March 2027", "Q1 2027") WITHOUT inventing an exact calendar date.
 */
export function extractTentativeWindowFromText(text: string): string | null {
  const patterns = [
    /\b(early|mid|late)[-\s]+(january|february|march|april|may|june|july|august|september|october|november|december)\s+(20\d{2})\b/i,
    /\b(Q[1-4])\s+(20\d{2})\b/i,
    /\b(january|february|march|april|may|june|july|august|september|october|november|december)\s+(20\d{2})\b/i,
  ];
  for (const re of patterns) {
    const match = text.match(re);
    if (match) return match[0];
  }
  return null;
}

export interface SourceRecordForVerification {
  source_name: string;
  source_url: string;
  source_type: string;
  reported_launch_date: string | null;
  reported_launch_window: string | null;
  confidence_level: ConfidenceLevel;
  publication_date: string | null;
}

export interface VerificationOutcome {
  bestDate: string | null;
  bestWindow: string | null;
  bestConfidence: ConfidenceLevel;
  winningSourceUrl: string | null;
  hasDisagreement: boolean;
  disagreementSummary: string | null;
}

/**
 * Applies LaunchAlert verification rules:
 * 1. Official ISRO sources outrank news reports.
 * 2. Newer reports outrank older reports within the same confidence tier.
 * 3. Flags disagreements when distinct reported dates conflict.
 */
export function resolveMissionSchedule(
  sources: SourceRecordForVerification[]
): VerificationOutcome {
  if (sources.length === 0) {
    return {
      bestDate: null,
      bestWindow: null,
      bestConfidence: 'UNKNOWN',
      winningSourceUrl: null,
      hasDisagreement: false,
      disagreementSummary: null,
    };
  }

  const sorted = [...sources].sort((a, b) => {
    const tierDiff =
      CONFIDENCE_PRIORITY[b.confidence_level] - CONFIDENCE_PRIORITY[a.confidence_level];
    if (tierDiff !== 0) return tierDiff;

    const aDate = a.publication_date ? new Date(a.publication_date).getTime() : 0;
    const bDate = b.publication_date ? new Date(b.publication_date).getTime() : 0;
    return bDate - aDate;
  });

  const winner = sorted[0];
  const distinctDates = Array.from(
    new Set(sources.map((s) => s.reported_launch_date).filter(Boolean) as string[])
  );

  const hasDisagreement = distinctDates.length > 1;
  const disagreementSummary = hasDisagreement
    ? `Sources report conflicting dates: ${distinctDates.join(', ')}. Prioritize official ISRO channels.`
    : null;

  return {
    bestDate: winner.reported_launch_date,
    bestWindow: winner.reported_launch_window,
    bestConfidence: winner.confidence_level,
    winningSourceUrl: winner.source_url,
    hasDisagreement,
    disagreementSummary,
  };
}
