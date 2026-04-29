function MetricCard({ label, value, unit = "" }) {
  return (
    <div className="rounded-xl border border-white/15 bg-slate-900/40 p-3">
      <div className="text-xs uppercase tracking-wide text-slate-400">{label}</div>
      <div className="mt-1 font-code text-xl text-cyan-100">
        {value}
        <span className="ml-1 text-sm text-slate-300">{unit}</span>
      </div>
    </div>
  );
}

function MetricsDashboard({ metrics }) {
  return (
    <section className="rounded-2xl border border-white/20 bg-slate-900/40 p-4 shadow-glass backdrop-blur-lg">
      <h2 className="font-display text-xl text-cyan-100">Performance Metrics</h2>
      <div className="mt-3 grid gap-3 md:grid-cols-2 xl:grid-cols-5">
        <MetricCard label="Objects Allocated" value={metrics.allocatedCount} />
        <MetricCard label="Objects Collected" value={metrics.collectedCount} />
        <MetricCard label="Current Objects" value={metrics.currentObjects} />
        <MetricCard label="Memory Usage" value={metrics.memoryUsagePercent} unit="%" />
        <MetricCard label="Last GC Time" value={metrics.lastGcTimeMs} unit="ms" />
      </div>
    </section>
  );
}

export default MetricsDashboard;
