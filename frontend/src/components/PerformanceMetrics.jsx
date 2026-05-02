import { useEffect, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Activity, Database, Trash2, Gauge, Clock, AlertTriangle, Star } from "lucide-react";

function useCountUp(target, duration = 600) {
  const [value, setValue] = useState(target);
  const prev = useRef(target);
  useEffect(() => {
    const start = prev.current;
    const diff = target - start;
    if (diff === 0) return;
    const steps = 20;
    const stepTime = duration / steps;
    let i = 0;
    const timer = setInterval(() => {
      i++;
      setValue(Math.round(start + diff * (i / steps)));
      if (i >= steps) { clearInterval(timer); prev.current = target; }
    }, stepTime);
    return () => clearInterval(timer);
  }, [target, duration]);
  return value;
}

function MetricCard({ label, value, unit, color, Icon, highlight }) {
  const displayed = useCountUp(typeof value === "number" ? value : 0);
  return (
    <motion.div
      whileHover={{ y: -4, scale: 1.02 }}
      animate={highlight && value >= 75 ? {
        boxShadow: ["0 0 0px rgba(57,255,20,0)", `0 0 20px ${color}80`, "0 0 0px rgba(57,255,20,0)"],
        borderColor: [undefined, `${color}90`, undefined]
      } : {}}
      transition={{ boxShadow: { repeat: Infinity, duration: 2 }, borderColor: { repeat: Infinity, duration: 2 } }}
      className="metric-card flex flex-col gap-1 relative overflow-hidden"
      style={{ borderColor: highlight ? `${color}40` : undefined }}
    >
      {highlight && value >= 75 && (
        <motion.div
          className="absolute inset-0 bg-gradient-to-t from-green-500/10 to-transparent pointer-events-none"
          animate={{ opacity: [0, 0.5, 0] }}
          transition={{ repeat: Infinity, duration: 2 }}
        />
      )}
      <div className="flex items-center gap-1.5">
        <Icon size={11} style={{ color }} />
        <span className="text-[9px] uppercase tracking-widest" style={{ color: "rgba(255,255,255,0.4)", fontFamily: "Orbitron, sans-serif" }}>
          {label}
        </span>
      </div>
      <div className="flex items-baseline gap-1 relative">
        <AnimatePresence mode="popLayout">
          <motion.span
            key={displayed}
            initial={{ y: -10, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 10, opacity: 0 }}
            className="text-xl font-bold font-code inline-block" style={{ color }}
          >
            {typeof value === "number" ? displayed : value}
          </motion.span>
        </AnimatePresence>
        {unit && <span className="text-xs" style={{ color: "rgba(255,255,255,0.4)" }}>{unit}</span>}
      </div>
    </motion.div>
  );
}

export default function PerformanceMetrics({ metrics, circularReferences }) {
  const { allocatedCount, collectedCount, currentObjects, memoryUsagePercent, lastGcTimeMs } = metrics;

  // Efficiency score: penalize high memory + circular refs
  const efficiency = Math.max(
    0,
    Math.min(100, 100 - memoryUsagePercent * 0.4 - (circularReferences?.length ?? 0) * 15)
  );

  const effColor =
    efficiency >= 75 ? "#39ff14" : efficiency >= 45 ? "#ffb700" : "#ff2d55";
  const memColor =
    memoryUsagePercent < 50 ? "#39ff14" : memoryUsagePercent < 80 ? "#ffb700" : "#ff2d55";

  return (
    <div className="glass-panel p-4 flex flex-col gap-3">
      <div className="panel-header">
        <Activity size={12} />
        GC Performance Metrics
      </div>

      {/* 5 metric cards */}
      <div className="grid grid-cols-5 gap-2">
        <MetricCard label="Allocated" value={allocatedCount} color="#00fff5" Icon={Database} />
        <MetricCard label="Collected" value={collectedCount} color="#39ff14" Icon={Trash2} />
        <MetricCard label="Live" value={currentObjects} color="#bf5fff" Icon={Activity} />
        <MetricCard label="GC Time" value={lastGcTimeMs} unit="ms" color="#ffb700" Icon={Clock} />
        <MetricCard label="Efficiency" value={Math.round(efficiency)} unit="%" color={effColor} Icon={Star} highlight />
      </div>

      {/* Memory progress bar */}
      <div>
        <div className="flex items-center justify-between mb-1.5">
          <span className="text-[9px] uppercase tracking-widest" style={{ color: "rgba(255,255,255,0.4)", fontFamily: "Orbitron, sans-serif" }}>
            <Gauge size={9} className="inline mr-1" />
            Heap Usage
          </span>
          <span className="text-xs font-code font-bold" style={{ color: memColor }}>
            {memoryUsagePercent.toFixed(1)}%
          </span>
        </div>
        <div className="relative h-2.5 rounded-full overflow-hidden"
          style={{ background: "rgba(255,255,255,0.06)" }}>
          <motion.div
            className="absolute inset-y-0 left-0 rounded-full"
            style={{
              background: `linear-gradient(90deg, ${memColor}aa, ${memColor})`,
              boxShadow: `0 0 10px ${memColor}60`,
            }}
            animate={{ width: `${memoryUsagePercent}%` }}
            transition={{ duration: 0.6, ease: "easeOut" }}
          />
          {/* Glowing tip */}
          <motion.div
            className="absolute top-0 bottom-0 w-2 rounded-full"
            style={{ background: memColor, filter: `blur(3px)` }}
            animate={{ left: `calc(${memoryUsagePercent}% - 4px)` }}
            transition={{ duration: 0.6, ease: "easeOut" }}
          />
        </div>
      </div>

      {/* Leak alert */}
      <AnimatePresence>
        {(circularReferences?.length ?? 0) > 0 && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            className="rounded-lg px-3 py-2 flex items-center gap-2 text-xs overflow-hidden"
            style={{ background: "rgba(255,45,85,0.1)", border: "1px solid rgba(255,45,85,0.4)", color: "#ff2d55" }}
          >
            <AlertTriangle size={12} className="flex-shrink-0 animate-blink-amber" />
            <span>
              <strong>{circularReferences.length}</strong> circular reference cycle{circularReferences.length > 1 ? "s" : ""} — memory leak detected!
            </span>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
