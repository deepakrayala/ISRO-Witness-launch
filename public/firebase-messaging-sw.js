/*
 * LaunchAlert — Firebase Cloud Messaging Service Worker (Production Template)
 *
 * Served from `/firebase-messaging-sw.js` with no-cache headers (vercel.json).
 * Handles background push delivery when the Vercel website is completely closed,
 * notification click routing, and notification action buttons.
 *
 * Replace the firebaseConfig placeholders below with your PUBLIC web app config
 * (never place private admin/service-account credentials in this file).
 */

/* global firebase */
self.addEventListener('install', () => {
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(self.clients.claim());
});

// Handle notification clicks & action buttons even before Firebase SDK is configured
self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const data = event.notification.data || {};
  const targetUrl =
    event.action === 'mark_registered'
      ? `/alerts?action=mark_registered&alertId=${encodeURIComponent(data.alertId || '')}`
      : event.action === 'acknowledge'
        ? `/alerts?action=acknowledge&alertId=${encodeURIComponent(data.alertId || '')}`
        : data.url || '/alerts';

  event.waitUntil(
    self.clients
      .matchAll({ type: 'window', includeUncontrolled: true })
      .then((clients) => {
        for (const client of clients) {
          if ('focus' in client) {
            client.focus();
            if ('navigate' in client) {
              client.navigate(targetUrl);
            }
            return;
          }
        }
        return self.clients.openWindow(targetUrl);
      })
  );
});

/*
 * Uncomment once your public Firebase project web config is ready:
 *
importScripts('https://www.gstatic.com/firebasejs/10.14.1/firebase-app-compat.js');
importScripts('https://www.gstatic.com/firebasejs/10.14.1/firebase-messaging-compat.js');

firebase.initializeApp({
  apiKey: 'YOUR_PUBLIC_FIREBASE_API_KEY',
  authDomain: 'YOUR_PROJECT_ID.firebaseapp.com',
  projectId: 'YOUR_PROJECT_ID',
  storageBucket: 'YOUR_PROJECT_ID.appspot.com',
  messagingSenderId: 'YOUR_MESSAGING_SENDER_ID',
  appId: 'YOUR_APP_ID',
});

const messaging = firebase.messaging();

messaging.onBackgroundMessage((payload) => {
  const data = payload.data || {};
  const title = (payload.notification && payload.notification.title) || data.title || '🚀 ISRO REGISTRATION IS OPEN!';
  const options = {
    body: (payload.notification && payload.notification.body) || data.body || 'Check LaunchAlert for Sriharikota updates.',
    icon: '/icons/icon-192.png',
    badge: '/icons/icon-192.png',
    tag: data.tag || 'launchalert-reg',
    renotify: true,
    data: {
      url: data.url || '/alerts',
      alertId: data.alertId || '',
      missionId: data.missionId || '',
    },
    actions: [
      { action: 'mark_registered', title: 'Mark as Registered' },
      { action: 'acknowledge', title: 'Acknowledge' },
    ],
  };

  return self.registration.showNotification(title, options);
});
*/
