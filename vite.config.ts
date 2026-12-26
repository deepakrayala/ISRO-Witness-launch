import { defineConfig, loadEnv, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';

function buildFirebaseMessagingSw(env: Record<string, string>): string {
  const config = {
    apiKey: env.VITE_FIREBASE_API_KEY ?? '',
    authDomain: env.VITE_FIREBASE_AUTH_DOMAIN ?? '',
    projectId: env.VITE_FIREBASE_PROJECT_ID ?? '',
    storageBucket: env.VITE_FIREBASE_STORAGE_BUCKET ?? '',
    messagingSenderId: env.VITE_FIREBASE_MESSAGING_SENDER_ID ?? '',
    appId: env.VITE_FIREBASE_APP_ID ?? '',
  };

  const hasConfig = Boolean(config.apiKey && config.projectId && config.messagingSenderId && config.appId);

  return `/* ISRO Launch — Firebase Cloud Messaging Service Worker (auto-generated from VITE_FIREBASE_* public keys) */
self.addEventListener('install', () => {
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(self.clients.claim());
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const data = event.notification.data || {};
  const targetUrl =
    event.action === 'mark_registered'
      ? '/alerts?action=mark_registered&alertId=' + encodeURIComponent(data.alertId || '')
      : event.action === 'acknowledge'
        ? '/alerts?action=acknowledge&alertId=' + encodeURIComponent(data.alertId || '')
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

${
  hasConfig
    ? `importScripts('https://www.gstatic.com/firebasejs/10.14.1/firebase-app-compat.js');
importScripts('https://www.gstatic.com/firebasejs/10.14.1/firebase-messaging-compat.js');

firebase.initializeApp(${JSON.stringify(config, null, 2)});

const messaging = firebase.messaging();

messaging.onBackgroundMessage((payload) => {
  // Avoid duplicate notifications: when FCM sends a top-level "notification" payload,
  // the browser displays it automatically in the background. Only show manually for data-only pushes.
  if (payload.notification && (payload.notification.title || payload.notification.body)) {
    return;
  }

  const data = payload.data || {};
  const title = data.title || '🚀 ISRO REGISTRATION IS OPEN!';
  const options = {
    body: data.body || 'Check ISRO Launch for Sriharikota mission updates.',
    icon: '/icons/icon-192.png',
    badge: '/icons/icon-192.png',
    tag: data.tag || 'isro-launch-reg',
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
});`
    : `// Public VITE_FIREBASE_* keys were not present at build time; FCM background handler inactive.`
}
`;
}

function firebaseSwPlugin(mode: string): Plugin {
  const env = loadEnv(mode, process.cwd(), 'VITE_');
  const swSource = buildFirebaseMessagingSw(env);

  return {
    name: 'isro-launch-fcm-sw',
    configureServer(server) {
      server.middlewares.use('/firebase-messaging-sw.js', (_req, res) => {
        res.setHeader('Content-Type', 'application/javascript; charset=utf-8');
        res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
        res.end(swSource);
      });
    },
    generateBundle() {
      this.emitFile({
        type: 'asset',
        fileName: 'firebase-messaging-sw.js',
        source: swSource,
      });
    },
  };
}

export default defineConfig(({ mode }) => ({
  plugins: [react(), firebaseSwPlugin(mode)],
  server: {
    port: 5173,
    host: true,
  },
  build: {
    outDir: 'dist',
    sourcemap: false,
  },
}));
