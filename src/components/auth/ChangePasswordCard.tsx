import { useEffect, useState, type FormEvent } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Eye,
  EyeOff,
  KeyRound,
  RefreshCw,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import { GlassCard } from '../common/GlassCard';
import { OtpInput } from './OtpInput';

type Mode = 'change' | 'forgot_email' | 'forgot_otp' | 'forgot_new_password';
const RESEND_COOLDOWN_SECONDS = 60;

function PasswordField({
  id,
  label,
  value,
  onChange,
  placeholder,
  autoComplete,
}: {
  id: string;
  label: string;
  value: string;
  onChange: (val: string) => void;
  placeholder: string;
  autoComplete: string;
}) {
  const [visible, setVisible] = useState(false);

  return (
    <div>
      <label htmlFor={id} className="mb-1 block text-xs font-medium text-slate-300">
        {label}
      </label>
      <div className="relative">
        <input
          id={id}
          type={visible ? 'text' : 'password'}
          required
          minLength={6}
          autoComplete={autoComplete}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          className="w-full rounded-xl border border-slate-700 bg-space-950/80 py-2.5 pl-3.5 pr-10 text-sm text-white placeholder:text-slate-500 focus:border-orbit-cyan/60 focus:outline-none focus:ring-2 focus:ring-orbit-cyan/20"
        />
        <button
          type="button"
          onClick={() => setVisible((v) => !v)}
          aria-label={visible ? `Hide ${label}` : `Show ${label}`}
          className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-lg p-1 text-slate-400 transition hover:text-white"
        >
          {visible ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
        </button>
      </div>
    </div>
  );
}

export function ChangePasswordCard() {
  const { user, changePassword, resetPassword, verifyResetOtp, updatePassword } = useAuth();
  const [mode, setMode] = useState<Mode>('change');
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [recoveryEmail, setRecoveryEmail] = useState(user?.email ?? '');
  const [otp, setOtp] = useState('');
  const [cooldown, setCooldown] = useState(0);
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<{ tone: 'success' | 'error'; text: string } | null>(
    null
  );

  useEffect(() => {
    if (user?.email) setRecoveryEmail(user.email);
  }, [user?.email]);

  useEffect(() => {
    if (cooldown <= 0) return;
    const t = window.setInterval(() => setCooldown((c) => (c > 0 ? c - 1 : 0)), 1000);
    return () => window.clearInterval(t);
  }, [cooldown]);

  if (!user) return null;

  const clearFields = () => {
    setCurrentPassword('');
    setNewPassword('');
    setConfirmPassword('');
    setOtp('');
  };

  const handleChangePassword = async (e: FormEvent) => {
    e.preventDefault();
    setFeedback(null);

    if (newPassword.length < 8) {
      setFeedback({
        tone: 'error',
        text: 'New password must be at least 8 characters long.',
      });
      return;
    }
    if (newPassword === currentPassword) {
      setFeedback({
        tone: 'error',
        text: 'New password must be different from your current password.',
      });
      return;
    }
    if (newPassword !== confirmPassword) {
      setFeedback({ tone: 'error', text: 'New password and confirmation do not match.' });
      return;
    }

    setSubmitting(true);
    try {
      const res = await changePassword(currentPassword, newPassword);
      if (res.ok) {
        clearFields();
        setFeedback({
          tone: 'success',
          text: 'Your password has been updated successfully.',
        });
      } else {
        setFeedback({
          tone: 'error',
          text: res.message ?? 'Unable to update password.',
        });
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleSendRecoveryOtp = async (e: FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    setSubmitting(true);
    try {
      const res = await resetPassword(recoveryEmail.trim());
      if (res.ok) {
        setMode('forgot_otp');
        setOtp('');
        setCooldown(RESEND_COOLDOWN_SECONDS);
        setFeedback({
          tone: 'success',
          text: 'A 6-digit password reset code has been sent to your email.',
        });
      } else {
        setFeedback({ tone: 'error', text: res.message ?? 'Unable to send reset OTP.' });
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleVerifyRecoveryOtp = async (e: FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    if (otp.length !== 6) {
      setFeedback({ tone: 'error', text: 'Please enter all 6 digits of your reset code.' });
      return;
    }
    setSubmitting(true);
    try {
      const res = await verifyResetOtp(recoveryEmail.trim(), otp);
      if (res.ok) {
        setMode('forgot_new_password');
        setNewPassword('');
        setConfirmPassword('');
        setFeedback({ tone: 'success', text: 'Code verified! Enter your new password below.' });
      } else {
        setFeedback({
          tone: 'error',
          text: res.message ?? 'Invalid or expired recovery code.',
        });
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleFinishRecovery = async (e: FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    if (newPassword.length < 8) {
      setFeedback({
        tone: 'error',
        text: 'New password must be at least 8 characters long.',
      });
      return;
    }
    if (newPassword !== confirmPassword) {
      setFeedback({ tone: 'error', text: 'Passwords do not match.' });
      return;
    }
    setSubmitting(true);
    try {
      const res = await updatePassword(newPassword);
      if (res.ok) {
        clearFields();
        setMode('change');
        setFeedback({
          tone: 'success',
          text: 'Your password has been updated successfully.',
        });
      } else {
        setFeedback({ tone: 'error', text: res.message ?? 'Unable to update password.' });
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleResend = async () => {
    if (cooldown > 0) return;
    setFeedback(null);
    setSubmitting(true);
    try {
      const res = await resetPassword(recoveryEmail.trim());
      if (res.ok) {
        setOtp('');
        setCooldown(RESEND_COOLDOWN_SECONDS);
        setFeedback({ tone: 'success', text: 'A new 6-digit reset code has been sent.' });
      } else {
        setFeedback({ tone: 'error', text: res.message ?? 'Unable to resend code.' });
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <GlassCard className="p-5 sm:p-6">
      <div className="mb-4 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <KeyRound className="h-5 w-5 text-orbit-electric" />
          <h2 className="text-base font-semibold text-white">
            {mode === 'change' ? 'Change Password' : 'Recover Password via OTP'}
          </h2>
        </div>
        {mode !== 'change' && (
          <button
            type="button"
            onClick={() => {
              setMode('change');
              setFeedback(null);
            }}
            className="text-xs font-medium text-orbit-electric hover:underline"
          >
            Back
          </button>
        )}
      </div>

      {mode === 'change' && (
        <form onSubmit={(e) => void handleChangePassword(e)} className="space-y-4">
          <PasswordField
            id="cp-current"
            label="Current Password"
            value={currentPassword}
            onChange={setCurrentPassword}
            placeholder="Enter your current password"
            autoComplete="current-password"
          />
          <PasswordField
            id="cp-new"
            label="New Password"
            value={newPassword}
            onChange={setNewPassword}
            placeholder="Minimum 8 characters"
            autoComplete="new-password"
          />
          <PasswordField
            id="cp-confirm"
            label="Confirm New Password"
            value={confirmPassword}
            onChange={setConfirmPassword}
            placeholder="Re-enter your new password"
            autoComplete="new-password"
          />

          <div className="flex items-center justify-between gap-3 pt-1">
            <button
              type="button"
              onClick={() => {
                setMode('forgot_email');
                setFeedback(null);
              }}
              className="text-xs font-medium text-orbit-electric transition hover:text-orbit-glow hover:underline"
            >
              Forgot Current Password?
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="rounded-xl bg-gradient-to-r from-orbit-blue to-orbit-cyan px-4 py-2 text-xs font-semibold text-white shadow-glow-cyan transition hover:brightness-110 disabled:opacity-50"
            >
              {submitting ? 'Updating...' : 'Update Password'}
            </button>
          </div>
        </form>
      )}

      {mode === 'forgot_email' && (
        <form onSubmit={(e) => void handleSendRecoveryOtp(e)} className="space-y-4">
          <p className="text-xs leading-relaxed text-slate-300">
            Confirm your registered email address and we&apos;ll send a 6-digit recovery code.
          </p>
          <input
            type="email"
            required
            value={recoveryEmail}
            onChange={(e) => setRecoveryEmail(e.target.value)}
            className="w-full rounded-xl border border-slate-700 bg-space-950/80 px-3.5 py-2.5 text-sm text-white focus:border-orbit-cyan/60 focus:outline-none"
          />
          <button
            type="submit"
            disabled={submitting}
            className="w-full rounded-xl bg-gradient-to-r from-orbit-blue to-orbit-cyan px-4 py-2.5 text-sm font-semibold text-white shadow-glow-cyan transition hover:brightness-110 disabled:opacity-50"
          >
            {submitting ? 'Sending...' : 'Send 6-Digit OTP'}
          </button>
        </form>
      )}

      {mode === 'forgot_otp' && (
        <form onSubmit={(e) => void handleVerifyRecoveryOtp(e)} className="space-y-4">
          <p className="text-center text-xs text-slate-300">
            Enter the 6-digit code sent to <strong className="text-white">{recoveryEmail}</strong>
          </p>
          <OtpInput value={otp} onChange={setOtp} disabled={submitting} />
          <button
            type="submit"
            disabled={submitting || otp.length !== 6}
            className="w-full rounded-xl bg-gradient-to-r from-orbit-blue to-orbit-cyan px-4 py-2.5 text-sm font-semibold text-white shadow-glow-cyan transition hover:brightness-110 disabled:opacity-50"
          >
            {submitting ? 'Verifying...' : 'Verify OTP'}
          </button>
          <div className="text-center">
            <button
              type="button"
              disabled={cooldown > 0 || submitting}
              onClick={() => void handleResend()}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-orbit-electric hover:text-orbit-glow disabled:text-slate-500"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              {cooldown > 0 ? `Resend OTP in ${cooldown}s` : 'Resend OTP'}
            </button>
          </div>
        </form>
      )}

      {mode === 'forgot_new_password' && (
        <form onSubmit={(e) => void handleFinishRecovery(e)} className="space-y-4">
          <PasswordField
            id="rec-new"
            label="New Password"
            value={newPassword}
            onChange={setNewPassword}
            placeholder="Minimum 8 characters"
            autoComplete="new-password"
          />
          <PasswordField
            id="rec-confirm"
            label="Confirm New Password"
            value={confirmPassword}
            onChange={setConfirmPassword}
            placeholder="Re-enter your new password"
            autoComplete="new-password"
          />
          <button
            type="submit"
            disabled={submitting}
            className="w-full rounded-xl bg-gradient-to-r from-orbit-blue to-orbit-cyan px-4 py-2.5 text-sm font-semibold text-white shadow-glow-cyan transition hover:brightness-110 disabled:opacity-50"
          >
            {submitting ? 'Saving...' : 'Save New Password'}
          </button>
        </form>
      )}

      {feedback && (
        <div
          className={`mt-4 flex items-start gap-2 rounded-xl border p-3 text-xs ${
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
          <div className="flex-1">
            <p>{feedback.text}</p>
            {feedback.tone === 'success' && (
              <Link to="/" className="mt-1 inline-block font-semibold text-emerald-200 underline">
                Go to Dashboard
              </Link>
            )}
          </div>
        </div>
      )}
    </GlassCard>
  );
}
