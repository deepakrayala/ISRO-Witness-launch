import { useEffect, useState, type FormEvent } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Mail,
  RefreshCw,
  ShieldAlert,
} from 'lucide-react';
import { Link, useSearchParams } from 'react-router-dom';
import { GlassCard } from '../components/common/GlassCard';
import { PageHeader } from '../components/common/PageHeader';
import { useAuth } from '../contexts/AuthContext';
import { getSupabaseClient } from '../services/supabaseClient';

type VerificationState =
  | 'verifying'
  | 'success'
  | 'already_verified'
  | 'expired'
  | 'invalid'
  | 'failed';

export function VerifyEmailPage() {
  const [searchParams] = useSearchParams();
  const { resendVerificationEmail } = useAuth();

  const [state, setState] = useState<VerificationState>('verifying');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [resendEmail, setResendEmail] = useState('');
  const [resending, setResending] = useState(false);
  const [resendFeedback, setResendFeedback] = useState<{
    tone: 'success' | 'error';
    text: string;
  } | null>(null);

  useEffect(() => {
    let active = true;

    const verify = async () => {
      const supabase = getSupabaseClient();
      if (!supabase) {
        if (active) {
          setState('failed');
          setErrorMessage('Supabase authentication is not configured for this environment.');
        }
        return;
      }

      // Inspect both query parameters and URL hash fragment (Supabase may return errors in either)
      const hashParams = new URLSearchParams(window.location.hash.replace(/^#/, ''));
      const urlError = searchParams.get('error') ?? hashParams.get('error');
      const errorCode = searchParams.get('error_code') ?? hashParams.get('error_code');
      const errorDescription =
        searchParams.get('error_description') ?? hashParams.get('error_description');

      if (urlError || errorCode) {
        const desc = (errorDescription ?? '').replace(/\+/g, ' ').toLowerCase();
        if (!active) return;

        if (errorCode === 'otp_expired' || desc.includes('expired')) {
          setState('expired');
          setErrorMessage('Your verification link has expired. Request a fresh link below.');
        } else if (desc.includes('already') && desc.includes('verified')) {
          setState('already_verified');
          setErrorMessage('This email address has already been verified.');
        } else if (desc.includes('invalid') || errorCode === 'invalid_grant') {
          setState('invalid');
          setErrorMessage('This verification link is invalid or has already been used.');
        } else {
          setState('failed');
          setErrorMessage(
            errorDescription?.replace(/\+/g, ' ') ||
              'We could not verify your email address. Please try again.'
          );
        }
        return;
      }

      // 1. Handle PKCE code exchange flow
      const code = searchParams.get('code');
      if (code) {
        const { error } = await supabase.auth.exchangeCodeForSession(code);
        if (!active) return;
        if (error) {
          const msg = error.message.toLowerCase();
          if (msg.includes('expired')) {
            setState('expired');
          } else if (msg.includes('already')) {
            setState('already_verified');
          } else {
            setState('invalid');
          }
          setErrorMessage(error.message);
          return;
        }
        setState('success');
        return;
      }

      // 2. Handle token_hash OTP verification flow
      const tokenHash = searchParams.get('token_hash');
      const type = searchParams.get('type');
      if (tokenHash && type) {
        const { error } = await supabase.auth.verifyOtp({
          token_hash: tokenHash,
          type: type === 'email' ? 'email' : 'signup',
        });
        if (!active) return;
        if (error) {
          const msg = error.message.toLowerCase();
          if (msg.includes('expired')) {
            setState('expired');
          } else if (msg.includes('already')) {
            setState('already_verified');
          } else {
            setState('invalid');
          }
          setErrorMessage(error.message);
          return;
        }
        setState('success');
        return;
      }

      // 3. Fallback: implicit hash flow / active verified session
      const { data: sessionData, error: sessionErr } = await supabase.auth.getSession();
      if (!active) return;

      if (sessionErr) {
        setState('failed');
        setErrorMessage(sessionErr.message);
        return;
      }

      if (sessionData.session?.user?.email_confirmed_at) {
        setState('success');
        return;
      }

      setState('invalid');
      setErrorMessage(
        'No verification token was found in this link. Please open the link directly from your email or request a new one.'
      );
    };

    void verify();

    return () => {
      active = false;
    };
  }, [searchParams]);

  const handleResend = async (e: FormEvent) => {
    e.preventDefault();
    setResendFeedback(null);
    setResending(true);

    try {
      const res = await resendVerificationEmail(resendEmail.trim());
      if (res.ok) {
        setResendFeedback({
          tone: 'success',
          text: res.message ?? 'A new verification email has been sent. Please check your inbox.',
        });
      } else {
        setResendFeedback({
          tone: 'error',
          text: res.message ?? 'Unable to resend verification email.',
        });
      }
    } finally {
      setResending(false);
    }
  };

  const canResend = state === 'expired' || state === 'invalid' || state === 'failed';

  return (
    <div className="animate-fade-in space-y-6">
      <PageHeader
        eyebrow="ISRO Launch Authentication"
        title="Email Verification"
        subtitle="Confirming your account for Sriharikota launch alerts and mission updates."
      />

      <GlassCard className="mx-auto max-w-lg p-7 text-center sm:p-9">
        {state === 'verifying' && (
          <div className="py-6">
            <div className="relative mx-auto mb-5 h-16 w-16">
              <div className="absolute inset-0 rounded-full border-2 border-orbit-cyan/20" />
              <div className="absolute inset-0 animate-spin rounded-full border-2 border-transparent border-t-orbit-glow" />
              <div className="absolute inset-4 rounded-full bg-orbit-cyan/15" />
            </div>
            <h2 className="text-xl font-semibold text-white">Verifying Your Email...</h2>
            <p className="mt-2 text-sm text-slate-300">
              Please wait a moment while we confirm your ISRO Launch account.
            </p>
          </div>
        )}

        {state === 'success' && (
          <div className="py-3">
            {/* Animated checkmark badge */}
            <div className="relative mx-auto mb-6 flex h-20 w-20 items-center justify-center rounded-full border border-emerald-400/40 bg-emerald-500/15 shadow-glow-cyan">
              <svg
                viewBox="0 0 52 52"
                className="h-11 w-11 text-emerald-300"
                fill="none"
                aria-hidden="true"
              >
                <circle
                  cx="26"
                  cy="26"
                  r="23"
                  stroke="currentColor"
                  strokeWidth="2.5"
                  className="opacity-30"
                />
                <path
                  d="M14 27.5 L22.5 35.5 L38.5 18"
                  stroke="currentColor"
                  strokeWidth="3.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  style={{
                    strokeDasharray: 40,
                    strokeDashoffset: 0,
                    animation: 'fadeIn 0.45s ease-out both',
                  }}
                />
              </svg>
            </div>

            <h2 className="text-gradient-cyan text-2xl font-bold tracking-tight sm:text-3xl">
              Email Verified Successfully!
            </h2>
            <p className="mt-2.5 text-sm text-slate-300">
              Your ISRO Launch account is ready.
            </p>

            <div className="mt-7 flex flex-col gap-3 sm:flex-row sm:justify-center">
              <Link
                to="/"
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-orbit-blue to-orbit-cyan px-6 py-3 text-sm font-semibold text-white shadow-glow-cyan transition hover:brightness-110"
              >
                Explore Launches
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                to="/settings"
                className="inline-flex items-center justify-center rounded-xl border border-slate-700 bg-space-850/80 px-5 py-3 text-sm font-medium text-slate-200 transition hover:border-orbit-cyan/40 hover:text-white"
              >
                Configure Alerts
              </Link>
            </div>
          </div>
        )}

        {state === 'already_verified' && (
          <div className="py-3">
            <div className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-full border border-sky-400/40 bg-sky-500/15 text-sky-300">
              <CheckCircle2 className="h-8 w-8" />
            </div>
            <h2 className="text-xl font-bold text-white">Email Already Verified</h2>
            <p className="mt-2 text-sm text-slate-300">
              {errorMessage ?? 'Your email address is already verified. You can sign in and explore launches.'}
            </p>
            <div className="mt-6 flex flex-col gap-2.5 sm:flex-row sm:justify-center">
              <Link
                to="/auth"
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-orbit-blue to-orbit-cyan px-6 py-2.5 text-sm font-semibold text-white shadow-glow-cyan transition hover:brightness-110"
              >
                Sign In
              </Link>
              <Link
                to="/"
                className="inline-flex items-center justify-center rounded-xl border border-slate-700 px-5 py-2.5 text-sm font-medium text-slate-200 transition hover:bg-white/5"
              >
                Explore Launches
              </Link>
            </div>
          </div>
        )}

        {canResend && (
          <div className="py-2">
            <div
              className={`mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-full border ${
                state === 'expired'
                  ? 'border-amber-400/40 bg-amber-500/15 text-amber-300'
                  : 'border-rose-400/40 bg-rose-500/15 text-rose-300'
              }`}
            >
              {state === 'expired' ? (
                <AlertTriangle className="h-8 w-8" />
              ) : (
                <ShieldAlert className="h-8 w-8" />
              )}
            </div>

            <h2 className="text-xl font-bold text-white">
              {state === 'expired'
                ? 'Verification Link Expired'
                : state === 'invalid'
                  ? 'Invalid Verification Link'
                  : 'Verification Failed'}
            </h2>
            <p className="mt-2 text-sm text-slate-300">
              {errorMessage ?? 'Please request a new verification email to activate your account.'}
            </p>

            <form
              onSubmit={(e) => void handleResend(e)}
              className="mt-6 space-y-3 border-t border-slate-800/80 pt-5 text-left"
            >
              <label
                htmlFor="resend-email"
                className="block text-xs font-medium text-slate-300"
              >
                Resend Verification Email
              </label>
              <div className="relative">
                <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  id="resend-email"
                  type="email"
                  required
                  value={resendEmail}
                  onChange={(e) => setResendEmail(e.target.value)}
                  placeholder="Enter your signup email"
                  className="w-full rounded-xl border border-slate-700 bg-space-950/80 py-2.5 pl-10 pr-3.5 text-sm text-white placeholder:text-slate-500 focus:border-orbit-cyan/60 focus:outline-none focus:ring-2 focus:ring-orbit-cyan/20"
                />
              </div>

              {resendFeedback && (
                <p
                  className={`rounded-lg border px-3 py-2 text-xs ${
                    resendFeedback.tone === 'success'
                      ? 'border-emerald-400/30 bg-emerald-500/10 text-emerald-100'
                      : 'border-rose-400/30 bg-rose-500/10 text-rose-100'
                  }`}
                >
                  {resendFeedback.text}
                </p>
              )}

              <button
                type="submit"
                disabled={resending}
                className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-orbit-blue to-orbit-cyan px-4 py-2.5 text-sm font-semibold text-white shadow-glow-cyan transition hover:brightness-110 disabled:opacity-50"
              >
                <RefreshCw className={`h-4 w-4 ${resending ? 'animate-spin' : ''}`} />
                {resending ? 'Sending...' : 'Resend Verification Email'}
              </button>
            </form>

            <div className="mt-4">
              <Link
                to="/auth"
                className="text-xs font-medium text-orbit-electric hover:underline"
              >
                Back to Sign In
              </Link>
            </div>
          </div>
        )}
      </GlassCard>
    </div>
  );
}
