/**
 * Registers the LaunchAlert app service worker for PWA offline caching.
 * The Firebase Cloud Messaging service worker placeholder is kept at
 * `/firebase-messaging-sw.js` and will be wired up in Phase 3.
 */
export async function registerAppServiceWorker(): Promise<ServiceWorkerRegistration | null> {
  if (typeof window === 'undefined' || !('serviceWorker' in navigator)) {
    return null;
  }

  if (import.meta.env.DEV) {
    // Avoid stale cached assets while developing locally.
    return null;
  }

  try {
    const registration = await navigator.serviceWorker.register('/sw.js', {
      scope: '/',
    });
    return registration;
  } catch (err) {
    console.warn('[LaunchAlert] Service worker registration failed:', err);
    return null;
  }
}
