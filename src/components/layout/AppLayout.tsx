import { Outlet } from 'react-router-dom';
import { StarfieldBg } from './StarfieldBg';
import { Sidebar } from './Sidebar';
import { TopBar } from './TopBar';
import { MobileNav } from './MobileNav';

export function AppLayout() {
  return (
    <div className="relative min-h-screen bg-space-950 text-white">
      <StarfieldBg />
      <Sidebar />

      <div className="relative z-10 flex min-h-screen flex-col md:pl-64">
        <TopBar />

        <main className="mx-auto w-full max-w-7xl flex-1 px-4 pb-24 pt-6 sm:px-6 md:pb-12 lg:px-8">
          <Outlet />
        </main>
      </div>

      <MobileNav />
    </div>
  );
}
