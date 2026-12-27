export type DbDateConfidence =
  | 'OFFICIAL_CONFIRMED'
  | 'OFFICIAL_TARGET'
  | 'REPORTED'
  | 'ESTIMATED'
  | 'UNKNOWN';

export type DbRegistrationState = 'OPEN' | 'CLOSED' | 'NOT_YET_OPEN' | 'UNKNOWN';
export type DbMissionStatus =
  | 'upcoming'
  | 'completed'
  | 'postponed'
  | 'delayed'
  | 'cancelled'
  | 'in_progress'
  | 'unknown';

export interface DbProfile {
  id: string;
  email: string;
  created_at: string;
}

export interface DbMission {
  id: string;
  mission_name: string;
  slug: string;
  launch_vehicle: string;
  payload: string | null;
  launch_site: string;
  expected_launch_date: string | null;
  expected_launch_window: string | null;
  launch_time: string | null;
  date_confidence: DbDateConfidence;
  mission_status: DbMissionStatus;
  description: string | null;
  has_source_disagreement: boolean;
  disagreement_summary: string | null;
  original_launch_date?: string | null;
  original_launch_window?: string | null;
  postponement_count?: number;
  latest_postponement_reason?: string | null;
  cancellation_verified?: boolean;
  cancellation_reason?: string | null;
  cancellation_announced_at?: string | null;
  cancellation_source_url?: string | null;
  status_verification_level?: 'OFFICIAL_CONFIRMED' | 'REPORTED' | 'UNKNOWN';
  is_mock_data: boolean;
  created_at: string;
  updated_at: string;
}

export interface DbLaunchSource {
  id: string;
  mission_id: string;
  source_name: string;
  source_url: string;
  source_type:
    | 'isro_official'
    | 'sdsc_shar'
    | 'lvg_portal'
    | 'dos_official'
    | 'pib_official'
    | 'news_media';
  reported_launch_date: string | null;
  reported_launch_window: string | null;
  confidence_level: DbDateConfidence;
  publication_date: string | null;
  last_verified_at: string;
}

export interface DbRegistrationStatus {
  id: string;
  mission_id: string;
  status: DbRegistrationState;
  registration_url: string;
  opening_date: string | null;
  closing_date: string | null;
  last_checked_at: string;
  evidence_url: string | null;
}

export interface DbRegistrationStatusHistory {
  id: string;
  mission_id: string;
  previous_status: string | null;
  new_status: DbRegistrationState;
  evidence_url: string | null;
  note: string | null;
  changed_at: string;
}

export interface DbRegistrationAlert {
  id: string;
  user_id: string;
  mission_id: string;
  alert_status: 'ACTIVE' | 'ACKNOWLEDGED' | 'REGISTERED' | 'CLOSED';
  acknowledged: boolean;
  registered: boolean;
  first_notification_at: string | null;
  next_reminder_at: string | null;
  reminder_count: number;
}

export interface DbNotificationPreferences {
  id: string;
  user_id: string;
  push_enabled: boolean;
  repeat_reminders_enabled: boolean;
  reminder_interval_hours: number;
}

export interface DbPushSubscription {
  id: string;
  user_id: string;
  device_token: string;
  device_name: string | null;
  created_at: string;
  updated_at: string;
}

export interface DbMonitoringLog {
  id: string;
  source_name: string;
  check_status: 'SUCCESS' | 'WARNING' | 'ERROR' | 'SKIPPED';
  error_message: string | null;
  checked_at: string;
}
