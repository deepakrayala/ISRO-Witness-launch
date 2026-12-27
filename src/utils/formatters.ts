import type {
  DateConfidence,
  MissionStatus,
  RegistrationStatus,
  VerificationStatus,
} from '../types';

export function formatDateTimeIST(iso: string | null): string {
  if (!iso) return 'Not announced';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return 'Invalid date';

  return (
    new Intl.DateTimeFormat('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      hour12: true,
      timeZone: 'Asia/Kolkata',
    }).format(date) + ' IST'
  );
}

export function formatDateOnlyIST(iso: string | null): string {
  if (!iso) return 'TBD';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return 'Invalid date';

  return new Intl.DateTimeFormat('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    timeZone: 'Asia/Kolkata',
  }).format(date);
}

export function formatRelativeTime(iso: string | null): string {
  if (!iso) return 'Unknown';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return 'Unknown';

  const diffMs = date.getTime() - Date.now();
  const absMs = Math.abs(diffMs);
  const minutes = Math.round(absMs / 60000);
  const hours = Math.round(absMs / 3600000);
  const days = Math.round(absMs / 86400000);

  if (minutes < 1) return diffMs >= 0 ? 'in a moment' : 'just now';
  if (minutes < 60) {
    return diffMs >= 0 ? `in ${minutes}m` : `${minutes}m ago`;
  }
  if (hours < 24) {
    return diffMs >= 0 ? `in ${hours}h` : `${hours}h ago`;
  }
  return diffMs >= 0 ? `in ${days}d` : `${days}d ago`;
}

export function getMissionStatusLabel(status: MissionStatus): string {
  switch (status) {
    case 'upcoming':
      return 'Upcoming';
    case 'in_progress':
      return 'In Progress';
    case 'completed':
      return 'Completed';
    case 'postponed':
      return 'Postponed';
    case 'delayed':
      return 'Delayed';
    case 'cancelled':
      return 'Cancelled';
    case 'unknown':
    default:
      return 'Unknown';
  }
}

export function getDateConfidenceLabel(confidence: DateConfidence): string {
  switch (confidence) {
    case 'confirmed':
      return 'Confirmed Date';
    case 'tentative':
      return 'Tentative';
    case 'window':
      return 'Launch Window';
    case 'tbd':
      return 'Date TBD';
  }
}

export function getRegistrationStatusLabel(status: RegistrationStatus): string {
  switch (status) {
    case 'open':
      return 'OPEN';
    case 'closed':
      return 'CLOSED';
    case 'not_yet_open':
      return 'NOT OPEN';
    case 'unknown':
      return 'UNKNOWN';
  }
}

export function getVerificationLabel(status: VerificationStatus): string {
  switch (status) {
    case 'verified_official':
      return 'Verified Official Source';
    case 'corroborated':
      return 'Corroborated';
    case 'pending_verification':
      return 'Pending Verification';
  }
}
