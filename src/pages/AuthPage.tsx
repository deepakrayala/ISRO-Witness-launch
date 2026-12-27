import { useState, type FormEvent } from 'react';
import { AlertCircle, CheckCircle2, LogOut, Rocket, ShieldCheck } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { GlassCard } from '../components/common/GlassCard';
import { PageHeader } from '../components/common/PageHeader';
import { useAuth } from '../contexts/AuthContext';

type AuthMode = 'login' | 'signup' | 'reset';

export function AuthPage() {
  const { user, isConfigured, signIn, signUp, signOut, resetPassword } = useAuth();
  const navigate = useNavigate();

  const [mode, setMode] = useState<AuthMode>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<{ tone: 'error' | 'success'; text: string } | null>(
    null
  );

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    setSubmitting(true);

    try {
      if (mode === 'login') {
        const res = await signIn(email.trim(), password);
        if (res.ok) {
          navigate('/settings');
        } else {
          setFeedback({ tone: 'error', text: res.message ?? 'Unable to sign in.' });
        }
      } else if (mode === 'signup') {
        const res = await signUp(email.trim(), password);
        if (res.ok) {
          setFeedback({
            tone: 'success',
            text: res.message ?? 'Account created successfully.',
          });
        } else {
          setFeedback({ tone: 'error', text: res.message ?? 'Unable to sign up.' });
        }
      } else {
        const res = await resetPassword(email.trim());
        if (res.ok) {
          setFeedback({
            tone: 'success',
            text: res.message ?? 'Password reset email sent.',
          });
        } else {
          setFeedback({ tone: 'error', text: res.message ?? 'Unable to send reset email.' });
        }
      }
    } finally {
      setSubmitting(false);
    }
  };

  if (user) {
    return (
      <div className="animate-fade-in space-y-6">
        <PageHeader eyebrow="Account" title="Signed In" />
        <GlassCard className="mx-auto max-w-md p-6 text-center">
          <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-2xl border border-emerald-400/30 bg-emerald-500/10 text-emerald-300">
            <ShieldCheck className="h-6 w-6" />
          </div>
          <p className="text-sm font-medium text-white">{user.email}</p>
          <p className="mt-1 text-xs text-slate-400">Authenticated via Supabase Auth</p>

          <div className="mt-6 flex flex-col gap-2.5">
            <Link
              to="/settings"
              className="rounded-xl bg-gradient-to-r from-orbit-blue to-orbit-cyan px-4 py-2.5 text-sm font-semibold text-white shadow-glow-cyan transition hover:brightness-110"
            >
              Open Settings
            </Link>
            <button
              type="button"
              onClick={() => void signOut()}
              className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-700 px-4 py-2.5 text-sm font-medium text-slate-200 transition hover:bg-white/5"
            >
              <LogOut className="h-4 w-4" />
              Sign Out
            </button>
          </div>
        </GlassCard>
      </div>
    );
  }

  return (
    <div className="animate-fade-in space-y-6">
      <PageHeader
        eyebrow="Supabase Authentication"
        title="ISRO Launch Account"
        subtitle="Sign in to sync your alert preferences, registration statuses, and device push subscriptions securely."
      />

      <GlassCard className="mx-auto max-w-md p-6 sm:p-7">
        <div className="mb-5 flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-orbit-blue to-orbit-cyan shadow-glow-cyan">
            <Rocket className="h-5 w-5 -rotate-45 text-white" />
          </div>
          <div>
            <h2 className="text-base font-semibold text-white">
              {mode === 'login'
                ? 'Sign in to ISRO Launch'
                : mode === 'signup'
                  ? 'Create an Account'
                  : 'Reset Password'}
            </h2>
            <p className="text-xs text-slate-400">
              {isConfigured ? 'Connected to Supabase Auth' : 'Supabase credentials pending setup'}
            </p>
          </div>
        </div>

        {!isConfigured && (
          <div className="mb-4 flex items-start gap-2 rounded-xl border border-amber-400/30 bg-amber-500/10 p-3 text-xs text-amber-100">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-amber-300" />
            <span>
              Add <code>VITE_SUPABASE_URL</code> and <code>VITE_SUPABASE_ANON_KEY</code>{' '}
              to enable live authentication.
            </span>
          </div>
        )}

        <div className="mb-5 grid grid-cols-3 gap-1 rounded-xl border border-slate-800 bg-space-950/70 p-1 text-xs">
          {(['login', 'signup', 'reset'] as const).map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => {
                setMode(tab);
                setFeedback(null);
              }}
              className={`rounded-lg py-1.5 font-medium transition ${
                mode === tab
                  ? 'bg-orbit-blue/30 text-white'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              {tab === 'login' ? 'Sign In' : tab === 'signup' ? 'Sign Up' : 'Reset'}
            </button>
          ))}
        </div>

        <form onSubmit={(e) => void handleSubmit(e)} className="space-y-4">
          <div>
            <label htmlFor="auth-email" className="mb-1 block text-xs font-medium text-slate-300">
              Email Address
            </label>
            <input
              id="auth-email"
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className="w-full rounded-xl border border-slate-700 bg-space-950/80 px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:border-orbit-cyan/60 focus:outline-none focus:ring-2 focus:ring-orbit-cyan/20"
            />
          </div>

          {mode !== 'reset' && (
            <div>
              <label
                htmlFor="auth-password"
                className="mb-1 block text-xs font-medium text-slate-300"
              >
                Password
              </label>
              <input
                id="auth-password"
                type="password"
                required
                minLength={6}
                autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Minimum 6 characters"
                className="w-full rounded-xl border border-slate-700 bg-space-950/80 px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:border-orbit-cyan/60 focus:outline-none focus:ring-2 focus:ring-orbit-cyan/20"
              />
            </div>
          )}

          {feedback && (
            <div
              className={`flex items-start gap-2 rounded-xl border p-3 text-xs ${
                feedback.tone === 'success'
                  ? 'border-emerald-400/30 bg-emerald-500/10 text-emerald-100'
                  : 'border-rose-400/30 bg-rose-500/10 text-rose-100'
              }`}
            >
              {feedback.tone === 'success' ? (
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
              ) : (
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-400" />
              )}
              <span>{feedback.text}</span>
            </div>
          )}

          <button
            type="submit"
            disabled={submitting || !isConfigured}
            className="w-full rounded-xl bg-gradient-to-r from-orbit-blue to-orbit-cyan px-4 py-2.5 text-sm font-semibold text-white shadow-glow-cyan transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {submitting
              ? 'Please wait...'
              : mode === 'login'
                ? 'Sign In'
                : mode === 'signup'
                  ? 'Create Account'
                  : 'Send Reset Link'}
          </button>
        </form>
      </GlassCard>
    </div>
  );
}
