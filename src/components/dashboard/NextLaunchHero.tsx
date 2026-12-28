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
    <section
      className={`glass-panel relative overflow-hidden rounded-2xl border p-4 shadow-glow-blue sm:rounded-3xl sm:p-7 lg:p-8 ${
        mission.registrationStatus === 'open'
          ? 'border-emerald-400/50 ring-1 ring-emerald-400/25'
          : 'border-orbit-cyan/25'
      }`}
    >
      {/* Prominent Green Ribbon when Launch View Gallery registration is OPEN */}
      {mission.registrationStatus === 'open' && (
        <div className="mb-4 -mx-4 -mt-4 flex items-center justify-center gap-2 bg-gradient-to-r from-emerald-600 via-emerald-500 to-teal-500 px-4 py-2 text-center text-xs font-bold uppercase tracking-[0.16em] text-white shadow-md sm:-mx-7 sm:-mt-7 lg:-mx-8 lg:-mt-8">
          <span className="h-2 w-2 animate-pulse rounded-full bg-white" />
          Registration Open for This Launch
        </div>
      )}
      {/* Subtle orbital ring graphic inside hero */}
      <div
        className="pointer-events-none absolute -right-24 -top-24 hidden h-72 w-72 rounded-full border border-orbit-cyan/15 sm:block"
        aria-hidden="true"
      />
      <div
        className="pointer-events-none absolute -right-12 -top-12 hidden h-48 w-48 rounded-full border border-sky-400/20 sm:block"
        aria-hidden="true"
      />
      <div
        className="pointer-events-none absolute right-6 top-6 hidden h-28 w-28 items-center justify-center rounded-full bg-gradient-to-br from-orbit-blue/20 to-orbit-cyan/10 lg:flex"
        aria-hidden="true"
      >
        <Rocket className="h-12 w-12 -rotate-45 text-orbit-electric/70" />
      </div>

      <div className="relative z-10 grid gap-5 sm:gap-6 lg:grid-cols-12 lg:items-end">
        {/* Mission info */}
        <div className="min-w-0 lg:col-span-7">
          <div className="mb-3 flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center">
            <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.18em] text-orbit-electric">
              <Rocket className="h-3.5 w-3.5 -rotate-45" />
              Next Sriharikota Launch
            </span>
            <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
              <MissionStatusBadge status={mission.status} />
              <ConfidenceBadge confidence={mission.dateConfidence} />
              <RegistrationStatusBadge status={mission.registrationStatus} />
            </div>
          </div>

          <h2 className="text-gradient-cyan break-words text-xl font-bold leading-tight tracking-tight sm:text-3xl lg:text-4xl">
            {mission.name}
          </h2>

          <p className="mt-2.5 max-w-2xl break-words text-sm leading-relaxed text-slate-200/95">
            {mission.description}
          </p>

          <dl className="mt-4 grid grid-cols-1 gap-2.5 sm:mt-5 sm:grid-cols-2 sm:gap-3">
            <div className="flex items-start gap-2.5 rounded-xl border border-slate-700/70 bg-space-950/70 px-3.5 py-3">
              <Rocket className="mt-0.5 h-4 w-4 shrink-0 -rotate-45 text-orbit-electric" />
              <div className="min-w-0 flex-1">
                <dt className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                  Rocket Type
                </dt>
                <dd className="mt-0.5 break-words text-sm font-medium leading-snug text-white">
                  {mission.vehicle}
                </dd>
              </div>
            </div>

            <div className="flex items-start gap-2.5 rounded-xl border border-slate-700/70 bg-space-950/70 px-3.5 py-3">
              <Package className="mt-0.5 h-4 w-4 shrink-0 text-orbit-cyan" />
              <div className="min-w-0 flex-1">
                <dt className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                  Payload
                </dt>
                <dd className="mt-0.5 break-words text-sm font-medium leading-snug text-white">
                  {mission.payload}
                </dd>
              </div>
            </div>

            <div className="flex items-start gap-2.5 rounded-xl border border-slate-700/70 bg-space-950/70 px-3.5 py-3">
              <Calendar className="mt-0.5 h-4 w-4 shrink-0 text-sky-300" />
              <div className="min-w-0 flex-1">
                <dt className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                  Expected Date / Time
                </dt>
                <dd className="mt-0.5 break-words text-sm font-medium leading-snug text-white">
                  {mission.dateConfidence === 'confirmed' && mission.launchDateIso ? (
                    <>Official launch date: {formatDateTimeIST(mission.launchDateIso)}</>
                  ) : mission.dateConfidence === 'tbd' ? (
                    <>Launch date not announced yet</>
                  ) : (
                    <>
                      <span>{mission.launchWindowLabel}</span>
                      <span className="mt-0.5 block text-[11px] font-normal text-amber-200/90">
                        {mission.dateConfidence === 'window'
                          ? 'Estimated based on secondary reports'
                          : 'Target window — subject to official confirmation'}
                      </span>
                    </>
                  )}
                </dd>
              </div>
            </div>

            <div className="flex items-start gap-2.5 rounded-xl border border-slate-700/70 bg-space-950/70 px-3.5 py-3">
              <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-emerald-300" />
              <div className="min-w-0 flex-1">
                <dt className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                  Launch Site
                </dt>
                <dd className="mt-0.5 break-words text-sm font-medium leading-snug text-white">
                  {mission.launchSite}
                  {mission.launchPad ? ` • ${mission.launchPad}` : ''}
                </dd>
              </div>
            </div>
          </dl>
        </div>

        {/* Countdown & Actions */}
        <div className="flex min-w-0 flex-col gap-3.5 sm:gap-4 lg:col-span-5">
          <CountdownTimer
            targetIso={
              mission.dateConfidence === 'confirmed' ? mission.launchDateIso : null
            }
            fallbackLabel={
              mission.dateConfidence === 'tbd'
                ? 'Launch date not announced yet'
                : mission.launchWindowLabel
            }
          />

          <div className="flex flex-col gap-2.5 sm:flex-row">
            <Link
              to={`/launches/${mission.slug}`}
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-orbit-blue to-orbit-cyan px-4 py-3 text-sm font-semibold text-white shadow-glow-cyan transition hover:brightness-110 sm:flex-1 sm:py-2.5"
            >
              Mission Details
              <ArrowRight className="h-4 w-4" />
            </Link>

            {mission.registrationStatus === 'open' && (
              <a
                href={mission.registrationPortalUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-emerald-400/40 bg-emerald-500/15 px-4 py-3 text-sm font-semibold text-emerald-100 transition hover:bg-emerald-500/25 sm:flex-1 sm:py-2.5"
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
