import { DatabaseZap } from 'lucide-react';
import { appConfig } from '../../services/config';

export function MockDataBanner() {
  if (appConfig.dataMode === 'supabase') return null;

  return (
    <div className="mb-5 flex flex-wrap items-center gap-2 rounded-xl border border-rose-400/30 bg-rose-500/10 px-3.5 py-2.5 text-xs text-rose-100">
      <DatabaseZap className="h-4 w-4 shrink-0 text-rose-300" />
      <span>
        <strong className="font-semibold text-rose-200">Database Not Connected:</strong>{' '}
        Configure <code>VITE_SUPABASE_URL</code> and <code>VITE_SUPABASE_ANON_KEY</code> to
        display verified ISRO mission data.
      </span>
    </div>
  );
}
