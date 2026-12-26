import { NavLink } from 'react-router-dom';
import { NAV_ITEMS } from './Sidebar';
import { cn } from '../../utils/cn';

export function MobileNav() {
  return (
    <nav
      className="pb-safe fixed inset-x-0 bottom-0 z-40 border-t border-slate-800/80 bg-space-900/90 px-2 pt-2 backdrop-blur-xl md:hidden"
      aria-label="Mobile navigation"
    >
      <ul className="grid grid-cols-5 gap-1">
        {NAV_ITEMS.map(({ to, label, icon: Icon, end }) => (
          <li key={to}>
            <NavLink
              to={to}
              end={end}
              className={({ isActive }) =>
                cn(
                  'flex flex-col items-center justify-center gap-1 rounded-xl px-1 py-1.5 text-[10px] font-medium transition-colors',
                  isActive
                    ? 'bg-orbit-cyan/15 text-orbit-glow'
                    : 'text-slate-400 hover:text-slate-200'
                )
              }
            >
              <Icon className="h-[18px] w-[18px]" />
              <span className="truncate">{label}</span>
            </NavLink>
          </li>
        ))}
      </ul>
    </nav>
  );
}
