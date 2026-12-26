import { useCountdown } from '../../hooks/useCountdown';

interface CountdownTimerProps {
  targetIso: string | null;
  fallbackLabel?: string;
}

function pad(n: number): string {
  return String(n).padStart(2, '0');
}

export function CountdownTimer({ targetIso, fallbackLabel }: CountdownTimerProps) {
  const { isValid, isPast, days, hours, minutes, seconds } = useCountdown(targetIso);

  if (!isValid) {
    return (
      <div className="rounded-xl border border-slate-700/70 bg-space-900/70 px-4 py-3 text-center">
        <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-slate-400">
          Countdown Unavailable
        </p>
        <p className="mt-1 text-sm font-medium text-slate-200">
          {fallbackLabel ?? 'Awaiting confirmed launch date'}
        </p>
      </div>
    );
  }

  if (isPast) {
    return (
      <div className="rounded-xl border border-emerald-400/30 bg-emerald-500/10 px-4 py-3 text-center">
        <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-emerald-300">
          Target Time Passed
        </p>
        <p className="mt-1 text-sm font-medium text-emerald-100">
          Check official ISRO channels for live mission status
        </p>
      </div>
    );
  }

  const units = [
    { label: 'Days', value: pad(days) },
    { label: 'Hours', value: pad(hours) },
    { label: 'Mins', value: pad(minutes) },
    { label: 'Secs', value: pad(seconds) },
  ];

  return (
    <div aria-label="Launch countdown timer">
      <div className="mb-2 flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.2em] text-orbit-electric">
        <span className="h-1.5 w-1.5 rounded-full bg-orbit-glow animate-pulse" />
        T-Minus Countdown
      </div>
      <div className="grid grid-cols-4 gap-2 sm:gap-3">
        {units.map((unit) => (
          <div
            key={unit.label}
            className="flex flex-col items-center justify-center rounded-xl border border-orbit-cyan/25 bg-space-950/75 px-2 py-2.5 sm:px-3 sm:py-3"
          >
            <span className="font-mono text-xl font-bold tracking-wider text-white sm:text-3xl">
              {unit.value}
            </span>
            <span className="mt-0.5 text-[10px] font-medium uppercase tracking-[0.16em] text-slate-400">
              {unit.label}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}
