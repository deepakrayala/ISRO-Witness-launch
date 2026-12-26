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
    <GlassCard hover className="flex h-full flex-col p-5">
      <div className="mb-3 flex flex-wrap items-center gap-2">
        <MissionStatusBadge status={mission.status} />
        <RegistrationStatusBadge status={mission.registrationStatus} />
      </div>

      <h3 className="text-base font-semibold leading-snug text-white">
        {mission.name}
      </h3>
      <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-slate-300/90">
        {mission.description}
      </p>

      <dl className="mt-4 space-y-2 border-t border-slate-800/80 pt-3.5 text-xs">
        <div className="flex items-center gap-2 text-slate-300">
          <Rocket className="h-3.5 w-3.5 shrink-0 text-orbit-electric" />
          <span className="truncate font-medium text-white">{mission.vehicle}</span>
        </div>
        <div className="flex items-center gap-2 text-slate-300">
          <Package className="h-3.5 w-3.5 shrink-0 text-orbit-cyan" />
          <span className="truncate">{mission.payload}</span>
        </div>
        <div className="flex items-center gap-2 text-slate-300">
          <Calendar className="h-3.5 w-3.5 shrink-0 text-sky-300" />
          <span className="truncate">
            {mission.launchDateIso
              ? formatDateOnlyIST(mission.launchDateIso)
              : mission.launchWindowLabel}
          </span>
        </div>
        <div className="flex items-center gap-2 text-slate-400">
          <MapPin className="h-3.5 w-3.5 shrink-0 text-emerald-300" />
          <span className="truncate">{mission.launchSite}</span>
        </div>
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
