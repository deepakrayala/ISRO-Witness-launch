import { ArrowLeft, Compass } from 'lucide-react';
import { Link } from 'react-router-dom';

export function NotFoundPage() {
  return (
    <div className="glass-panel mx-auto mt-10 flex max-w-lg flex-col items-center rounded-3xl px-6 py-14 text-center">
      <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl border border-orbit-cyan/30 bg-orbit-cyan/10 text-orbit-electric">
        <Compass className="h-7 w-7" />
      </div>
      <p className="font-mono text-xs font-semibold uppercase tracking-[0.2em] text-orbit-electric">
        404 • Off Trajectory
      </p>
      <h1 className="mt-2 text-2xl font-bold text-white">Page Not Found</h1>
      <p className="mt-2 text-sm text-slate-300">
        The route you requested doesn&apos;t exist in LaunchAlert. Return to Mission Control
        to keep tracking Sriharikota launches.
      </p>
      <Link
        to="/"
        className="mt-6 inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-orbit-blue to-orbit-cyan px-5 py-2.5 text-sm font-semibold text-white shadow-glow-cyan transition hover:brightness-110"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to Dashboard
      </Link>
    </div>
  );
}
