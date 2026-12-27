import { NavLink } from 'react-router-dom';
import {
  BellRing,
  Info,
  LayoutDashboard,
  Rocket,
  Settings,
} from 'lucide-react';
import { cn } from '../../utils/cn';
import { appConfig } from '../../services/config';

export const NAV_ITEMS = [
  { to: '/', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/launches', label: 'Launches', icon: Rocket, end: false },
  { to: '/alerts', label: 'Alerts', icon: BellRing, end: false },
  { to: '/settings', label: 'Settings', icon: Settings, end: false },
  { to: '/about', label: 'About', icon: Info, end: false },
];

export function Sidebar() {
  return (
    <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 flex-col border-r border-slate-800/80 bg-space-900/75 backdrop-blur-xl md:flex">
      {/* Brand */}
      <div className="flex h-16 items-center gap-3 border-b border-slate-800/70 px-5">
        <div className="relative flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-orbit-blue to-orbit-cyan shadow-glow-cyan">
          <Rocket className="h-5 w-5 -rotate-45 text-white" />
        </div>
        <div className="min-w-0">
          <p className="truncate text-sm font-semibold tracking-wide text-white">
            {appConfig.appName}
          </p>
          <p className="truncate text-[10px] font-medium uppercase tracking-[0.16em] text-orbit-electric/90">
            SDSC SHAR Tracker
          </p>
        </div>
      </div>

      {/* Navigation */}
      <nav className="flex-1 space-y-1 px-3 py-5" aria-label="Primary navigation">
        {NAV_ITEMS.map(({ to, label, icon: Icon, end }) => (
          <NavLink
            key={to}
            to={to}
            end={end}
            className={({ isActive }) =>
              cn(
                'group flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition-all',
                isActive
                  ? 'border border-orbit-cyan/30 bg-gradient-to-r from-orbit-blue/25 to-orbit-cyan/15 text-white shadow-glow-blue'
                  : 'border border-transparent text-slate-300 hover:bg-white/5 hover:text-white'
              )
            }
          >
            {({ isActive }) => (
              <>
                <Icon
                  className={cn(
                    'h-[18px] w-[18px] shrink-0 transition-colors',
                    isActive
                      ? 'text-orbit-glow'
                      : 'text-slate-400 group-hover:text-orbit-electric'
                  )}
                />
                <span>{label}</span>
              </>
            )}
          </NavLink>
        ))}
      </nav>

      {/* Footer status panel */}
      <div className="border-t border-slate-800/70 p-4">
        <div className="rounded-xl border border-slate-700/60 bg-space-850/70 p-3">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-medium text-slate-400">Data Source</span>
            <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-amber-300">
              <span className="h-1.5 w-1.5 rounded-full bg-amber-300" />
              {appConfig.dataMode === 'supabase' ? 'Supabase' : 'Not Connected'}
            </span>
          </div>
          <p className="mt-1.5 text-[11px] leading-relaxed text-slate-400">
            Independent tracker for Sriharikota launches. Not affiliated with ISRO.
          </p>
        </div>
      </div>
    </aside>
  );
}
