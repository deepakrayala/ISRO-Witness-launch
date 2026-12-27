export type ClassifiedMissionStatus =
  | 'upcoming'
  | 'postponed'
  | 'delayed'
  | 'cancelled'
  | 'completed'
  | 'in_progress'
  | 'unknown';

export type StatusVerificationLevel =
  | 'OFFICIAL_CONFIRMED'
  | 'REPORTED'
  | 'UNKNOWN';

export interface ClassificationInput {
  currentStatus: ClassifiedMissionStatus;
  postponementCount: number;
  isCompletedVerified: boolean;
  isInProgress: boolean;
  isCancelledOfficial: boolean;
  isCancelledReported: boolean;
  hasSufficientEvidence: boolean;
}

export interface ClassificationResult {
  status: ClassifiedMissionStatus;
  verificationLevel: StatusVerificationLevel;
  displayLabel: string;
}

/**
 * Pure, deterministic mission status classifier enforcing all business rules:
 * - 1 or 2 distinct postponements -> postponed
 * - More than 2 distinct postponements (3+) -> delayed (retained until launched or cancelled)
 * - Postponed/delayed missions NEVER auto-become cancelled
 */
export function classifyMissionStatus(input: ClassificationInput): ClassificationResult {
  if (input.isCompletedVerified) {
    return {
      status: 'completed',
      verificationLevel: 'OFFICIAL_CONFIRMED',
      displayLabel: 'Completed',
    };
  }

  if (input.isCancelledOfficial) {
    return {
      status: 'cancelled',
      verificationLevel: 'OFFICIAL_CONFIRMED',
      displayLabel: 'Officially Cancelled',
    };
  }

  if (input.isCancelledReported) {
    return {
      status: 'cancelled',
      verificationLevel: 'REPORTED',
      displayLabel: 'Cancelled (Reported)',
    };
  }

  if (input.isInProgress) {
    return {
      status: 'in_progress',
      verificationLevel: 'OFFICIAL_CONFIRMED',
      displayLabel: 'In Progress',
    };
  }

  if (input.postponementCount > 2) {
    return {
      status: 'delayed',
      verificationLevel: input.hasSufficientEvidence ? 'REPORTED' : 'UNKNOWN',
      displayLabel: 'Delayed',
    };
  }

  if (input.postponementCount >= 1) {
    return {
      status: 'postponed',
      verificationLevel: input.hasSufficientEvidence ? 'REPORTED' : 'UNKNOWN',
      displayLabel: 'Postponed',
    };
  }

  if (!input.hasSufficientEvidence) {
    return {
      status: 'unknown',
      verificationLevel: 'UNKNOWN',
      displayLabel: 'Unknown',
    };
  }

  return {
    status: 'upcoming',
    verificationLevel: 'OFFICIAL_CONFIRMED',
    displayLabel: 'Upcoming',
  };
}

/**
 * Deterministic idempotency key for a distinct schedule change.
 * Multiple news articles reporting the same previous->new schedule produce
 * the exact same key so postponement_count increments ONLY ONCE.
 */
export function buildPostponementEventKey(
  missionId: string,
  previousValue: string | null,
  newValue: string | null
): string {
  const norm = (v: string | null) =>
    (v ?? 'none').trim().toLowerCase().replace(/\s+/g, '-');
  return `postpone:${missionId}:${norm(previousValue)}->${norm(newValue)}`;
}
