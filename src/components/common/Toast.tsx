import { CheckCircle2, Info, AlertCircle, X } from 'lucide-react';
import { cn } from '../../utils/cn';

export interface ToastMessage {
  id: string;
  tone: 'success' | 'info' | 'error';
  text: string;
}

export function Toast({
  toast,
  onDismiss,
}: {
  toast: ToastMessage;
  onDismiss: () => void;
}) {
  const styles = {
    success: 'border-emerald-400/40 bg-space-900/95 text-emerald-100',
    info: 'border-orbit-cyan/40 bg-space-900/95 text-cyan-100',
    error: 'border-rose-400/40 bg-space-900/95 text-rose-100',
  };

  const icons = {
    success: <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />,
    info: <Info className="h-4 w-4 shrink-0 text-orbit-electric" />,
    error: <AlertCircle className="h-4 w-4 shrink-0 text-rose-400" />,
  };

  return (
    <div
      className={cn(
        'fixed bottom-20 left-4 right-4 z-50 mx-auto flex max-w-md items-center gap-3 rounded-xl border px-4 py-3 text-sm shadow-2xl backdrop-blur-xl animate-fade-in md:bottom-6 md:left-auto md:right-6 md:mx-0',
        styles[toast.tone]
      )}
      role="status"
      aria-live="polite"
    >
      {icons[toast.tone]}
      <p className="flex-1 leading-snug">{toast.text}</p>
      <button
        type="button"
        onClick={onDismiss}
        aria-label="Dismiss notification"
        className="rounded-lg p-1 text-slate-400 transition hover:bg-white/10 hover:text-white"
      >
        <X className="h-4 w-4" />
      </button>
    </div>
  );
}
