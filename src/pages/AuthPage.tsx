import { useEffect, useState, type FormEvent } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Eye,
  EyeOff,
  LogOut,
  RefreshCw,
  Rocket,
  ShieldCheck,
} from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { OtpInput } from '../components/auth/OtpInput';
import { GlassCard } from '../components/common/GlassCard';
import { PageHeader } from '../components/common/PageHeader';
import { useAuth } from '../contexts/AuthContext';

type AuthMode = 'login' | 'signup' | 'reset';
type ResetStep = 'email' | 'otp' | 'new_password';

const RESEND_COOLDOWN_SECONDS = 60;

export function AuthPage() {
  const {
    user,
    isConfigured,
    signIn,
    signUp,
    signOut,
    resetPassword,
    verifyResetOtp,
    updatePassword,
  } = useAuth();
  const navigate = useNavigate();

  const [mode, setMode] = useState<AuthMode>('login');
  const [resetStep, setResetStep] = useState<ResetStep>('email');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [otp, setOtp] = useState('');
  const [cooldown, setCooldown] = useState(0);
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<{ tone: 'error' | 'success'; text: string } | null>(
    null
  );

  useEffect(() => {
    if (cooldown <= 0) return;
    const timer = window.setInterval(() => {
      setCooldown((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [cooldown]);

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
        return;
      }

      if (mode === 'signup') {
        if (!fullName.trim()) {
          setFeedback({ tone: 'error', text: 'Please enter your full name.' });
          return;
        }
        if (password.length < 8) {
          setFeedback({ tone: 'error', text: 'Password must be at least 8 characters long.' });
          return;
        }
        if (password !== confirmPassword) {
          setFeedback({ tone: 'error', text: 'Passwords do not match.' });
          return;
        }
        const res = await signUp(email.trim(), password, fullName.trim());
        if (res.ok) {
          navigate(`/auth/verify?email=${encodeURIComponent(email.trim())}`);
        } else {
          const msg = res.message ?? 'Unable to sign up.';
          const friendly = msg.toLowerCase().includes('already registered')
            ? 'An account with this email already exists. Please sign in instead.'
            : msg;
          setFeedback({ tone: 'error', text: friendly });
        }
        return;
      }

      // Password Reset (OTP-only 3-step flow)
      if (resetStep === 'email') {
        const res = await resetPassword(email.trim());
        if (res.ok) {
          setResetStep('otp');
          setOtp('');
          setCooldown(RESEND_COOLDOWN_SECONDS);
          setFeedback({
            tone: 'success',
            text: 'A 6-digit password reset code has been sent to your email.',
          });
        } else {
          setFeedback({ tone: 'error', text: res.message ?? 'Unable to send reset code.' });
        }
      } else if (resetStep === 'otp') {
        if (otp.length !== 6) {
          setFeedback({ tone: 'error', text: 'Please enter all 6 digits of your reset code.' });
          return;
        }
        const res = await verifyResetOtp(email.trim(), otp);
        if (res.ok) {
          setResetStep('new_password');
          setPassword('');
          setConfirmPassword('');
          setFeedback({
            tone: 'success',
            text: 'Code verified! Please set your new password.',
          });
        } else {
          setFeedback({
            tone: 'error',
            text: res.message ?? 'Invalid or expired reset code.',
          });
        }
      } else {
        if (password.length < 6) {
          setFeedback({ tone: 'error', text: 'Password must be at least 6 characters.' });
          return;
        }
        if (password !== confirmPassword) {
          setFeedback({ tone: 'error', text: 'Passwords do not match.' });
          return;
        }
        const res = await updatePassword(password);
        if (res.ok) {
          setFeedback({ tone: 'success', text: 'Password updated! Redirecting...' });
          window.setTimeout(() => navigate('/', { replace: true }), 1200);
        } else {
          setFeedback({ tone: 'error', text: res.message ?? 'Unable to update password.' });
        }
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleResendResetOtp = async () => {
    if (cooldown > 0 || !email.trim()) return;
    setFeedback(null);
    setSubmitting(true);
    try {
      const res = await resetPassword(email.trim());
      if (res.ok) {
        setOtp('');
        setCooldown(RESEND_COOLDOWN_SECONDS);
        setFeedback({ tone: 'success', text: 'A new 6-digit reset code has been sent.' });
      } else {
        setFeedback({ tone: 'error', text: res.message ?? 'Unable to resend reset code.' });
      }
    } finally {
      setSubmitting(false);
    }
  };

  if (user && !(mode === 'reset' && resetStep === 'new_password')) {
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
                  : resetStep === 'email'
                    ? 'Reset Password'
                    : resetStep === 'otp'
                      ? 'Enter Reset Code'
                      : 'Set New Password'}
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
                setResetStep('email');
                setOtp('');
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
          {mode === 'signup' && (
            <div>
              <label htmlFor="auth-name" className="mb-1 block text-xs font-medium text-slate-300">
                Full Name
              </label>
              <input
                id="auth-name"
                type="text"
                required
                autoComplete="name"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="Enter your full name"
                className="w-full rounded-xl border border-slate-700 bg-space-950/80 px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:border-orbit-cyan/60 focus:outline-none focus:ring-2 focus:ring-orbit-cyan/20"
              />
            </div>
          )}

          {!(mode === 'reset' && resetStep === 'new_password') && (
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
                disabled={mode === 'reset' && resetStep === 'otp'}
                className="w-full rounded-xl border border-slate-700 bg-space-950/80 px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:border-orbit-cyan/60 focus:outline-none focus:ring-2 focus:ring-orbit-cyan/20 disabled:opacity-60"
              />
            </div>
          )}

          {mode === 'reset' && resetStep === 'otp' && (
            <div className="space-y-3 pt-1">
              <OtpInput value={otp} onChange={setOtp} disabled={submitting} />
              <div className="text-center">
                <button
                  type="button"
                  disabled={cooldown > 0 || submitting}
                  onClick={() => void handleResendResetOtp()}
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-orbit-electric hover:text-orbit-glow disabled:text-slate-500"
                >
                  <RefreshCw className="h-3.5 w-3.5" />
                  {cooldown > 0 ? `Resend OTP in ${cooldown}s` : 'Resend OTP'}
                </button>
              </div>
            </div>
          )}

          {(mode === 'login' ||
            mode === 'signup' ||
            (mode === 'reset' && resetStep === 'new_password')) && (
            <div>
              <label
                htmlFor="auth-password"
                className="mb-1 block text-xs font-medium text-slate-300"
              >
                {mode === 'reset' ? 'New Password' : 'Password'}
              </label>
              <div className="relative">
                <input
                  id="auth-password"
                  type={showPassword ? 'text' : 'password'}
                  required
                  minLength={mode === 'login' ? 6 : 8}
                  autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder={mode === 'login' ? 'Enter your password' : 'Minimum 8 characters'}
                  className="w-full rounded-xl border border-slate-700 bg-space-950/80 py-2.5 pl-3.5 pr-10 text-sm text-white placeholder:text-slate-500 focus:border-orbit-cyan/60 focus:outline-none focus:ring-2 focus:ring-orbit-cyan/20"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-lg p-1 text-slate-400 transition hover:text-white"
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>
          )}

          {(mode === 'signup' || (mode === 'reset' && resetStep === 'new_password')) && (
            <div>
              <label
                htmlFor="auth-confirm-password"
                className="mb-1 block text-xs font-medium text-slate-300"
              >
                Confirm New Password
              </label>
              <input
                id="auth-confirm-password"
                type="password"
                required
                minLength={6}
                autoComplete="new-password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Re-enter your new password"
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
            disabled={
              submitting ||
              !isConfigured ||
              (mode === 'reset' && resetStep === 'otp' && otp.length !== 6)
            }
            className="w-full rounded-xl bg-gradient-to-r from-orbit-blue to-orbit-cyan px-4 py-2.5 text-sm font-semibold text-white shadow-glow-cyan transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {submitting
              ? 'Please wait...'
              : mode === 'login'
                ? 'Sign In'
                : mode === 'signup'
                  ? 'Create Account'
                  : resetStep === 'email'
                    ? 'Send 6-Digit Reset Code'
                    : resetStep === 'otp'
                      ? 'Verify Code'
                      : 'Update Password'}
          </button>
        </form>
      </GlassCard>
    </div>
  );
}
