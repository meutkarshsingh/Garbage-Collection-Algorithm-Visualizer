import { AnimatePresence, motion } from "framer-motion";
import { CheckCircle, AlertTriangle, Cpu, BookOpen, Code2, TrendingUp } from "lucide-react";
import { ALGORITHMS, explainEvent } from "../utils/gcAlgorithms";

const ALGO_COLOR = { "reference-counting": "#00fff5", "mark-sweep": "#39ff14", generational: "#bf5fff" };

export default function AITeacherPanel({ history, algorithm, circularReferences, lastGc, objects }) {
  const info = ALGORITHMS[algorithm];
  const color = ALGO_COLOR[algorithm] ?? "#00fff5";

  let latestExplanation = "Awaiting simulation events… Allocate an object to begin.";
  const garbageObjects = objects?.filter(o => o.status === "garbage") || [];
  
  if (history.length > 0) {
    const lastEvent = history[0];
    if (lastEvent.action === "gc") {
      latestExplanation = `Collector sweep completed. Reclaimed ${lastGc?.collected || 0} object(s).`;
    } else if (garbageObjects.length > 0) {
      const ids = garbageObjects.map(o => o.id).join(", ");
      latestExplanation = `${ids} lost all root reachability. Marked as unreachable memory. Waiting for collector sweep.`;
    } else {
      latestExplanation = explainEvent(lastEvent.action, lastEvent.detail, algorithm);
    }
  }

  return (
    <aside className="flex flex-col gap-3 h-full overflow-y-auto pl-1">
      {/* Header */}
      <div className="glass-panel p-4">
        <div className="panel-header mb-3">
          <Cpu size={12} style={{ color }} />
          AI Explanation Teacher
        </div>

        {/* Latest event explanation */}
        <AnimatePresence mode="wait">
          <motion.div
            key={history[0]?.id ?? "empty"}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.35 }}
            className="rounded-xl p-3 text-xs leading-relaxed"
            style={{
              background: `${color}0d`,
              border: `1px solid ${color}30`,
              color: "rgba(220,240,255,0.85)",
              minHeight: "64px",
            }}
          >
            <div
              className="font-bold mb-1 text-[10px] uppercase tracking-wider"
              style={{ color, fontFamily: "Orbitron, sans-serif" }}
            >
              Latest Event
            </div>
            {latestExplanation}
          </motion.div>
        </AnimatePresence>
      </div>

      {/* Algorithm info */}
      <div className="glass-panel p-4">
        <div className="panel-header mb-3">
          <BookOpen size={12} style={{ color }} />
          {info.label} — Analysis
        </div>

        <div className="space-y-3 text-xs">
          {/* Complexity */}
          <div>
            <div
              className="text-[9px] uppercase tracking-widest font-bold mb-1"
              style={{ color, fontFamily: "Orbitron, sans-serif" }}
            >
              <TrendingUp size={9} className="inline mr-1" />
              Complexity
            </div>
            <div className="flex gap-2 flex-wrap">
              <span className="rounded-full px-2 py-0.5 text-[9px]"
                style={{ background: `${color}15`, border: `1px solid ${color}40`, color }}>
                Time: {info.complexity.time}
              </span>
              <span className="rounded-full px-2 py-0.5 text-[9px]"
                style={{ background: "rgba(255,255,255,0.05)", border: "1px solid rgba(255,255,255,0.15)", color: "rgba(200,220,255,0.7)" }}>
                Space: {info.complexity.space}
              </span>
            </div>
          </div>

          {/* Pros */}
          <div>
            <div
              className="text-[9px] uppercase tracking-widest font-bold mb-1"
              style={{ color: "#39ff14", fontFamily: "Orbitron, sans-serif" }}
            >
              Strengths
            </div>
            <ul className="space-y-1">
              {info.pros.map((p) => (
                <li key={p} className="flex items-start gap-2" style={{ color: "rgba(200,240,200,0.75)" }}>
                  <CheckCircle size={10} className="mt-0.5 flex-shrink-0" style={{ color: "#39ff14" }} />
                  {p}
                </li>
              ))}
            </ul>
          </div>

          {/* Cons */}
          <div>
            <div
              className="text-[9px] uppercase tracking-widest font-bold mb-1"
              style={{ color: "#ff2d55", fontFamily: "Orbitron, sans-serif" }}
            >
              Weaknesses
            </div>
            <ul className="space-y-1">
              {info.cons.map((c) => (
                <li key={c} className="flex items-start gap-2" style={{ color: "rgba(255,200,200,0.75)" }}>
                  <AlertTriangle size={10} className="mt-0.5 flex-shrink-0" style={{ color: "#ff2d55" }} />
                  {c}
                </li>
              ))}
            </ul>
          </div>

          {/* Use Cases */}
          <div>
            <div
              className="text-[9px] uppercase tracking-widest font-bold mb-1"
              style={{ color: "#ffb700", fontFamily: "Orbitron, sans-serif" }}
            >
              Real OS Use Cases
            </div>
            <div className="flex flex-wrap gap-1">
              {info.useCases.map((u) => (
                <span key={u} className="rounded px-2 py-0.5 text-[9px]"
                  style={{ background: "rgba(255,183,0,0.1)", border: "1px solid rgba(255,183,0,0.3)", color: "#ffb700" }}>
                  {u}
                </span>
              ))}
            </div>
          </div>

          {/* Fail note */}
          <div
            className="rounded-lg p-3 text-[10px] leading-relaxed"
            style={{ background: "rgba(255,45,85,0.06)", border: "1px solid rgba(255,45,85,0.2)", color: "rgba(255,160,170,0.9)" }}
          >
            <span className="font-bold" style={{ color: "#ff2d55" }}>⚠ Limitation: </span>
            {info.failNote}
          </div>
        </div>
      </div>

      {/* Pseudocode */}
      <div className="glass-panel p-4">
        <div className="panel-header mb-3">
          <Code2 size={12} style={{ color }} />
          Pseudocode
        </div>
        <pre
          className="text-[10px] leading-relaxed overflow-auto rounded-xl p-3 whitespace-pre-wrap"
          style={{
            background: "rgba(0,0,0,0.4)",
            border: "1px solid rgba(255,255,255,0.07)",
            color: "#a5f3d0",
            fontFamily: "JetBrains Mono, monospace",
            maxHeight: "200px",
          }}
        >
          {info.pseudocode}
        </pre>

        {/* Last GC result */}
        {lastGc && (
          <motion.div
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            className="mt-3 rounded-xl p-3 text-xs"
            style={{
              background: "rgba(57,255,20,0.06)",
              border: "1px solid rgba(57,255,20,0.25)",
            }}
          >
            <div className="font-bold text-[9px] uppercase tracking-widest mb-2"
              style={{ color: "#39ff14", fontFamily: "Orbitron, sans-serif" }}>
              Last GC Result
            </div>
            <div className="space-y-1" style={{ color: "rgba(200,240,200,0.8)" }}>
              <div>Collected: <span style={{ color: "#39ff14" }}>{lastGc.collected} objects</span></div>
              <div>Type: <span style={{ color: "#00fff5" }}>{lastGc.gcType}</span></div>
              <div>Duration: <span style={{ color: "#ffb700" }}>{lastGc.timeMs}ms</span></div>
              <div className="mt-1 text-[10px] leading-relaxed" style={{ color: "rgba(200,240,200,0.6)" }}>{lastGc.note}</div>
            </div>
          </motion.div>
        )}
      </div>

      {/* Circular reference alert */}
      <AnimatePresence>
        {circularReferences?.length > 0 && (
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.95 }}
            className="glass-panel p-4"
          >
            <div className="panel-header mb-3" style={{ "--tw-text-opacity": 1 }}>
              <AlertTriangle size={12} style={{ color: "#ff2d55" }} />
              <span style={{ color: "#ff2d55" }}>Memory Leak Detected</span>
            </div>
            <div className="space-y-2">
              {circularReferences.map((cycle, i) => (
                <div
                  key={i}
                  className="rounded-lg px-3 py-2 text-[10px] font-mono animate-pulse-glow-red"
                  style={{
                    background: "rgba(255,45,85,0.08)",
                    border: "1px solid rgba(255,45,85,0.4)",
                    color: "#ff2d55",
                  }}
                >
                  🔴 Circular: {cycle.join(" → ")}
                </div>
              ))}
            </div>
            <p className="mt-3 text-[10px] leading-relaxed" style={{ color: "rgba(255,160,170,0.75)" }}>
              These objects reference each other in a cycle. They are unreachable from root but their reference counts remain {">"} 0. Use Mark-and-Sweep or Generational GC to reclaim them.
            </p>
          </motion.div>
        )}
      </AnimatePresence>
    </aside>
  );
}
