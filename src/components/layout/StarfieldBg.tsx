export function StarfieldBg() {
  return (
    <div
      className="pointer-events-none fixed inset-0 z-0 overflow-hidden bg-space-950"
      aria-hidden="true"
    >
      {/* Deep space ambient gradients */}
      <div className="absolute -top-40 left-1/4 h-[520px] w-[520px] rounded-full bg-orbit-blue/15 blur-[130px]" />
      <div className="absolute top-1/3 -right-32 h-[480px] w-[480px] rounded-full bg-orbit-cyan/10 blur-[140px]" />
      <div className="absolute -bottom-48 left-1/3 h-[540px] w-[540px] rounded-full bg-sky-600/10 blur-[150px]" />

      {/* Subtle starfield & telemetry grid */}
      <div className="starfield-layer absolute inset-0 opacity-75" />
      <div className="telemetry-grid absolute inset-0 opacity-50" />

      {/* Decorative orbital arcs */}
      <div className="absolute -right-[220px] -top-[220px] h-[640px] w-[640px] rounded-full border border-orbit-cyan/10 animate-orbit-slow">
        <span className="absolute left-1/2 top-0 h-2 w-2 -translate-x-1/2 -translate-y-1/2 rounded-full bg-orbit-glow/70 shadow-glow-cyan" />
      </div>
      <div className="absolute -bottom-[260px] -left-[220px] h-[680px] w-[680px] rounded-full border border-sky-400/10 animate-orbit-reverse">
        <span className="absolute bottom-0 right-1/3 h-1.5 w-1.5 rounded-full bg-sky-300/60" />
      </div>
    </div>
  );
}
