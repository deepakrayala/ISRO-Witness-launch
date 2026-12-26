import { FlaskConical } from 'lucide-react';
import { appConfig } from '../../services/config';

export function MockDataBanner() {
  if (appConfig.dataMode !== 'mock') return null;

  return (
    <div className="mb-5 flex flex-wrap items-center gap-2 rounded-xl border border-amber-400/25 bg-amber-500/10 px-3.5 py-2.5 text-xs text-amber-100/95">
      <FlaskConical className="h-4 w-4 shrink-0 text-amber-300" />
      <span>
        <strong className="font-semibold text-amber-200">Sample Frontend Data:</strong>{' '}
        Missions, dates, and registration states shown below are labelled mock records for UI
        development and do not represent live ISRO schedules.
      </span>
    </div>
  );
}
