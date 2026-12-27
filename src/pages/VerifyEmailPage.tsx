import { useEffect, useState, type FormEvent } from 'react';
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  Mail,
  RefreshCw,
  Rocket,
} from 'lucide-react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { OtpInput } from '../components/auth/OtpInput';
import { GlassCard } from '../components/common/GlassCard';
import { PageHeader } from '../components/common/PageHeader';
import { useAuth } from '../contexts/AuthContext';

const RESEND_COOLDOWN_SECONDS = 60;

export function VerifyEmailPage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { verifySignupOtp, resendVerificationEmail } = useAuth();

  const [email, setEmail] = useState(() => searchParams.get('email') ?? '');
  const [otp, setOtp] = useState('');
  const [verifying, setVerifying] = useState(false);
  const [verified, setVerified] = useState(false);
  const [resending, setResending] = useState(false);
  const [cooldown, setCooldown] = useState(RESEND_COOLDOWN_SECONDS);
  const [feedback, setFeedback] = useState<{
    tone: 'success' | 'error';
    text: string;
  } | null>(null);

  // 60-second resend cooldown timer
  useEffect(() => {
    if (cooldown <= 0) return;
    const timer = window.setInterval(() => {
      setCooldown((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [cooldown]);

  // Brief redirect to dashboard after successful verification
  useEffect(() => {
    if (!verified) return;
    const timer = window.setTimeout(() => {
      navigate('/', { replace: true });
    }, 1800);
    return () => window.clearTimeout(timer);
  }, [verified, navigate]);

  const handleVerify = async (e: FormEvent) => {
    e.preventDefault();
    setFeedback(null);

    if (!email.trim()) {
      setFeedback({ tone: 'error', text: 'Please enter the email address you signed up with.' });
      return;
    }
    if (otp.length !== 6) {
      setFeedback({ tone: 'error', text: 'Please enter all 6 digits of your verification code.' });
      return;
    }

    setVerifying(true);
    try {
      const res = await verifySignupOtp(email.trim(), otp);
      if (res.ok) {
        setVerified(true);
        setFeedback({ tone: 'success', text: 'Email verified successfully! Redirecting to dashboard...' });
      } else {
        const msg = res.message ?? 'Invalid or expired verification code.';
        const friendly = msg.toLowerCase().includes('expired')
          ? 'This verification code has expired. Please request a new code below.'
          : msg.toLowerCase().includes('invalid') || msg.toLowerCase().includes('token')
            ? 'Incorrect verification code. Please check your email and try again.'
            : msg;
        setFeedback({ tone: 'error', text: friendly });
      }
    } finally {
      setVerifying(false);
    }
  };

  const handleResend = async () => {
    if (cooldown > 0 || !email.trim()) return;
    setFeedback(null);
    setResending(true);

    try {
      const res = await resendVerificationEmail(email.trim());
      if (res.ok) {
        setOtp('');
        setCooldown(RESEND_COOLDOWN_SECONDS);
        setFeedback({
          tone: 'success',
          text: res.message ?? 'A new 6-digit verification code has been sent.',
        });
      } else {
        setFeedback({
          tone: 'error',
          text: res.message ?? 'Unable to resend verification code.',
        });
      }
    } finally {
      setResending(false);
    }
  };

  return (
    <div className="animate-fade-in space-y-6">
      <PageHeader
        eyebrow="ISRO Launch Authentication"
        title="Verify Your Email"
        subtitle="Enter the 6-digit OTP code sent to your registered email address."
      />

      <GlassCard className="mx-auto max-w-md p-6 text-center sm:p-8">
        {verified ? (
          <div className="py-4">
            <div className="mx-auto mb-5 flex h-20 w-20 items-center justify-center rounded-full border border-emerald-400/40 bg-emerald-500/15 text-emerald-300 shadow-glow-cyan">
              <CheckCircle2 className="h-10 w-10" />
            </div>
            <h2 className="text-gradient-cyan text-2xl font-bold">
              Email Verified Successfully!
            </h2>
            <p className="mt-2 text-sm text-slate-300">
              Your ISRO Launch account is ready. Taking you to the dashboard...
            </p>
            <Link
              to="/"
              className="mt-6 inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-orbit-blue to-orbit-cyan px-6 py-3 text-sm font-semibold text-white shadow-glow-cyan transition hover:brightness-110"
            >
              Explore Launches
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        ) : (
          <form onSubmit={(e) => void handleVerify(e)} className="space-y-5">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-orbit-blue to-orbit-cyan shadow-glow-cyan">
              <Rocket className="h-6 w-6 -rotate-45 text-white" />
            </div>

            <div>
              <h2 className="text-lg font-semibold text-white">Enter 6-Digit Code</h2>
              <p className="mt-1 text-xs leading-relaxed text-slate-400">
                We sent a verification code to your email. Enter it below to activate your account — no link click needed.
              </p>
            </div>

            <div className="text-left">
              <label htmlFor="otp-email" className="mb-1 block text-xs font-medium text-slate-300">
                Email Address
              </label>
              <div className="relative">
                <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  id="otp-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="w-full rounded-xl border border-slate-700 bg-space-950/80 py-2.5 pl-10 pr-3.5 text-sm text-white placeholder:text-slate-500 focus:border-orbit-cyan/60 focus:outline-none focus:ring-2 focus:ring-orbit-cyan/20"
                />
              </div>
            </div>

            <OtpInput value={otp} onChange={setOtp} disabled={verifying} />

            {feedback && (
              <div
                className={`flex items-start gap-2 rounded-xl border p-3 text-left text-xs ${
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
              disabled={verifying || otp.length !== 6}
              className="w-full rounded-xl bg-gradient-to-r from-orbit-blue to-orbit-cyan px-4 py-3 text-sm font-semibold text-white shadow-glow-cyan transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {verifying ? 'Verifying...' : 'Verify Email'}
            </button>

            <div className="flex flex-col items-center gap-2 border-t border-slate-800/80 pt-4 text-xs">
              <button
                type="button"
                disabled={cooldown > 0 || resending || !email.trim()}
                onClick={() => void handleResend()}
                className="inline-flex items-center gap-1.5 font-medium text-orbit-electric transition hover:text-orbit-glow disabled:cursor-not-allowed disabled:text-slate-500"
              >
                <RefreshCw className={`h-3.5 w-3.5 ${resending ? 'animate-spin' : ''}`} />
                {cooldown > 0
                  ? `Resend OTP in ${cooldown}s`
                  : resending
                    ? 'Sending...'
                    : 'Resend OTP'}
              </button>

              <Link to="/auth" className="text-slate-400 hover:text-white">
                Back to Sign In
              </Link>
            </div>
          </form>
        )}
      </GlassCard>
    </div>
  );
}
