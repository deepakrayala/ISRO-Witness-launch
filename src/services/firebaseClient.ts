import { getApp, getApps, initializeApp, type FirebaseApp } from 'firebase/app';
import {
  deleteToken,
  getMessaging,
  getToken,
  isSupported,
  onMessage,
  type Messaging,
} from 'firebase/messaging';
import { appConfig } from './config';

let firebaseApp: FirebaseApp | null = null;
let messagingInstance: Messaging | null = null;

function getFirebaseApp(): FirebaseApp | null {
  if (!appConfig.firebase.isConfigured) return null;
  if (!firebaseApp) {
    firebaseApp =
      getApps().length > 0
        ? getApp()
        : initializeApp({
            apiKey: appConfig.firebase.apiKey,
            authDomain: appConfig.firebase.authDomain,
            projectId: appConfig.firebase.projectId,
            storageBucket: appConfig.firebase.storageBucket,
            messagingSenderId: appConfig.firebase.messagingSenderId,
            appId: appConfig.firebase.appId,
          });
  }
  return firebaseApp;
}

export async function getFirebaseMessaging(): Promise<Messaging | null> {
  if (typeof window === 'undefined') return null;
  const supported = await isSupported().catch(() => false);
  if (!supported) return null;
  const app = getFirebaseApp();
  if (!app) return null;

  if (!messagingInstance) {
    messagingInstance = getMessaging(app);
  }
  return messagingInstance;
}

export function getDeviceLabel(): string {
  if (typeof navigator === 'undefined') return 'Unknown device';
  const ua = navigator.userAgent;
  if (/android/i.test(ua)) return 'Android Chrome / PWA';
  if (/iphone|ipad/i.test(ua)) return 'iOS Safari / PWA';
  if (/edg/i.test(ua)) return 'Desktop Edge';
  if (/chrome/i.test(ua)) return 'Desktop Chrome';
  if (/firefox/i.test(ua)) return 'Desktop Firefox';
  return 'Web Browser';
}

export interface FcmRegistrationResult {
  ok: boolean;
  token?: string;
  reason?: string;
}

/**
 * Registers the Firebase Messaging Service Worker and retrieves an FCM Web Push token.
 * Must be called ONLY after explicit user action (permission prompt compliance).
 */
export async function registerFcmDeviceToken(): Promise<FcmRegistrationResult> {
  if (!appConfig.firebase.isConfigured) {
    return {
      ok: false,
      reason: 'Firebase Cloud Messaging keys are not configured yet.',
    };
  }

  if (typeof window === 'undefined' || !('Notification' in window)) {
    return { ok: false, reason: 'Web Notifications are not supported on this device.' };
  }

  if (Notification.permission !== 'granted') {
    const permission = await Notification.requestPermission();
    if (permission !== 'granted') {
      return {
        ok: false,
        reason:
          permission === 'denied'
            ? 'Notification permission is blocked in browser settings.'
            : 'Notification permission was not granted.',
      };
    }
  }

  const messaging = await getFirebaseMessaging();
  if (!messaging) {
    return {
      ok: false,
      reason: 'Firebase Cloud Messaging is not supported in this browser.',
    };
  }

  try {
    const registration = await navigator.serviceWorker.register('/firebase-messaging-sw.js', {
      scope: '/firebase-cloud-messaging-push-scope',
    });

    const token = await getToken(messaging, {
      vapidKey: appConfig.firebase.vapidKey,
      serviceWorkerRegistration: registration,
    });

    if (!token) {
      return { ok: false, reason: 'Unable to retrieve FCM registration token.' };
    }

    return { ok: true, token };
  } catch (err) {
    return {
      ok: false,
      reason: err instanceof Error ? err.message : 'FCM token registration failed.',
    };
  }
}

export async function unregisterFcmDeviceToken(): Promise<boolean> {
  const messaging = await getFirebaseMessaging();
  if (!messaging) return false;
  try {
    return await deleteToken(messaging);
  } catch {
    return false;
  }
}

export async function subscribeForegroundMessages(
  handler: (payload: { title: string; body: string; url?: string }) => void
): Promise<() => void> {
  const messaging = await getFirebaseMessaging();
  if (!messaging) return () => undefined;

  return onMessage(messaging, (msg) => {
    const title = msg.notification?.title ?? msg.data?.title ?? 'ISRO Launch Update';
    const body = msg.notification?.body ?? msg.data?.body ?? '';
    const url = msg.data?.url;
    handler({ title, body, url });
  });
}
