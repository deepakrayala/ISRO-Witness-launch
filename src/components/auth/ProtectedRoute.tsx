import type { ReactNode } from 'react';
import { Lock } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import { isSupabaseActive } from '../../services/supabaseClient';
import { LoadingState } from '../common/LoadingState';

/**
 * Protects user-specific routes (e.g., Settings & Subscriptions) when Supabase
 * authentication is active. In Phase 1 mock mode, allows local preview directly.
 */
export function ProtectedRoute({ children }: { children: ReactNode }) {
  const { user, loading } = useAuth();

  if (!isSupabaseActive()) {
    return <>{children}</>;
  }

  if (loading) {
    return <LoadingState label="Verifying authentication session..." />;
  }

  if (!user) {
    return (
      <div className="glass-panel mx-auto mt-10 flex max-w-md flex-col items-center rounded-3xl px-6 py-12 text-center">
        <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-2xl border border-orbit-cyan/30 bg-orbit-cyan/10 text-orbit-electric">
          <Lock className="h-6 w-6" />
        </div>
        <h2 className="text-xl font-semibold text-white">Sign In Required</h2>
        <p className="mt-2 text-sm text-slate-300">
          Please sign in with your LaunchAlert account to manage notification preferences,
          alert rules, and device subscriptions.
        </p>
        <Link
          to="/auth"
          className="mt-6 inline-flex items-center justify-center rounded-xl bg-gradient-to-r from-orbit-blue to-orbit-cyan px-5 py-2.5 text-sm font-semibold text-white shadow-glow-cyan transition hover:brightness-110"
        >
          Go to Sign In
        </Link>
      </div>
    );
  }

  return <>{children}</>;
}
