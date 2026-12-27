import type {
  DeviceSubscriptionState,
  NotificationPermissionState,
} from '../types';
import { appConfig } from './config';

/**
 * Checks real browser Notification API support and permission status.
 * Does NOT simulate or fake push notifications.
 */
export function isNotificationApiSupported(): boolean {
  return typeof window !== 'undefined' && 'Notification' in window;
}

export function getNotificationPermission(): NotificationPermissionState {
  if (!isNotificationApiSupported()) return 'unsupported';
  return Notification.permission;
}

const FCM_TOKEN_STORAGE_KEY = 'launchalert_fcm_token_v1';

export function getStoredFcmToken(): string | null {
  try {
    return localStorage.getItem(FCM_TOKEN_STORAGE_KEY);
  } catch {
    return null;
  }
}

export function setStoredFcmToken(token: string | null): void {
  try {
    if (token) {
      localStorage.setItem(FCM_TOKEN_STORAGE_KEY, token);
    } else {
      localStorage.removeItem(FCM_TOKEN_STORAGE_KEY);
    }
  } catch {
    // Ignore storage errors
  }
}

export function getDeviceSubscriptionState(): DeviceSubscriptionState {
  if (!isNotificationApiSupported()) return 'unsupported';

  const permission = Notification.permission;
  if (permission === 'denied') return 'permission_blocked';

  if (!appConfig.firebase.isConfigured) {
    return 'unconfigured';
  }

  return getStoredFcmToken() ? 'subscribed' : 'not_subscribed';
}

export async function requestBrowserNotificationPermission(): Promise<NotificationPermissionState> {
  if (!isNotificationApiSupported()) return 'unsupported';
  const result = await Notification.requestPermission();
  return result;
}

export interface LocalNotificationResult {
  ok: boolean;
  reason?: string;
}

/**
 * Dispatches a genuine local browser notification ONLY if the user has granted permission.
 * Uses the active Service Worker registration when available (recommended for Android Chrome),
 * otherwise falls back to the standard Notification constructor.
 */
export async function sendTestBrowserNotification(): Promise<LocalNotificationResult> {
  if (!isNotificationApiSupported()) {
    return {
      ok: false,
      reason: 'This browser does not support the Web Notifications API.',
    };
  }

  if (Notification.permission !== 'granted') {
    return {
      ok: false,
      reason:
        Notification.permission === 'denied'
          ? 'Notifications are blocked in your browser settings. Please allow them to test alerts.'
          : 'Notification permission has not been granted yet. Enable notifications first.',
    };
  }

  const title = 'ISRO Launch — Browser Notification Check';
  const options: NotificationOptions = {
    body: 'Local notifications are working on this device. Remote push alerts will activate once Firebase Cloud Messaging is connected.',
    icon: '/icons/icon-192.png',
    badge: '/icons/icon-192.png',
    tag: 'launchalert-test',
  };

  try {
    if ('serviceWorker' in navigator) {
      const registration = await navigator.serviceWorker.getRegistration();
      if (registration) {
        await registration.showNotification(title, options);
        return { ok: true };
      }
    }
    new Notification(title, options);
    return { ok: true };
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unable to display notification.';
    return { ok: false, reason: message };
  }
}
