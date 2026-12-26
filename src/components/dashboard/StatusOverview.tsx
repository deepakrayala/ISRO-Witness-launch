import { Activity, Bell, BellRing, Clock } from 'lucide-react';
import { Link } from 'react-router-dom';
import type { MonitoringMetadata, NotificationPermissionState } from '../../types';
import { formatDateTimeIST, formatRelativeTime } from '../../utils/formatters';
import { GlassCard } from '../common/GlassCard';
import { PermissionBadge } from '../common/StatusBadge';

interface StatusOverviewProps {
  monitoring: MonitoringMetadata | null;
  permission: NotificationPermissionState;
  openAlertsCount: number;
  upcomingCount: number;
}

export function StatusOverview({
  monitoring,
  permission,
  openAlertsCount,
  upcomingCount,
}: StatusOverviewProps) {
  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
      <GlassCard className="p-4">
        <div className="flex items-center justify-between">
          <span className="text-xs font-medium text-slate-400">Open Registration</span>
          <BellRing className="h-4 w-4 text-emerald-300" />
        </div>
        <p className="mt-2 font-mono text-2xl font-bold text-white">{openAlertsCount}</p>
        <Link
          to="/alerts"
          className="mt-1 inline-block text-xs text-orbit-electric hover:underline"
        >
          View registration alerts →
        </Link>
      </GlassCard>

      <GlassCard className="p-4">
        <div className="flex items-center justify-between">
          <span className="text-xs font-medium text-slate-400">Upcoming Missions</span>
          <Activity className="h-4 w-4 text-orbit-cyan" />
        </div>
        <p className="mt-2 font-mono text-2xl font-bold text-white">{upcomingCount}</p>
        <Link
          to="/launches"
          className="mt-1 inline-block text-xs text-orbit-electric hover:underline"
        >
          Explore mission queue →
        </Link>
      </GlassCard>

      <GlassCard className="p-4">
        <div className="flex items-center justify-between">
          <span className="text-xs font-medium text-slate-400">Last Monitored</span>
          <Clock className="h-4 w-4 text-sky-300" />
        </div>
        <p className="mt-2 text-base font-semibold text-white">
          {monitoring ? formatRelativeTime(monitoring.lastCheckedIso) : '—'}
        </p>
        <p className="mt-1 truncate text-[11px] text-slate-400">
          {monitoring ? formatDateTimeIST(monitoring.lastCheckedIso) : 'Checking...'}
        </p>
      </GlassCard>

      <GlassCard className="p-4">
        <div className="flex items-center justify-between">
          <span className="text-xs font-medium text-slate-400">Notifications</span>
          <Bell className="h-4 w-4 text-orbit-electric" />
        </div>
        <div className="mt-2.5">
          <PermissionBadge state={permission} />
        </div>
        <Link
          to="/settings"
          className="mt-2 inline-block text-xs text-orbit-electric hover:underline"
        >
          Manage alert preferences →
        </Link>
      </GlassCard>
    </div>
  );
}
