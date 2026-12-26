import { useEffect, useState } from 'react';

export interface CountdownParts {
  isValid: boolean;
  isPast: boolean;
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
}

function computeCountdown(targetIso: string | null): CountdownParts {
  if (!targetIso) {
    return { isValid: false, isPast: false, days: 0, hours: 0, minutes: 0, seconds: 0 };
  }

  const targetMs = new Date(targetIso).getTime();
  if (Number.isNaN(targetMs)) {
    return { isValid: false, isPast: false, days: 0, hours: 0, minutes: 0, seconds: 0 };
  }

  const diffMs = targetMs - Date.now();
  if (diffMs <= 0) {
    return { isValid: true, isPast: true, days: 0, hours: 0, minutes: 0, seconds: 0 };
  }

  const totalSeconds = Math.floor(diffMs / 1000);
  const days = Math.floor(totalSeconds / 86400);
  const hours = Math.floor((totalSeconds % 86400) / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;

  return { isValid: true, isPast: false, days, hours, minutes, seconds };
}

export function useCountdown(targetIso: string | null): CountdownParts {
  const [parts, setParts] = useState<CountdownParts>(() => computeCountdown(targetIso));

  useEffect(() => {
    setParts(computeCountdown(targetIso));
    if (!targetIso) return;

    const id = window.setInterval(() => {
      setParts(computeCountdown(targetIso));
    }, 1000);

    return () => window.clearInterval(id);
  }, [targetIso]);

  return parts;
}
