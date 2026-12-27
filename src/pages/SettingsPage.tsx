import { useEffect, useState } from 'react';
import {
  Bell,
  CheckCircle2,
  Download,
  History,
  Info,
  Send,
  Smartphone,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { ChangePasswordCard } from '../components/auth/ChangePasswordCard';
import { GlassCard } from '../components/common/GlassCard';
import { PageHeader } from '../components/common/PageHeader';
import { PermissionBadge, StatusBadge } from '../components/common/StatusBadge';
import { Toast, type ToastMessage } from '../components/common/Toast';
import { useNotifications } from '../hooks/useNotifications';
import { usePwaInstall } from '../hooks/usePwaInstall';
import { useAuth } from '../contexts/AuthContext';
import { getRegistrationAlerts } from '../services/alertService';
import { appConfig } from '../services/config';
import {
  getDeviceLabel,
  registerFcmDeviceToken,
  subscribeForegroundMessages,
  unregisterFcmDeviceToken,
} from '../services/firebaseClient';
import {
  getStoredFcmToken,
  setStoredFcmToken,
} from '../services/notificationService';
import { loadPreferences, savePreferences } from '../services/settingsService';
import { isSupabaseActive } from '../services/supabaseClient';
import {
  removePushSubscription,
  savePushSubscription,
  upsertUserPreferences,
} from '../services/supabase/preferencesService';
import type {
  DeviceSubscriptionState,
  RegistrationAlertItem,
  UserNotificationPreferences,
} from '../types';
import { formatDateTimeIST } from '../utils/formatters';

function ToggleRow({
  id,
  label,
  description,
  checked,
  onChange,
  disabled,
}: {
  id: string;
  label: string;
  description: string;
  checked: boolean;
  onChange: (next: boolean) => void;
  disabled?: boolean;
}) {
  return (
    <div className="flex items-start justify-between gap-4 py-3.5">
      <div>
        <label htmlFor={id} className="text-sm font-medium text-white">
          {label}
        </label>
        <p className="mt-0.5 text-xs text-slate-400">{description}</p>
      </div>
      <button
        id={id}
        type="button"
        role="switch"
        aria-checked={checked}
        disabled={disabled}
        onClick={() => onChange(!checked)}
        className={`relative mt-0.5 inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-full border transition focus:outline-none focus:ring-2 focus:ring-orbit-cyan/40 disabled:cursor-not-allowed disabled:opacity-40 ${
          checked
            ? 'border-orbit-cyan/50 bg-gradient-to-r from-orbit-blue to-orbit-cyan'
            : 'border-slate-600 bg-space-950'
        }`}
      >
        <span
          className={`inline-block h-4 w-4 transform rounded-full bg-white shadow transition ${
            checked ? 'translate-x-6' : 'translate-x-1'
          }`}
        />
      </button>
    </div>
  );
}

function SubscriptionBadge({ state }: { state: DeviceSubscriptionState }) {
  const map: Record<
    DeviceSubscriptionState,
    { label: string; tone: 'cyan' | 'emerald' | 'amber' | 'rose' | 'slate' }
  > = {
    subscribed: { label: 'Subscribed (FCM)', tone: 'emerald' },
    not_subscribed: { label: 'Not Subscribed', tone: 'blue' as 'cyan' },
    unconfigured: { label: 'FCM Not Configured', tone: 'amber' },
    permission_blocked: { label: 'Permission Blocked', tone: 'rose' },
    unsupported: { label: 'Unsupported Browser', tone: 'slate' },
  };
  const cfg = map[state];
  return <StatusBadge label={cfg.label} tone={cfg.tone} dot />;
}

export function SettingsPage() {
  const { user } = useAuth();
  const [prefs, setPrefs] = useState<UserNotificationPreferences>(() => loadPreferences());
  const { permission, subscriptionState, sendTest, refresh } = useNotifications();
  const { canInstall, isInstalled, promptInstall } = usePwaInstall();
  const [toast, setToast] = useState<ToastMessage | null>(null);
  const [testing, setTesting] = useState(false);
  const [busyPush, setBusyPush] = useState(false);
  const [alerts, setAlerts] = useState<RegistrationAlertItem[]>([]);

  useEffect(() => {
    void getRegistrationAlerts()
      .then((res) => setAlerts(res.data))
      .catch(() => setAlerts([]));
  }, []);

  // Foreground FCM message listener (shows in-app toast instead of duplicate OS popup)
  useEffect(() => {
    let cleanup: () => void = () => undefined;
    void subscribeForegroundMessages(({ title, body }) => {
      showToast('info', body ? `${title}: ${body}` : title);
    }).then((unsub) => {
      cleanup = unsub;
    });
    return () => cleanup();
  }, []);

  const registeredMissions = alerts.filter((a) => a.userStatus === 'registered');
  const acknowledgedMissions = alerts.filter((a) => a.userStatus === 'acknowledged');
  const vapidLooksShort =
    Boolean(appConfig.firebase.vapidKey) && appConfig.firebase.vapidKey.length < 70;

  const showToast = (tone: ToastMessage['tone'], text: string) => {
    setToast({ id: String(Date.now()), tone, text });
  };

  useEffect(() => {
    if (!toast) return;
    const t = window.setTimeout(() => setToast(null), 4500);
    return () => window.clearTimeout(t);
  }, [toast]);

  const updatePrefs = (patch: Partial<UserNotificationPreferences>) => {
    setPrefs((prev) => {
      const next = { ...prev, ...patch };
      savePreferences(next);
      if (isSupabaseActive() && user) {
        void upsertUserPreferences(user.id, {
          push_enabled: next.pushEnabled,
          repeat_reminders_enabled: next.repeatRemindersEnabled,
          reminder_interval_hours: next.reminderIntervalHours,
        }).catch(() => undefined);
      }
      return next;
    });
  };

  const handleTogglePush = async (enable: boolean) => {
    setBusyPush(true);
    try {
      if (!enable) {
        const storedToken = getStoredFcmToken();
        if (storedToken) {
          if (user) {
            await removePushSubscription(storedToken).catch(() => undefined);
          }
          await unregisterFcmDeviceToken().catch(() => false);
          setStoredFcmToken(null);
        }
        updatePrefs({ pushEnabled: false });
        refresh();
        showToast('info', 'Push notifications disabled and device token removed.');
        return;
      }

      if (appConfig.firebase.isConfigured) {
        const fcmRes = await registerFcmDeviceToken();
        if (!fcmRes.ok || !fcmRes.token) {
          updatePrefs({ pushEnabled: false });
          refresh();
          showToast(
            'error',
            fcmRes.reason ?? 'Could not enable Firebase push notifications.'
          );
          return;
        }

        setStoredFcmToken(fcmRes.token);

        if (user) {
          try {
            await savePushSubscription(user.id, fcmRes.token, getDeviceLabel());
            await upsertUserPreferences(user.id, {
              push_enabled: true,
              repeat_reminders_enabled: prefs.repeatRemindersEnabled,
              reminder_interval_hours: prefs.reminderIntervalHours,
            });
          } catch (err) {
            showToast(
              'info',
              `Device token created, but saving to Supabase failed: ${
                err instanceof Error ? err.message : 'check RLS / migrations'
              }`
            );
          }
        }

        updatePrefs({ pushEnabled: true });
        refresh();
        showToast(
          'success',
          user
            ? 'Push notifications enabled and device registered with your account.'
            : 'Browser permission & FCM token created. Sign in to sync with Supabase.'
        );
        return;
      }

      updatePrefs({ pushEnabled: false });
      refresh();
      showToast('error', 'Firebase Cloud Messaging keys are not configured.');
    } finally {
      setBusyPush(false);
    }
  };

  const handleTestNotification = async () => {
    setTesting(true);
    try {
      const res = await sendTest();
      if (res.ok) {
        showToast('success', 'Browser notification dispatched.');
      } else {
        showToast('error', res.reason ?? 'Could not send test notification.');
      }
    } finally {
      setTesting(false);
    }
  };

  return (
    <div className="animate-fade-in space-y-6">
      <PageHeader
        eyebrow="Preferences"
        title="Settings"
        subtitle="Configure notification preferences, reminder intervals, and Progressive Web App installation."
      />

      <div className="grid gap-6 lg:grid-cols-12">
        <div className="space-y-6 lg:col-span-7">
          {/* Notification Controls */}
          <GlassCard className="p-5 sm:p-6">
            <div className="mb-2 flex items-center gap-2">
              <Bell className="h-5 w-5 text-orbit-electric" />
              <h2 className="text-base font-semibold text-white">Notification Controls</h2>
            </div>

            <div className="mb-3 rounded-xl border border-orbit-cyan/25 bg-orbit-cyan/10 p-3.5 text-xs leading-relaxed text-cyan-100">
              Launch View Gallery slots at Sriharikota often fill quickly. Enable notifications
              to receive instant alerts when official registration opens, plus optional 48-hour
              reminders until you mark yourself registered or acknowledge the alert.
            </div>

            {vapidLooksShort && (
              <div className="mb-3 rounded-xl border border-amber-400/30 bg-amber-500/10 p-3 text-xs text-amber-100">
                <strong className="text-amber-200">Check VAPID Key:</strong>{' '}
                Your <code>VITE_FIREBASE_VAPID_KEY</code> looks shorter than a standard Firebase
                Web Push certificate key pair (~87 characters starting with <code>B</code>).
                Confirm it in Firebase Console → Cloud Messaging → Web Push certificates.
              </div>
            )}

            <div className="divide-y divide-slate-800/80">
              <ToggleRow
                id="push-enabled"
                label={busyPush ? 'Updating Notifications...' : 'Enable Push Notifications'}
                description="Requests browser permission only when toggled on, registers your FCM device token, and syncs it to your account."
                checked={prefs.pushEnabled && permission === 'granted'}
                onChange={(next) => void handleTogglePush(next)}
                disabled={permission === 'unsupported' || busyPush}
              />

              <ToggleRow
                id="repeat-reminders"
                label="Enable Repeat Reminders"
                description="Continue reminding while Launch View Gallery registration remains open and unacknowledged."
                checked={prefs.repeatRemindersEnabled}
                onChange={(next) => updatePrefs({ repeatRemindersEnabled: next })}
              />

              <div className="py-3.5">
                <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <label
                      htmlFor="reminder-interval"
                      className="text-sm font-medium text-white"
                    >
                      Reminder Interval (Hours)
                    </label>
                    <p className="mt-0.5 text-xs text-slate-400">
                      Default interval is 48 hours between repeat registration reminders.
                    </p>
                  </div>
                  <select
                    id="reminder-interval"
                    value={prefs.reminderIntervalHours}
                    onChange={(e) =>
                      updatePrefs({ reminderIntervalHours: Number(e.target.value) })
                    }
                    className="rounded-xl border border-slate-700 bg-space-950 px-3 py-2 text-sm text-white focus:border-orbit-cyan/60 focus:outline-none"
                  >
                    <option value={12}>Every 12 hours</option>
                    <option value={24}>Every 24 hours</option>
                    <option value={48}>Every 48 hours (Default)</option>
                    <option value={72}>Every 72 hours</option>
                  </select>
                </div>
              </div>
            </div>

            <div className="mt-4 flex flex-wrap items-center gap-3 border-t border-slate-800/80 pt-4">
              <button
                type="button"
                onClick={() => void handleTestNotification()}
                disabled={testing}
                className="inline-flex items-center gap-2 rounded-xl border border-orbit-cyan/40 bg-orbit-cyan/15 px-4 py-2 text-xs font-semibold text-cyan-100 transition hover:bg-orbit-cyan/25 disabled:opacity-50"
              >
                <Send className="h-3.5 w-3.5" />
                {testing ? 'Sending...' : 'Test Notification'}
              </button>
              <span className="text-[11px] text-slate-400">
                Uses the real browser Notification API (requires Granted permission).
              </span>
            </div>
          </GlassCard>

          {/* Alert Categories */}
          <GlassCard className="p-5 sm:p-6">
            <h2 className="mb-2 text-base font-semibold text-white">
              Notification Preferences
            </h2>
            <p className="mb-3 text-xs text-slate-400">
              Preferences are stored locally in your browser until Supabase user sync is
              configured.
            </p>
            <div className="divide-y divide-slate-800/80">
              <ToggleRow
                id="pref-reg-open"
                label="Registration Open Alerts"
                description="Alert immediately when Launch View Gallery registration opens."
                checked={prefs.notifyOnRegistrationOpen}
                onChange={(next) => updatePrefs({ notifyOnRegistrationOpen: next })}
              />
              <ToggleRow
                id="pref-date-change"
                label="Launch Date Changes"
                description="Notify when a mission moves from TBD/window to a confirmed date."
                checked={prefs.notifyOnDateChange}
                onChange={(next) => updatePrefs({ notifyOnDateChange: next })}
              />
              <ToggleRow
                id="pref-postpone"
                label="Postponements & Holds"
                description="Notify if a Sriharikota launch is postponed or cancelled."
                checked={prefs.notifyOnPostponement}
                onChange={(next) => updatePrefs({ notifyOnPostponement: next })}
              />
              <ToggleRow
                id="pref-launch-day"
                label="Launch Day Reminder"
                description="Receive a reminder ahead of a confirmed T-0 launch time."
                checked={prefs.notifyOnLaunchDay}
                onChange={(next) => updatePrefs({ notifyOnLaunchDay: next })}
              />
            </div>
          </GlassCard>
        </div>

        <div className="space-y-6 lg:col-span-5">
          {/* Device & Permission Status */}
          <GlassCard className="p-5 sm:p-6">
            <h2 className="text-base font-semibold text-white">
              Device & Permission Status
            </h2>

            <dl className="mt-4 space-y-3 text-xs">
              <div className="flex items-center justify-between gap-2 rounded-xl border border-slate-700/60 bg-space-950/60 px-3.5 py-3">
                <dt className="text-slate-300">Notification Permission</dt>
                <dd>
                  <PermissionBadge state={permission} />
                </dd>
              </div>

              <div className="flex items-center justify-between gap-2 rounded-xl border border-slate-700/60 bg-space-950/60 px-3.5 py-3">
                <dt className="text-slate-300">Device Subscription</dt>
                <dd>
                  <SubscriptionBadge state={subscriptionState} />
                </dd>
              </div>

              <div className="flex items-center justify-between gap-2 rounded-xl border border-slate-700/60 bg-space-950/60 px-3.5 py-3">
                <dt className="text-slate-300">Firebase Cloud Messaging</dt>
                <dd className="font-medium text-amber-300">
                  {appConfig.firebase.isConfigured ? 'Keys Present' : 'Pending Setup'}
                </dd>
              </div>

              <div className="flex items-center justify-between gap-2 rounded-xl border border-slate-700/60 bg-space-950/60 px-3.5 py-3">
                <dt className="text-slate-300">Supabase Backend</dt>
                <dd className="font-medium text-amber-300">
                  {appConfig.supabase.isConfigured ? 'Configured' : 'Pending Setup'}
                </dd>
              </div>
            </dl>

            <div className="mt-4 flex items-start gap-2 rounded-xl border border-sky-400/20 bg-sky-500/5 p-3 text-[11px] leading-relaxed text-slate-300">
              <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-orbit-electric" />
              <span>
                Remote background push notifications require HTTPS, Firebase Cloud
                Messaging credentials, and a Supabase Edge Function sender. No fake push
                tokens are generated in Phase 1.
              </span>
            </div>
          </GlassCard>

          {/* PWA Installation */}
          <GlassCard className="p-5 sm:p-6">
            <div className="flex items-center gap-2">
              <Smartphone className="h-5 w-5 text-orbit-cyan" />
              <h2 className="text-base font-semibold text-white">Install as App (PWA)</h2>
            </div>

            {isInstalled ? (
              <div className="mt-3 flex items-center gap-2 rounded-xl border border-emerald-400/30 bg-emerald-500/10 p-3 text-xs text-emerald-100">
                <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />
                ISRO Launch is installed on this device.
              </div>
            ) : canInstall ? (
              <button
                type="button"
                onClick={() => void promptInstall()}
                className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-orbit-blue to-orbit-cyan px-4 py-2.5 text-sm font-semibold text-white shadow-glow-cyan transition hover:brightness-110"
              >
                <Download className="h-4 w-4" />
                Install ISRO Launch
              </button>
            ) : null}

            <ol className="mt-4 space-y-2.5 text-xs leading-relaxed text-slate-300">
              <li className="flex gap-2.5">
                <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-orbit-cyan/20 font-mono text-[10px] font-bold text-orbit-glow">
                  1
                </span>
                <span>
                  Open ISRO Launch over HTTPS in <strong className="text-white">Android Chrome</strong>.
                </span>
              </li>
              <li className="flex gap-2.5">
                <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-orbit-cyan/20 font-mono text-[10px] font-bold text-orbit-glow">
                  2
                </span>
                <span>
                  Tap the browser menu (<strong className="text-white">⋮</strong>) and choose{' '}
                  <strong className="text-white">Install app</strong> or{' '}
                  <strong className="text-white">Add to Home screen</strong>.
                </span>
              </li>
              <li className="flex gap-2.5">
                <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-orbit-cyan/20 font-mono text-[10px] font-bold text-orbit-glow">
                  3
                </span>
                <span>
                  Launch from your home screen for a full-screen aerospace tracker with
                  offline fallback support.
                </span>
              </li>
            </ol>
          </GlassCard>
        </div>
      </div>

      {/* Account Security: Change Password & OTP Recovery */}
      {user && <ChangePasswordCard />}

      {/* Registered / Acknowledged Missions & Notification History */}
      <div className="grid gap-6 lg:grid-cols-3">
        <GlassCard className="p-5">
          <h2 className="text-sm font-semibold text-white">Registered Missions</h2>
          <p className="mt-1 text-xs text-slate-400">
            Repeat reminders are permanently stopped for these missions.
          </p>
          {registeredMissions.length === 0 ? (
            <p className="mt-4 text-xs text-slate-500">No missions marked as registered yet.</p>
          ) : (
            <ul className="mt-3 space-y-2 text-xs">
              {registeredMissions.map((m) => (
                <li
                  key={m.id}
                  className="rounded-xl border border-emerald-400/25 bg-emerald-500/10 p-3"
                >
                  <Link
                    to={`/launches/${m.missionSlug}`}
                    className="font-semibold text-emerald-100 hover:underline"
                  >
                    {m.missionName}
                  </Link>
                  <p className="mt-0.5 text-[11px] text-emerald-200/80">
                    Registered: {formatDateTimeIST(m.registeredAtIso)}
                  </p>
                </li>
              ))}
            </ul>
          )}
        </GlassCard>

        <GlassCard className="p-5">
          <h2 className="text-sm font-semibold text-white">Acknowledged Missions</h2>
          <p className="mt-1 text-xs text-slate-400">
            Alerts you explicitly acknowledged to pause future reminders.
          </p>
          {acknowledgedMissions.length === 0 ? (
            <p className="mt-4 text-xs text-slate-500">No acknowledged alerts yet.</p>
          ) : (
            <ul className="mt-3 space-y-2 text-xs">
              {acknowledgedMissions.map((m) => (
                <li
                  key={m.id}
                  className="rounded-xl border border-sky-400/25 bg-sky-500/10 p-3"
                >
                  <Link
                    to={`/launches/${m.missionSlug}`}
                    className="font-semibold text-sky-100 hover:underline"
                  >
                    {m.missionName}
                  </Link>
                  <p className="mt-0.5 text-[11px] text-sky-200/80">
                    Acknowledged: {formatDateTimeIST(m.lastAcknowledgedIso)}
                  </p>
                </li>
              ))}
            </ul>
          )}
        </GlassCard>

        <GlassCard className="p-5">
          <div className="flex items-center gap-2">
            <History className="h-4 w-4 text-orbit-electric" />
            <h2 className="text-sm font-semibold text-white">Notification History</h2>
          </div>
          <p className="mt-1 text-xs text-slate-400">
            Delivery history synced from Supabase once FCM is active.
          </p>
          {alerts.length === 0 ? (
            <p className="mt-4 text-xs text-slate-500">No notification events recorded yet.</p>
          ) : (
            <ul className="mt-3 space-y-2 text-xs">
              {alerts.map((m) => (
                <li
                  key={m.id}
                  className="flex items-center justify-between gap-2 rounded-xl border border-slate-700/60 bg-space-950/60 px-3 py-2.5"
                >
                  <div className="min-w-0">
                    <p className="truncate font-medium text-white">{m.missionName}</p>
                    <p className="text-[11px] text-slate-400">
                      Reminders tracked: {m.reminderCount}
                    </p>
                  </div>
                  <StatusBadge
                    label={m.userStatus === 'active' ? 'Active' : m.userStatus === 'registered' ? 'Registered' : 'Ack'}
                    tone={m.userStatus === 'registered' ? 'emerald' : m.userStatus === 'acknowledged' ? 'blue' : 'amber'}
                  />
                </li>
              ))}
            </ul>
          )}
        </GlassCard>
      </div>

      {toast && <Toast toast={toast} onDismiss={() => setToast(null)} />}
    </div>
  );
}
