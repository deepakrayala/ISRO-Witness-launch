import { ArrowRight, Calendar, MapPin, Package, Rocket } from 'lucide-react';
import { Link } from 'react-router-dom';
import type { LaunchMission } from '../../types';
import { formatDateOnlyIST } from '../../utils/formatters';
import { GlassCard } from '../common/GlassCard';
import {
  ConfidenceBadge,
  MissionStatusBadge,
  RegistrationStatusBadge,
} from '../common/StatusBadge';

export function MissionCard({ mission }: { mission: LaunchMission }) {
  return (
    <GlassCard
      hover
      className={`relative flex h-full flex-col overflow-hidden p-5 ${
        mission.registrationStatus === 'open'
          ? 'border-emerald-400/50 ring-1 ring-emerald-400/20'
          : ''
      }`}
    >
      {mission.registrationStatus === 'open' && (
        <div className="-mx-5 -mt-5 mb-3.5 flex items-center justify-center gap-1.5 bg-gradient-to-r from-emerald-600 via-emerald-500 to-teal-500 px-3 py-1.5 text-[10px] font-bold uppercase tracking-[0.16em] text-white">
          <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-white" />
          Registration Open
        </div>
      )}
      <div className="mb-3 flex flex-wrap items-center gap-2">
        <MissionStatusBadge status={mission.status} />
        <RegistrationStatusBadge status={mission.registrationStatus} />
        {(mission.status === 'postponed' || mission.status === 'delayed') &&
          mission.statusVerificationLevel === 'REPORTED' && (
            <span className="rounded-full border border-amber-400/35 bg-amber-500/10 px-2 py-0.5 text-[10px] font-medium text-amber-200">
              Reported Postponement
            </span>
          )}
        {mission.status === 'cancelled' && (
          <span className="rounded-full border border-rose-400/35 bg-rose-500/10 px-2 py-0.5 text-[10px] font-medium text-rose-200">
            {mission.cancellationVerified ? 'Officially Cancelled' : 'Reported Cancellation'}
          </span>
        )}
        {mission.hasSourceDisagreement && (
          <span className="rounded-full border border-amber-400/35 bg-amber-500/10 px-2 py-0.5 text-[10px] font-medium text-amber-200">
            Sources Disagree
          </span>
        )}
      </div>

      <h3 className="text-base font-semibold leading-snug text-white">
        {mission.name}
      </h3>
      <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-slate-300/90">
        {mission.description}
      </p>

      <dl className="mt-4 space-y-2 border-t border-slate-800/80 pt-3.5 text-xs">
        <div className="flex items-start gap-2 text-slate-300">
          <Rocket className="mt-0.5 h-3.5 w-3.5 shrink-0 -rotate-45 text-orbit-electric" />
          <span className="break-words font-medium text-white">{mission.vehicle}</span>
        </div>
        <div className="flex items-start gap-2 text-slate-300">
          <Package className="mt-0.5 h-3.5 w-3.5 shrink-0 text-orbit-cyan" />
          <span className="break-words">{mission.payload}</span>
        </div>
        <div className="flex items-start gap-2 text-slate-300">
          <Calendar className="mt-0.5 h-3.5 w-3.5 shrink-0 text-sky-300" />
          <span className="break-words">
            {mission.dateConfidence === 'confirmed' && mission.launchDateIso
              ? `Official launch date: ${formatDateOnlyIST(mission.launchDateIso)}`
              : mission.dateConfidence === 'tbd'
                ? 'Launch date not announced yet'
                : mission.launchWindowLabel}
          </span>
        </div>
        <div className="flex items-start gap-2 text-slate-400">
          <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-300" />
          <span className="break-words">{mission.launchSite}</span>
        </div>
        {(mission.status === 'postponed' || mission.status === 'delayed') && (
          <div className="mt-2 rounded-xl border border-amber-400/25 bg-amber-500/10 p-2.5 text-[11px] text-amber-100">
            <p className="font-semibold text-amber-200">
              Postponements: {mission.postponementCount ?? 0}
            </p>
            {mission.originalLaunchLabel && (
              <p className="mt-0.5 text-amber-100/90">
                Original: {mission.originalLaunchLabel}
              </p>
            )}
            {mission.latestPostponementReason && (
              <p className="mt-0.5 text-amber-100/85">
                Reason: {mission.latestPostponementReason}
              </p>
            )}
          </div>
        )}
        {mission.status === 'cancelled' && mission.cancellationReason && (
          <div className="mt-2 rounded-xl border border-rose-400/25 bg-rose-500/10 p-2.5 text-[11px] text-rose-100">
            <p className="font-semibold text-rose-200">
              {mission.cancellationVerified ? 'Officially Cancelled' : 'Reported Cancellation'}
            </p>
            <p className="mt-0.5 text-rose-100/90">{mission.cancellationReason}</p>
          </div>
        )}
      </dl>

      <div className="mt-auto flex items-center justify-between gap-2 pt-4">
        <ConfidenceBadge confidence={mission.dateConfidence} />
        <Link
          to={`/launches/${mission.slug}`}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-orbit-electric transition hover:text-orbit-glow"
        >
          View Details
          <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      </div>
    </GlassCard>
  );
}
