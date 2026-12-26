import { ArrowRight, Calendar, ExternalLink, MapPin, Package, Rocket } from 'lucide-react';
import { Link } from 'react-router-dom';
import type { LaunchMission } from '../../types';
import { formatDateTimeIST } from '../../utils/formatters';
import {
  ConfidenceBadge,
  MissionStatusBadge,
  RegistrationStatusBadge,
} from '../common/StatusBadge';
import { CountdownTimer } from './CountdownTimer';

interface NextLaunchHeroProps {
  mission: LaunchMission;
}

export function NextLaunchHero({ mission }: NextLaunchHeroProps) {
  return (
    <section className="glass-panel relative overflow-hidden rounded-3xl border border-orbit-cyan/25 p-5 shadow-glow-blue sm:p-7 lg:p-8">
      {/* Subtle orbital ring graphic inside hero */}
      <div
        className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full border border-orbit-cyan/15"
        aria-hidden="true"
      />
      <div
        className="pointer-events-none absolute -right-12 -top-12 h-48 w-48 rounded-full border border-sky-400/20"
        aria-hidden="true"
      />
      <div
        className="pointer-events-none absolute right-6 top-6 hidden h-28 w-28 items-center justify-center rounded-full bg-gradient-to-br from-orbit-blue/20 to-orbit-cyan/10 lg:flex"
        aria-hidden="true"
      >
        <Rocket className="h-12 w-12 -rotate-45 text-orbit-electric/70" />
      </div>

      <div className="relative z-10 grid gap-6 lg:grid-cols-12 lg:items-end">
        {/* Mission info */}
        <div className="lg:col-span-7">
          <div className="mb-3 flex flex-wrap items-center gap-2">
            <span className="text-[11px] font-semibold uppercase tracking-[0.2em] text-orbit-electric">
              Next Sriharikota Launch
            </span>
            <MissionStatusBadge status={mission.status} />
            <ConfidenceBadge confidence={mission.dateConfidence} />
            <RegistrationStatusBadge status={mission.registrationStatus} />
          </div>

          <h2 className="text-gradient-cyan text-2xl font-bold tracking-tight sm:text-3xl lg:text-4xl">
            {mission.name}
          </h2>

          <p className="mt-2.5 max-w-2xl text-sm leading-relaxed text-slate-300">
            {mission.description}
          </p>

          <dl className="mt-5 grid gap-3 sm:grid-cols-2">
            <div className="flex items-start gap-2.5 rounded-xl border border-slate-700/60 bg-space-950/55 px-3.5 py-2.5">
              <Rocket className="mt-0.5 h-4 w-4 shrink-0 text-orbit-electric" />
              <div className="min-w-0">
                <dt className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                  Rocket Type
                </dt>
                <dd className="truncate text-sm font-medium text-white">{mission.vehicle}</dd>
              </div>
            </div>

            <div className="flex items-start gap-2.5 rounded-xl border border-slate-700/60 bg-space-950/55 px-3.5 py-2.5">
              <Package className="mt-0.5 h-4 w-4 shrink-0 text-orbit-cyan" />
              <div className="min-w-0">
                <dt className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                  Payload
                </dt>
                <dd className="truncate text-sm font-medium text-white">{mission.payload}</dd>
              </div>
            </div>

            <div className="flex items-start gap-2.5 rounded-xl border border-slate-700/60 bg-space-950/55 px-3.5 py-2.5">
              <Calendar className="mt-0.5 h-4 w-4 shrink-0 text-sky-300" />
              <div className="min-w-0">
                <dt className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                  Expected Date / Time
                </dt>
                <dd className="text-sm font-medium text-white">
                  {mission.launchDateIso
                    ? formatDateTimeIST(mission.launchDateIso)
                    : mission.launchWindowLabel}
                </dd>
              </div>
            </div>

            <div className="flex items-start gap-2.5 rounded-xl border border-slate-700/60 bg-space-950/55 px-3.5 py-2.5">
              <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-emerald-300" />
              <div className="min-w-0">
                <dt className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                  Launch Site
                </dt>
                <dd className="truncate text-sm font-medium text-white">
                  {mission.launchSite}
                  {mission.launchPad ? ` • ${mission.launchPad}` : ''}
                </dd>
              </div>
            </div>
          </dl>
        </div>

        {/* Countdown & Actions */}
        <div className="flex flex-col gap-4 lg:col-span-5">
          <CountdownTimer
            targetIso={mission.launchDateIso}
            fallbackLabel={mission.launchWindowLabel}
          />

          <div className="flex flex-wrap gap-2.5">
            <Link
              to={`/launches/${mission.slug}`}
              className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-orbit-blue to-orbit-cyan px-4 py-2.5 text-sm font-semibold text-white shadow-glow-cyan transition hover:brightness-110"
            >
              Mission Details
              <ArrowRight className="h-4 w-4" />
            </Link>

            {mission.registrationStatus === 'open' && (
              <a
                href={mission.registrationPortalUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl border border-emerald-400/40 bg-emerald-500/15 px-4 py-2.5 text-sm font-semibold text-emerald-100 transition hover:bg-emerald-500/25"
              >
                LVG Portal
                <ExternalLink className="h-4 w-4" />
              </a>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
