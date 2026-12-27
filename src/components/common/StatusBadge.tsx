import type {
  AlertUserStatus,
  DateConfidence,
  MissionStatus,
  NotificationPermissionState,
  RegistrationStatus,
  VerificationStatus,
} from '../../types';
import { cn } from '../../utils/cn';
import {
  getDateConfidenceLabel,
  getMissionStatusLabel,
  getRegistrationStatusLabel,
  getVerificationLabel,
} from '../../utils/formatters';

interface BadgeProps {
  label: string;
  tone: 'cyan' | 'emerald' | 'amber' | 'rose' | 'slate' | 'blue';
  dot?: boolean;
  className?: string;
}

const toneClasses: Record<BadgeProps['tone'], string> = {
  cyan: 'border-orbit-cyan/40 bg-orbit-cyan/10 text-cyan-200',
  blue: 'border-sky-400/40 bg-sky-500/10 text-sky-200',
  emerald: 'border-emerald-400/40 bg-emerald-500/10 text-emerald-200',
  amber: 'border-amber-400/40 bg-amber-500/10 text-amber-200',
  rose: 'border-rose-400/40 bg-rose-500/10 text-rose-200',
  slate: 'border-slate-500/40 bg-slate-500/10 text-slate-300',
};

const dotClasses: Record<BadgeProps['tone'], string> = {
  cyan: 'bg-cyan-300',
  blue: 'bg-sky-300',
  emerald: 'bg-emerald-400',
  amber: 'bg-amber-400',
  rose: 'bg-rose-400',
  slate: 'bg-slate-400',
};

export function StatusBadge({ label, tone, dot = false, className }: BadgeProps) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-medium tracking-wide whitespace-nowrap',
        toneClasses[tone],
        className
      )}
    >
      {dot && (
        <span
          className={cn('h-1.5 w-1.5 rounded-full', dotClasses[tone])}
          aria-hidden="true"
        />
      )}
      {label}
    </span>
  );
}

export function MissionStatusBadge({ status }: { status: MissionStatus }) {
  const map: Record<MissionStatus, BadgeProps['tone']> = {
    upcoming: 'cyan',
    in_progress: 'blue',
    completed: 'emerald',
    postponed: 'amber',
    delayed: 'amber',
    cancelled: 'rose',
    unknown: 'slate',
  };
  return <StatusBadge label={getMissionStatusLabel(status)} tone={map[status] ?? 'slate'} dot />;
}

export function RegistrationStatusBadge({ status }: { status: RegistrationStatus }) {
  const map: Record<RegistrationStatus, BadgeProps['tone']> = {
    open: 'emerald',
    closed: 'slate',
    not_yet_open: 'blue',
    unknown: 'amber',
  };
  return (
    <StatusBadge label={getRegistrationStatusLabel(status)} tone={map[status]} dot />
  );
}

export function ConfidenceBadge({ confidence }: { confidence: DateConfidence }) {
  const map: Record<DateConfidence, BadgeProps['tone']> = {
    confirmed: 'emerald',
    tentative: 'cyan',
    window: 'blue',
    tbd: 'slate',
  };
  return <StatusBadge label={getDateConfidenceLabel(confidence)} tone={map[confidence]} />;
}

export function VerificationBadge({ status }: { status: VerificationStatus }) {
  const map: Record<VerificationStatus, BadgeProps['tone']> = {
    verified_official: 'emerald',
    corroborated: 'blue',
    pending_verification: 'amber',
  };
  return <StatusBadge label={getVerificationLabel(status)} tone={map[status]} dot />;
}

export function PermissionBadge({ state }: { state: NotificationPermissionState }) {
  const config: Record<NotificationPermissionState, { label: string; tone: BadgeProps['tone'] }> = {
    granted: { label: 'Enabled', tone: 'emerald' },
    denied: { label: 'Blocked', tone: 'rose' },
    default: { label: 'Not Set', tone: 'amber' },
    unsupported: { label: 'Unsupported', tone: 'slate' },
  };
  const { label, tone } = config[state];
  return <StatusBadge label={label} tone={tone} dot />;
}

export function AlertStatusBadge({ status }: { status: AlertUserStatus }) {
  const config: Record<AlertUserStatus, { label: string; tone: BadgeProps['tone'] }> = {
    active: { label: 'Action Needed', tone: 'amber' },
    acknowledged: { label: 'Acknowledged', tone: 'blue' },
    registered: { label: 'Registered', tone: 'emerald' },
  };
  const { label, tone } = config[status];
  return <StatusBadge label={label} tone={tone} dot />;
}
