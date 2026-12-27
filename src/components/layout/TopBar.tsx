import { Bell, Download, Radio, Rocket, UserCircle2 } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import { useNotifications } from '../../hooks/useNotifications';
import { usePwaInstall } from '../../hooks/usePwaInstall';
import { appConfig } from '../../services/config';

export function TopBar() {
  const { user } = useAuth();
  const { permission } = useNotifications();
  const { canInstall, promptInstall } = usePwaInstall();

  return (
    <header className="sticky top-0 z-20 flex h-16 items-center justify-between border-b border-slate-800/70 bg-space-950/70 px-4 backdrop-blur-xl sm:px-6 lg:px-8">
      {/* Mobile Brand */}
      <Link to="/" className="flex items-center gap-2.5 md:hidden">
        <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-orbit-blue to-orbit-cyan shadow-glow-cyan">
          <Rocket className="h-4 w-4 -rotate-45 text-white" />
        </div>
        <span className="text-sm font-semibold tracking-wide text-white">
          {appConfig.appName}
        </span>
      </Link>

      {/* Desktop Location Indicator */}
      <div className="hidden items-center gap-2.5 text-xs text-slate-300 md:flex">
        <span className="inline-flex h-2 w-2 rounded-full bg-orbit-glow animate-pulse-slow" />
        <Radio className="h-3.5 w-3.5 text-orbit-electric" />
        <span>Satish Dhawan Space Centre (SDSC SHAR), Sriharikota</span>
        <span className="rounded-md border border-slate-700/80 bg-space-850/80 px-2 py-0.5 font-mono text-[10px] text-slate-400">
          13.7200° N, 80.2300° E
        </span>
      </div>

      {/* Right actions */}
      <div className="flex items-center gap-2">
        {canInstall && (
          <button
            type="button"
            onClick={() => void promptInstall()}
            className="inline-flex items-center gap-1.5 rounded-xl border border-orbit-cyan/40 bg-orbit-cyan/15 px-3 py-1.5 text-xs font-medium text-cyan-100 transition hover:bg-orbit-cyan/25"
          >
            <Download className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Install App</span>
          </button>
        )}

        <Link
          to="/settings"
          className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700/80 bg-space-850/80 px-3 py-1.5 text-xs font-medium text-slate-200 transition hover:border-orbit-electric/40 hover:text-white"
          title="Notification settings"
        >
          <Bell className="h-3.5 w-3.5 text-orbit-electric" />
          <span className="hidden sm:inline">
            {permission === 'granted'
              ? 'Alerts On'
              : permission === 'denied'
                ? 'Blocked'
                : 'Notifications'}
          </span>
        </Link>

        <Link
          to="/auth"
          className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700/80 bg-space-850/80 px-3 py-1.5 text-xs font-medium text-slate-200 transition hover:border-orbit-cyan/40 hover:text-white"
          title={user ? `Signed in as ${user.email}` : 'Sign in'}
        >
          <UserCircle2 className="h-3.5 w-3.5 text-orbit-cyan" />
          <span className="hidden sm:inline">{user ? 'Account' : 'Sign In'}</span>
        </Link>
      </div>
    </header>
  );
}
