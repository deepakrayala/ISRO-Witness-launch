import type { UserNotificationPreferences } from '../types';

const STORAGE_KEY = 'launchalert_user_preferences_v1';

export const DEFAULT_PREFERENCES: UserNotificationPreferences = {
  pushEnabled: false,
  repeatRemindersEnabled: true,
  reminderIntervalHours: 48,
  notifyOnRegistrationOpen: true,
  notifyOnDateChange: true,
  notifyOnPostponement: true,
  notifyOnLaunchDay: true,
};

export function loadPreferences(): UserNotificationPreferences {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return { ...DEFAULT_PREFERENCES };
    const parsed = JSON.parse(raw) as Partial<UserNotificationPreferences>;
    return {
      ...DEFAULT_PREFERENCES,
      ...parsed,
      reminderIntervalHours:
        typeof parsed.reminderIntervalHours === 'number' && parsed.reminderIntervalHours >= 1
          ? parsed.reminderIntervalHours
          : DEFAULT_PREFERENCES.reminderIntervalHours,
    };
  } catch {
    return { ...DEFAULT_PREFERENCES };
  }
}

export function savePreferences(prefs: UserNotificationPreferences): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(prefs));
  } catch {
    // Ignore storage errors in restricted contexts
  }
}
