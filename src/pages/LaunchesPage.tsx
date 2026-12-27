import { useCallback, useEffect, useState } from 'react';
import { Rocket, Search, X } from 'lucide-react';
import { EmptyState } from '../components/common/EmptyState';
import { ErrorState } from '../components/common/ErrorState';
import { LoadingState } from '../components/common/LoadingState';
import { MockDataBanner } from '../components/common/MockDataBanner';
import { PageHeader } from '../components/common/PageHeader';
import { MissionCard } from '../components/missions/MissionCard';
import { getMissions } from '../services/launchService';
import type { LaunchMission, MissionStatus } from '../types';
import { cn } from '../utils/cn';

const STATUS_TABS: Array<{ value: MissionStatus | 'all'; label: string }> = [
  { value: 'all', label: 'All Missions' },
  { value: 'upcoming', label: 'Upcoming' },
  { value: 'completed', label: 'Completed' },
  { value: 'postponed', label: 'Postponed' },
  { value: 'delayed', label: 'Delayed' },
  { value: 'cancelled', label: 'Cancelled' },
];

export function LaunchesPage() {
  const [status, setStatus] = useState<MissionStatus | 'all'>('all');
  const [query, setQuery] = useState('');
  const [missions, setMissions] = useState<LaunchMission[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadMissions = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await getMissions({ status, query });
      setMissions(res.data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to fetch missions.');
    } finally {
      setLoading(false);
    }
  }, [status, query]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void loadMissions();
    }, 150);
    return () => window.clearTimeout(timer);
  }, [loadMissions]);

  return (
    <div className="animate-fade-in space-y-6">
      <PageHeader
        eyebrow="Launch Manifest"
        title="Sriharikota Launches"
        subtitle="Browse upcoming, postponed, completed, and cancelled missions tracked for Satish Dhawan Space Centre (SDSC SHAR)."
      />

      <MockDataBanner />

      {/* Search & Filter Controls */}
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div
          className="flex flex-wrap gap-1.5 rounded-2xl border border-slate-800/80 bg-space-900/70 p-1.5"
          role="tablist"
          aria-label="Filter missions by status"
        >
          {STATUS_TABS.map((tab) => {
            const active = status === tab.value;
            return (
              <button
                key={tab.value}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setStatus(tab.value)}
                className={cn(
                  'rounded-xl px-3 py-1.5 text-xs font-medium transition',
                  active
                    ? 'bg-gradient-to-r from-orbit-blue to-orbit-cyan text-white shadow-glow-cyan'
                    : 'text-slate-300 hover:bg-white/5 hover:text-white'
                )}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        <div className="relative w-full lg:w-80">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search mission, rocket, or payload..."
            aria-label="Search missions"
            className="w-full rounded-xl border border-slate-700/80 bg-space-900/80 py-2.5 pl-10 pr-9 text-sm text-white placeholder:text-slate-500 focus:border-orbit-cyan/60 focus:outline-none focus:ring-2 focus:ring-orbit-cyan/20"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery('')}
              aria-label="Clear search"
              className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-md p-1 text-slate-400 hover:text-white"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Results */}
      {loading ? (
        <LoadingState label="Filtering Sriharikota missions..." />
      ) : error ? (
        <ErrorState message={error} onRetry={() => void loadMissions()} />
      ) : missions.length === 0 ? (
        <EmptyState
          icon={<Rocket className="h-6 w-6" />}
          title="No matching missions found"
          description="Try switching the status tab or clearing your search query to see all tracked missions."
          action={
            <button
              type="button"
              onClick={() => {
                setStatus('all');
                setQuery('');
              }}
              className="rounded-xl border border-orbit-cyan/40 bg-orbit-cyan/15 px-4 py-2 text-xs font-semibold text-cyan-100 transition hover:bg-orbit-cyan/25"
            >
              Reset filters
            </button>
          }
        />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {missions.map((mission) => (
            <MissionCard key={mission.id} mission={mission} />
          ))}
        </div>
      )}
    </div>
  );
}
