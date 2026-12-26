import { ExternalLink, ShieldCheck } from 'lucide-react';
import type { LaunchSource } from '../../types';
import { formatDateTimeIST } from '../../utils/formatters';

export function SourceList({ sources }: { sources: LaunchSource[] }) {
  if (sources.length === 0) {
    return (
      <p className="text-sm text-slate-400">
        No verification sources have been attached to this record yet.
      </p>
    );
  }

  return (
    <ul className="space-y-2.5">
      {sources.map((src) => (
        <li
          key={src.id}
          className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-700/60 bg-space-950/60 px-4 py-3"
        >
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <ShieldCheck className="h-4 w-4 shrink-0 text-orbit-electric" />
              <span className="truncate text-sm font-medium text-white">{src.label}</span>
              {src.isPrimary && (
                <span className="rounded bg-orbit-cyan/15 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-cyan-200">
                  Primary
                </span>
              )}
            </div>
            <p className="mt-0.5 pl-6 text-xs text-slate-400">
              Last checked: {formatDateTimeIST(src.checkedAt)}
            </p>
          </div>
          <a
            href={src.url}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 px-3 py-1.5 text-xs font-medium text-orbit-electric transition hover:border-orbit-cyan/40 hover:bg-orbit-cyan/10"
          >
            Open Source
            <ExternalLink className="h-3.5 w-3.5" />
          </a>
        </li>
      ))}
    </ul>
  );
}
