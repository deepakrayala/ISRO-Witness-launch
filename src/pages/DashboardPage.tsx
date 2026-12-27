import { useCallback, useEffect, useState } from 'react';
import { BellRing, ExternalLink, RefreshCw, ShieldCheck } from 'lucide-react';
import { Link } from 'react-router-dom';
import { EmptyState } from '../components/common/EmptyState';
import { ErrorState } from '../components/common/ErrorState';
import { GlassCard } from '../components/common/GlassCard';
import { LoadingState } from '../components/common/LoadingState';
import { MockDataBanner } from '../components/common/MockDataBanner';
import { PageHeader } from '../components/common/PageHeader';
import { AnnouncementsFeed } from '../components/dashboard/AnnouncementsFeed';
import { NextLaunchHero } from '../components/dashboard/NextLaunchHero';
import { StatusOverview } from '../components/dashboard/StatusOverview';
import { useNotifications } from '../hooks/useNotifications';
import { useSupabaseRealtime } from '../hooks/useSupabaseRealtime';
import { getRegistrationAlerts } from '../services/alertService';
import { appConfig } from '../services/config';
import {
  getMissions,
  getMonitoringMetadata,
} from '../services/launchService';
import type {
  LaunchAnnouncement,
  LaunchMission,
  MonitoringMetadata,
} from '../types';
import { formatDateTimeIST } from '../utils/formatters';

interface DashboardState {
  nextMission: LaunchMission | null;
  upcomingCount: number;
  openAlertsCount: number;
  announcements: LaunchAnnouncement[];
  monitoring: MonitoringMetadata | null;
}

export function DashboardPage() {
  const { permission } = useNotifications();
  const [state, setState] = useState<DashboardState | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [missionsRes, monitoringRes, alertsRes] = await Promise.all([
        getMissions({ status: 'all' }),
        getMonitoringMetadata().catch(() => null),
        getRegistrationAlerts().catch(() => ({ data: [] })),
      ]);

      const allMissions = missionsRes.data;
      const upcomingMissions = allMissions.filter(
        (m) => m.status === 'upcoming' || m.status === 'in_progress'
      );

      const announcements: LaunchAnnouncement[] = allMissions.slice(0, 6).map((m) => ({
        id: `mission-${m.id}`,
        missionId: m.id,
        missionSlug: m.slug,
        title: m.name,
        summary: m.description,
        publishedAtIso: m.lastUpdatedIso,
        category: m.registrationStatus === 'open' ? 'registration' : 'mission_update',
        sourceLabel: m.sources[0]?.label ?? 'ISRO Official Launch Missions',
        sourceUrl: m.sources[0]?.url ?? m.registrationPortalUrl,
        isMockData: false,
      }));

      setState({
        nextMission: upcomingMissions[0] ?? null,
        upcomingCount: upcomingMissions.length,
        openAlertsCount: alertsRes.data.filter((a) => a.registrationStatus === 'open').length,
        announcements,
        monitoring: monitoringRes?.data ?? null,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load dashboard telemetry.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadDashboard();
  }, [loadDashboard]);

  useSupabaseRealtime(
    ['missions', 'registration_status', 'monitoring_status', 'registration_alerts'],
    () => {
      void loadDashboard();
    }
  );

  return (
    <div className="animate-fade-in space-y-6">
      <PageHeader
        eyebrow="Mission Control"
        title="Welcome to ISRO Launch"
        subtitle="Track upcoming ISRO rocket launches from SDSC SHAR, Sriharikota, and get timely alerts when Launch View Gallery registration opens."
        actions={
          <button
            type="button"
            onClick={() => void loadDashboard()}
            disabled={loading}
            className="inline-flex items-center gap-2 rounded-xl border border-slate-700/80 bg-space-850/80 px-3.5 py-2 text-xs font-medium text-slate-200 transition hover:border-orbit-cyan/40 hover:text-white disabled:opacity-50"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </button>
        }
      />

      <MockDataBanner />

      {loading && !state ? (
        <LoadingState label="Synchronizing Sriharikota mission feed..." />
      ) : error ? (
        <ErrorState message={error} onRetry={() => void loadDashboard()} />
      ) : state ? (
        <>
          {state.nextMission ? (
            <NextLaunchHero mission={state.nextMission} />
          ) : (
            <EmptyState
              title="No upcoming Sriharikota launches"
              description="When a new mission from SDSC SHAR is announced, it will appear here with schedule confidence and countdown details."
            />
          )}

          <StatusOverview
            monitoring={state.monitoring}
            permission={permission}
            openAlertsCount={state.openAlertsCount}
            upcomingCount={state.upcomingCount}
          />

          <div className="grid gap-6 lg:grid-cols-12">
            <div className="lg:col-span-8">
              <AnnouncementsFeed announcements={state.announcements} />
            </div>

            <div className="space-y-4 lg:col-span-4">
              <GlassCard className="p-5">
                <div className="flex items-center gap-2 text-sm font-semibold text-white">
                  <BellRing className="h-4 w-4 text-emerald-300" />
                  Launch View Gallery
                </div>
                <p className="mt-2 text-xs leading-relaxed text-slate-300">
                  Official visitor registration for witnessing Sriharikota launches is
                  hosted exclusively by SDSC SHAR. Always verify slot availability on the
                  official portal.
                </p>
                <a
                  href={appConfig.officialLinks.launchViewGallery}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-xl border border-orbit-cyan/35 bg-orbit-cyan/10 px-4 py-2 text-xs font-semibold text-cyan-100 transition hover:bg-orbit-cyan/20"
                >
                  Open Official LVG Portal
                  <ExternalLink className="h-3.5 w-3.5" />
                </a>
              </GlassCard>

              <GlassCard className="p-5">
                <div className="flex items-center gap-2 text-sm font-semibold text-white">
                  <ShieldCheck className="h-4 w-4 text-orbit-electric" />
                  Monitoring Status
                </div>
                <dl className="mt-3 space-y-2 text-xs">
                  <div className="flex items-center justify-between gap-2">
                    <dt className="text-slate-400">Last Checked</dt>
                    <dd className="text-right text-slate-200">
                      {state.monitoring
                        ? formatDateTimeIST(state.monitoring.lastCheckedIso)
                        : '—'}
                    </dd>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <dt className="text-slate-400">Sources Tracked</dt>
                    <dd className="font-mono text-white">
                      {state.monitoring?.sourceCount ?? 0}
                    </dd>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <dt className="text-slate-400">Pipeline Mode</dt>
                    <dd className="font-medium text-amber-300">
                      {appConfig.dataMode === 'supabase' ? 'Supabase Live' : 'Not Connected'}
                    </dd>
                  </div>
                </dl>
                <Link
                  to="/about"
                  className="mt-4 inline-block text-xs font-medium text-orbit-electric hover:underline"
                >
                  How information is verified →
                </Link>
              </GlassCard>
            </div>
          </div>
        </>
      ) : null}
    </div>
  );
}
