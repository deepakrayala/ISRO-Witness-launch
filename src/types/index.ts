export type MissionStatus =
  | 'upcoming'
  | 'completed'
  | 'postponed'
  | 'delayed'
  | 'cancelled'
  | 'in_progress'
  | 'unknown';

export type DateConfidence =
  | 'confirmed'
  | 'tentative'
  | 'window'
  | 'tbd';

export type RegistrationStatus =
  | 'open'
  | 'closed'
  | 'not_yet_open'
  | 'unknown';

export type VerificationStatus =
  | 'verified_official'
  | 'corroborated'
  | 'pending_verification';

export type SourceType =
  | 'isro_official'
  | 'sdsc_shar'
  | 'lvg_portal'
  | 'press_release'
  | 'news_media';

export interface LaunchSource {
  id: string;
  label: string;
  url: string;
  type: SourceType;
  checkedAt: string;
  isPrimary?: boolean;
}

export interface RegistrationHistoryEvent {
  id: string;
  timestamp: string;
  status: RegistrationStatus;
  note: string;
}

export interface LaunchMission {
  id: string;
  slug: string;
  name: string;
  description: string;
  vehicle: string;
  payload: string;
  orbit?: string;
  launchSite: string;
  launchPad?: string;
  status: MissionStatus;
  /** ISO-8601 timestamp when a concrete launch time is known. Null if TBD or window-only. */
  launchDateIso: string | null;
  /** Human-readable window or expected date label (e.g. "TBD", "Q2 2027 (Sample)"). */
  launchWindowLabel: string;
  dateConfidence: DateConfidence;
  registrationStatus: RegistrationStatus;
  registrationOpenIso: string | null;
  registrationCloseIso: string | null;
  registrationPortalUrl: string;
  verificationStatus: VerificationStatus;
  sources: LaunchSource[];
  registrationHistory: RegistrationHistoryEvent[];
  lastUpdatedIso: string;
  /** Clearly flags mock/placeholder data used only in frontend development. */
  isMockData: boolean;
  /** Postponement, delay & cancellation tracking metadata */
  originalLaunchLabel?: string | null;
  postponementCount?: number;
  latestPostponementReason?: string | null;
  hasSourceDisagreement?: boolean;
  disagreementSummary?: string | null;
  cancellationVerified?: boolean;
  cancellationReason?: string | null;
  cancellationAnnouncedAtIso?: string | null;
  cancellationSourceUrl?: string | null;
  statusVerificationLevel?: 'OFFICIAL_CONFIRMED' | 'REPORTED' | 'UNKNOWN';
}

export interface LaunchAnnouncement {
  id: string;
  missionId?: string;
  missionSlug?: string;
  title: string;
  summary: string;
  publishedAtIso: string;
  category: 'schedule' | 'registration' | 'mission_update' | 'system';
  sourceLabel: string;
  sourceUrl: string;
  isMockData: boolean;
}

export type AlertUserStatus = 'active' | 'acknowledged' | 'registered';

export interface RegistrationAlertItem {
  id: string;
  missionId: string;
  missionSlug: string;
  missionName: string;
  vehicle: string;
  launchSite: string;
  launchWindowLabel: string;
  registrationStatus: RegistrationStatus;
  registrationOpenIso: string | null;
  registrationCloseIso: string | null;
  registrationPortalUrl: string;
  userStatus: AlertUserStatus;
  reminderCount: number;
  nextReminderIso: string | null;
  lastAcknowledgedIso: string | null;
  registeredAtIso: string | null;
  isMockData: boolean;
}

export interface MonitoringMetadata {
  lastCheckedIso: string;
  sourceCount: number;
  dataMode: 'mock' | 'supabase';
  status: 'operational' | 'degraded' | 'offline';
  nextScheduledCheckIso: string;
}

export type NotificationPermissionState =
  | 'granted'
  | 'denied'
  | 'default'
  | 'unsupported';

export type DeviceSubscriptionState =
  | 'unconfigured'
  | 'not_subscribed'
  | 'subscribed'
  | 'permission_blocked'
  | 'unsupported';

export interface UserNotificationPreferences {
  pushEnabled: boolean;
  repeatRemindersEnabled: boolean;
  reminderIntervalHours: number;
  notifyOnRegistrationOpen: boolean;
  notifyOnDateChange: boolean;
  notifyOnPostponement: boolean;
  notifyOnLaunchDay: boolean;
}

export interface ServiceResult<T> {
  data: T;
  isMockData: boolean;
  fetchedAtIso: string;
}
