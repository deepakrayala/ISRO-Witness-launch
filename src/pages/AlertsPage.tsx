import { useCallback, useEffect, useState } from 'react';
import {
  BellOff,
  BellRing,
  CheckCircle2,
  Clock,
  ExternalLink,
  RotateCcw,
} from 'lucide-react';
import { Link, useSearchParams } from 'react-router-dom';
import { EmptyState } from '../components/common/EmptyState';
import { ErrorState } from '../components/common/ErrorState';
import { GlassCard } from '../components/common/GlassCard';
import { LoadingState } from '../components/common/LoadingState';
import { MockDataBanner } from '../components/common/MockDataBanner';
import { PageHeader } from '../components/common/PageHeader';
import {
  AlertStatusBadge,
  RegistrationStatusBadge,
} from '../components/common/StatusBadge';
import { Toast, type ToastMessage } from '../components/common/Toast';
import {
  acknowledgeAlert,
  getRegistrationAlerts,
  markAlertAsRegistered,
  resetAlertStatus,
} from '../services/alertService';
import type { RegistrationAlertItem } from '../types';
import { formatDateTimeIST, formatRelativeTime } from '../utils/formatters';

export function AlertsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [alerts, setAlerts] = useState<RegistrationAlertItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<ToastMessage | null>(null);

  const showToast = (tone: ToastMessage['tone'], text: string) => {
    setToast({ id: String(Date.now()), tone, text });
  };

  useEffect(() => {
    if (!toast) return;
    const t = window.setTimeout(() => setToast(null), 4000);
    return () => window.clearTimeout(t);
  }, [toast]);

  const loadAlerts = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await getRegistrationAlerts();
      setAlerts(res.data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load registration alerts.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadAlerts();
  }, [loadAlerts]);

  // Handle Service Worker notification action deep-links (?action=...&alertId=...)
  useEffect(() => {
    const action = searchParams.get('action');
    const alertId = searchParams.get('alertId');
    if (!action || !alertId || loading) return;

    const runAction = async () => {
      try {
        if (action === 'mark_registered') {
          const updated = await markAlertAsRegistered(alertId);
          if (updated) {
            setAlerts((prev) => prev.map((a) => (a.id === alertId ? updated : a)));
            showToast('success', 'Marked as Registered. Repeat reminders stopped.');
          }
        } else if (action === 'acknowledge') {
          const updated = await acknowledgeAlert(alertId);
          if (updated) {
            setAlerts((prev) => prev.map((a) => (a.id === alertId ? updated : a)));
            showToast('info', 'Alert acknowledged. Repeat reminders stopped.');
          }
        }
      } catch (err) {
        showToast(
          'error',
          err instanceof Error ? err.message : 'Unable to process notification action.'
        );
      } finally {
        setSearchParams({}, { replace: true });
      }
    };

    void runAction();
  }, [searchParams, setSearchParams, loading]);

  const handleMarkRegistered = async (alertId: string) => {
    const updated = await markAlertAsRegistered(alertId);
    if (updated) {
      setAlerts((prev) => prev.map((a) => (a.id === alertId ? updated : a)));
      showToast('success', 'Marked as Registered locally. Repeat reminders paused.');
    }
  };

  const handleAcknowledge = async (alertId: string) => {
    const updated = await acknowledgeAlert(alertId);
    if (updated) {
      setAlerts((prev) => prev.map((a) => (a.id === alertId ? updated : a)));
      showToast('info', 'Alert acknowledged locally.');
    }
  };

  const handleReset = async (alertId: string) => {
    const updated = await resetAlertStatus(alertId);
    if (updated) {
      setAlerts((prev) => prev.map((a) => (a.id === alertId ? updated : a)));
      showToast('info', 'Alert status reset to active.');
    }
  };

  return (
    <div className="animate-fade-in space-y-6">
      <PageHeader
        eyebrow="Gallery Monitoring"
        title="Registration Alerts"
        subtitle="Track missions with open Launch View Gallery registration, inspect reminder cadence, and record your registration status."
      />

      <MockDataBanner />

      {loading ? (
        <LoadingState label="Checking active registration alerts..." />
      ) : error ? (
        <ErrorState message={error} onRetry={() => void loadAlerts()} />
      ) : alerts.length === 0 ? (
        <EmptyState
          icon={<BellOff className="h-6 w-6" />}
          title="No open registration alerts"
          description="When SDSC SHAR opens Launch View Gallery registration for an upcoming mission, it will appear here immediately."
        />
      ) : (
        <div className="space-y-4">
          {alerts.map((alert) => (
            <GlassCard key={alert.id} className="p-5 sm:p-6">
              <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <RegistrationStatusBadge status={alert.registrationStatus} />
                    <AlertStatusBadge status={alert.userStatus} />
                  </div>

                  <h2 className="mt-2.5 text-lg font-semibold text-white">
                    <Link
                      to={`/launches/${alert.missionSlug}`}
                      className="transition hover:text-orbit-electric"
                    >
                      {alert.missionName}
                    </Link>
                  </h2>
                  <p className="mt-1 text-xs text-slate-400">
                    {alert.vehicle} • {alert.launchSite}
                  </p>

                  <dl className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                    <div className="rounded-xl border border-slate-700/60 bg-space-950/60 p-3">
                      <dt className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                        Opens
                      </dt>
                      <dd className="mt-1 text-xs font-medium text-white">
                        {formatDateTimeIST(alert.registrationOpenIso)}
                      </dd>
                    </div>

                    <div className="rounded-xl border border-slate-700/60 bg-space-950/60 p-3">
                      <dt className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                        Closes
                      </dt>
                      <dd className="mt-1 text-xs font-medium text-white">
                        {formatDateTimeIST(alert.registrationCloseIso)}
                      </dd>
                    </div>

                    <div className="rounded-xl border border-slate-700/60 bg-space-950/60 p-3">
                      <dt className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                        Reminders Sent
                      </dt>
                      <dd className="mt-1 font-mono text-sm font-semibold text-white">
                        {alert.reminderCount}
                      </dd>
                    </div>

                    <div className="rounded-xl border border-slate-700/60 bg-space-950/60 p-3">
                      <dt className="flex items-center gap-1 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                        <Clock className="h-3 w-3" />
                        Next Reminder
                      </dt>
                      <dd className="mt-1 text-xs font-medium text-white">
                        {alert.nextReminderIso
                          ? `${formatRelativeTime(alert.nextReminderIso)} (${formatDateTimeIST(alert.nextReminderIso)})`
                          : 'Paused'}
                      </dd>
                    </div>
                  </dl>
                </div>

                {/* Action controls */}
                <div className="flex flex-col gap-2 lg:w-60 lg:shrink-0">
                  <a
                    href={alert.registrationPortalUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-orbit-blue to-orbit-cyan px-4 py-2.5 text-xs font-semibold text-white shadow-glow-cyan transition hover:brightness-110"
                  >
                    Official Registration Link
                    <ExternalLink className="h-3.5 w-3.5" />
                  </a>

                  {alert.userStatus !== 'registered' && (
                    <button
                      type="button"
                      onClick={() => void handleMarkRegistered(alert.id)}
                      className="inline-flex items-center justify-center gap-2 rounded-xl border border-emerald-400/40 bg-emerald-500/15 px-4 py-2 text-xs font-semibold text-emerald-100 transition hover:bg-emerald-500/25"
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      Mark as Registered
                    </button>
                  )}

                  {alert.userStatus === 'active' && (
                    <button
                      type="button"
                      onClick={() => void handleAcknowledge(alert.id)}
                      className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-600/80 bg-space-850 px-4 py-2 text-xs font-semibold text-slate-200 transition hover:border-orbit-electric/40 hover:text-white"
                    >
                      <BellRing className="h-3.5 w-3.5" />
                      Acknowledge Alert
                    </button>
                  )}

                  {alert.userStatus !== 'active' && (
                    <button
                      type="button"
                      onClick={() => void handleReset(alert.id)}
                      className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-700/80 px-4 py-2 text-xs font-medium text-slate-300 transition hover:bg-white/5 hover:text-white"
                    >
                      <RotateCcw className="h-3.5 w-3.5" />
                      Reset Alert State
                    </button>
                  )}
                </div>
              </div>
            </GlassCard>
          ))}
        </div>
      )}

      {toast && <Toast toast={toast} onDismiss={() => setToast(null)} />}
    </div>
  );
}
