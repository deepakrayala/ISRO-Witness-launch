/**
 * Public client-side configuration.
 * Values are read exclusively from Vite env variables (VITE_*).
 * Never place service role keys or private credentials in frontend code.
 */
export const appConfig = {
  appName: 'LaunchAlert',
  tagline: 'ISRO Sriharikota Rocket Launch Tracker',
  dataMode:
    import.meta.env.VITE_DATA_MODE === 'supabase' &&
    Boolean(import.meta.env.VITE_SUPABASE_URL) &&
    Boolean(import.meta.env.VITE_SUPABASE_ANON_KEY)
      ? ('supabase' as const)
      : ('mock' as const),

  supabase: {
    url: (import.meta.env.VITE_SUPABASE_URL ?? '').trim(),
    // Accepts both modern `sb_publishable_*` keys and legacy public `anon` JWT keys.
    // Explicitly rejects `sb_secret_*` keys so privileged credentials are never used client-side.
    anonKey: (import.meta.env.VITE_SUPABASE_ANON_KEY ?? '').trim(),
    get isConfigured(): boolean {
      if (!this.url || !this.anonKey) return false;
      if (this.anonKey.startsWith('sb_secret_')) {
        console.error(
          '[LaunchAlert] Refusing to initialize Supabase client with an sb_secret_ key. Use your public sb_publishable_ key instead.'
        );
        return false;
      }
      return true;
    },
  },

  firebase: {
    apiKey: import.meta.env.VITE_FIREBASE_API_KEY ?? '',
    authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN ?? '',
    projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID ?? '',
    storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET ?? '',
    messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID ?? '',
    appId: import.meta.env.VITE_FIREBASE_APP_ID ?? '',
    vapidKey: import.meta.env.VITE_FIREBASE_VAPID_KEY ?? '',
    get isConfigured(): boolean {
      return Boolean(
        this.apiKey &&
          this.projectId &&
          this.messagingSenderId &&
          this.appId &&
          this.vapidKey
      );
    },
  },

  officialLinks: {
    isroHome: 'https://www.isro.gov.in/',
    sdscShar: 'https://www.shar.gov.in/',
    launchViewGallery: 'https://lvg.shar.gov.in/VSCREGISTRATION/index.jsp',
    isroMissions: 'https://www.isro.gov.in/Missions.html',
  },
};
