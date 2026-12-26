export function LoadingState({ label = 'Loading telemetry...' }: { label?: string }) {
  return (
    <div
      className="glass-panel flex flex-col items-center justify-center gap-4 rounded-2xl px-6 py-14 text-center"
      role="status"
      aria-live="polite"
    >
      <div className="relative h-12 w-12">
        <div className="absolute inset-0 rounded-full border-2 border-orbit-cyan/20" />
        <div className="absolute inset-0 animate-spin rounded-full border-2 border-transparent border-t-orbit-electric" />
        <div className="absolute inset-3 rounded-full bg-orbit-cyan/15" />
      </div>
      <p className="text-sm font-medium text-slate-300">{label}</p>
    </div>
  );
}
