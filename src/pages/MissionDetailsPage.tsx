import { useCallback, useEffect, useState } from 'react';
import {
  ArrowLeft,
  Calendar,
  ExternalLink,
  History,
  MapPin,
  Orbit,
  Package,
  Rocket,
  ShieldCheck,
} from 'lucide-react';
import { Link, useParams } from 'react-router-dom';
import { EmptyState } from '../components/common/EmptyState';
import { ErrorState } from '../components/common/ErrorState';
import { GlassCard } from '../components/common/GlassCard';
import { LoadingState } from '../components/common/LoadingState';
import { MockDataBanner } from '../components/common/MockDataBanner';
import {
  ConfidenceBadge,
  MissionStatusBadge,
  RegistrationStatusBadge,
  VerificationBadge,
} from '../components/common/StatusBadge';
import { CountdownTimer } from '../components/dashboard/CountdownTimer';
import { SourceList } from '../components/missions/SourceList';
import { getMissionBySlug } from '../services/launchService';
import type { LaunchMission } from '../types';
import { formatDateTimeIST, getRegistrationStatusLabel } from '../utils/formatters';

export function MissionDetailsPage() {
  const { slug } = useParams<{ slug: string }>();
  const [mission, setMission] = useState<LaunchMission | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadMission = useCallback(async () => {
    if (!slug) {
      setLoading(false);
      setMission(null);
      return;
    }

    setLoading(true);
    setError(null);
    try {
      const res = await getMissionBySlug(slug);
      setMission(res.data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load mission details.');
    } finally {
      setLoading(false);
    }
  }, [slug]);

  useEffect(() => {
    void loadMission();
  }, [loadMission]);

  return (
    <div className="animate-fade-in space-y-6">
      <Link
        to="/launches"
        className="inline-flex items-center gap-2 text-xs font-medium text-slate-300 transition hover:text-orbit-electric"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to Launches
      </Link>

      <MockDataBanner />

      {loading ? (
        <LoadingState label="Loading mission profile..." />
      ) : error ? (
        <ErrorState message={error} onRetry={() => void loadMission()} />
      ) : !mission ? (
        <EmptyState
          title="Mission not found"
          description="The requested mission record could not be located. It may have been removed or the URL may be incorrect."
          action={
            <Link
              to="/launches"
              className="rounded-xl border border-orbit-cyan/40 bg-orbit-cyan/15 px-4 py-2 text-xs font-semibold text-cyan-100"
            >
              Browse All Launches
            </Link>
          }
        />
      ) : (
        <>
          {/* Hero summary */}
          <GlassCard
            className={`overflow-hidden p-5 sm:p-7 ${
              mission.registrationStatus === 'open'
                ? 'border-emerald-400/50 ring-1 ring-emerald-400/25'
                : ''
            }`}
          >
            {mission.registrationStatus === 'open' && (
              <div className="-mx-5 -mt-5 mb-4 flex items-center justify-center gap-2 bg-gradient-to-r from-emerald-600 via-emerald-500 to-teal-500 px-4 py-2 text-center text-xs font-bold uppercase tracking-[0.16em] text-white sm:-mx-7 sm:-mt-7">
                <span className="h-2 w-2 animate-pulse rounded-full bg-white" />
                Registration Open for This Launch
              </div>
            )}
            <div className="flex flex-wrap items-center gap-2">
              <MissionStatusBadge status={mission.status} />
              <ConfidenceBadge confidence={mission.dateConfidence} />
              <RegistrationStatusBadge status={mission.registrationStatus} />
              <VerificationBadge status={mission.verificationStatus} />
            </div>

            <h1 className="text-gradient-cyan mt-3 text-2xl font-bold tracking-tight sm:text-3xl">
              {mission.name}
            </h1>
            <p className="mt-2.5 max-w-3xl text-sm leading-relaxed text-slate-300">
              {mission.description}
            </p>

            <div className="mt-6 grid gap-5 lg:grid-cols-12 lg:items-end">
              <dl className="grid gap-3 sm:grid-cols-2 lg:col-span-7">
                <div className="rounded-xl border border-slate-700/60 bg-space-950/60 p-3.5">
                  <dt className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                    <Rocket className="h-3.5 w-3.5 text-orbit-electric" />
                    Launch Vehicle
                  </dt>
                  <dd className="mt-1 text-sm font-medium text-white">{mission.vehicle}</dd>
                </div>

                <div className="rounded-xl border border-slate-700/60 bg-space-950/60 p-3.5">
                  <dt className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                    <Package className="h-3.5 w-3.5 text-orbit-cyan" />
                    Payload
                  </dt>
                  <dd className="mt-1 text-sm font-medium text-white">{mission.payload}</dd>
                </div>

                <div className="rounded-xl border border-slate-700/60 bg-space-950/60 p-3.5">
                  <dt className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                    <MapPin className="h-3.5 w-3.5 text-emerald-300" />
                    Launch Site
                  </dt>
                  <dd className="mt-1 text-sm font-medium text-white">
                    {mission.launchSite}
                    {mission.launchPad ? ` — ${mission.launchPad}` : ''}
                  </dd>
                </div>

                <div className="rounded-xl border border-slate-700/60 bg-space-950/60 p-3.5">
                  <dt className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                    <Calendar className="h-3.5 w-3.5 text-sky-300" />
                    Launch Date / Window
                  </dt>
                  <dd className="mt-1 text-sm font-medium text-white">
                    {mission.launchDateIso
                      ? formatDateTimeIST(mission.launchDateIso)
                      : mission.launchWindowLabel}
                  </dd>
                </div>

                {mission.orbit && (
                  <div className="rounded-xl border border-slate-700/60 bg-space-950/60 p-3.5 sm:col-span-2">
                    <dt className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                      <Orbit className="h-3.5 w-3.5 text-orbit-electric" />
                      Target Orbit
                    </dt>
                    <dd className="mt-1 text-sm font-medium text-white">{mission.orbit}</dd>
                  </div>
                )}
              </dl>

              <div className="flex flex-col gap-3 lg:col-span-5">
                {mission.status === 'upcoming' && (
                  <CountdownTimer
                    targetIso={mission.launchDateIso}
                    fallbackLabel={mission.launchWindowLabel}
                  />
                )}

                <a
                  href={mission.registrationPortalUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-orbit-blue to-orbit-cyan px-4 py-3 text-sm font-semibold text-white shadow-glow-cyan transition hover:brightness-110"
                >
                  Official Registration Portal
                  <ExternalLink className="h-4 w-4" />
                </a>
                <p className="text-center text-[11px] text-slate-400">
                  Last record update: {formatDateTimeIST(mission.lastUpdatedIso)}
                </p>
              </div>
            </div>
          </GlassCard>

          <div className="grid gap-6 lg:grid-cols-12">
            {/* Verification & Sources */}
            <GlassCard className="p-5 sm:p-6 lg:col-span-7">
              <div className="mb-4 flex items-center justify-between gap-2">
                <h2 className="flex items-center gap-2 text-base font-semibold text-white">
                  <ShieldCheck className="h-5 w-5 text-orbit-electric" />
                  Source Verification
                </h2>
                <VerificationBadge status={mission.verificationStatus} />
              </div>
              <SourceList sources={mission.sources} />
            </GlassCard>

            {/* Registration History */}
            <GlassCard className="p-5 sm:p-6 lg:col-span-5">
              <h2 className="mb-4 flex items-center gap-2 text-base font-semibold text-white">
                <History className="h-5 w-5 text-orbit-cyan" />
                Registration History
              </h2>

              {mission.registrationHistory.length === 0 ? (
                <p className="text-sm text-slate-400">
                  No registration status transitions recorded yet.
                </p>
              ) : (
                <ol className="relative space-y-4 border-l border-slate-700/80 pl-5">
                  {mission.registrationHistory.map((ev) => (
                    <li key={ev.id} className="relative">
                      <span
                        className="absolute -left-[25px] top-1.5 h-2.5 w-2.5 rounded-full border-2 border-space-900 bg-orbit-electric"
                        aria-hidden="true"
                      />
                      <p className="text-xs font-semibold text-white">
                        {getRegistrationStatusLabel(ev.status)}
                      </p>
                      <p className="text-[11px] text-slate-400">
                        {formatDateTimeIST(ev.timestamp)}
                      </p>
                      <p className="mt-1 text-xs leading-relaxed text-slate-300/90">
                        {ev.note}
                      </p>
                    </li>
                  ))}
                </ol>
              )}
            </GlassCard>
          </div>
        </>
      )}
    </div>
  );
}
