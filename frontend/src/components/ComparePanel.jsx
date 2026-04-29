import { motion, AnimatePresence } from "framer-motion";
import { X, Hash, ScanSearch, Layers, Zap, GitMerge, Cpu } from "lucide-react";
import { ALGORITHMS } from "../utils/gcAlgorithms";

const ALGO_COLOR = {
  "reference-counting": { color: "#00fff5", Icon: Hash, bg: "rgba(0,255,245,0.06)", border: "rgba(0,255,245,0.3)" },
  "mark-sweep":         { color: "#39ff14", Icon: ScanSearch, bg: "rgba(57,255,20,0.06)", border: "rgba(57,255,20,0.3)" },
  generational:         { color: "#bf5fff", Icon: Layers, bg: "rgba(191,95,255,0.06)", border: "rgba(191,95,255,0.3)" },
};

// Mini static heap diagram (SVG)
function MiniHeap({ color, nodes = 6, collected = 2 }) {
  const positions = [
    { x: 70, y: 30 }, { x: 130, y: 55 }, { x: 40, y: 70 },
    { x: 110, y: 100 }, { x: 70, y: 115 }, { x: 160, y: 80 },
  ].slice(0, nodes);

  return (
    <svg viewBox="0 0 200 140" className="w-full" style={{ height: 100 }}>
      {/* ROOT */}
      <circle cx="20" cy="70" r="14" fill="rgba(0,255,245,0.1)" stroke="#00fff5" strokeWidth="1.5" />
      <text x="20" y="74" textAnchor="middle" fill="#00fff5" fontSize="6" fontFamily="Orbitron,sans-serif" fontWeight="700">ROOT</text>

      {/* Edges from root to first 2 */}
      {positions.slice(0, 2).map((p, i) => (
        <line key={i} x1="33" y1="70" x2={p.x - 10} y2={p.y} stroke="#00fff5" strokeWidth="0.8" strokeOpacity="0.5" />
      ))}
      {/* Inter-node edges */}
      <line x1={positions[0]?.x} y1={positions[0]?.y} x2={positions[1]?.x} y2={positions[1]?.y} stroke="rgba(255,255,255,0.15)" strokeWidth="0.6" />
      <line x1={positions[1]?.x} y1={positions[1]?.y} x2={positions[3]?.x} y2={positions[3]?.y} stroke="rgba(255,255,255,0.15)" strokeWidth="0.6" />

      {/* Nodes */}
      {positions.map((p, i) => {
        const isGarbage = i >= nodes - collected;
        return (
          <g key={i}>
            <circle cx={p.x} cy={p.y} r="13"
              fill={isGarbage ? "rgba(255,45,85,0.15)" : `${color}18`}
              stroke={isGarbage ? "#ff2d55" : color}
              strokeWidth="1.2"
              opacity={isGarbage ? 0.6 : 1}
            />
            <text x={p.x} y={p.y + 3} textAnchor="middle" fill={isGarbage ? "#ff2d55" : color}
              fontSize="6" fontFamily="JetBrains Mono,monospace" fontWeight="600">
              {isGarbage ? "✕" : "●"}
            </text>
          </g>
        );
      })}
    </svg>
  );
}

export default function ComparePanel({ onClose, lastGcResults }) {
  const algos = Object.keys(ALGORITHMS);

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      style={{ background: "rgba(2,8,23,0.85)", backdropFilter: "blur(8px)" }}
      onClick={onClose}
    >
      <motion.div
        initial={{ scale: 0.9, y: 30 }}
        animate={{ scale: 1, y: 0 }}
        exit={{ scale: 0.9, y: 30 }}
        transition={{ type: "spring", stiffness: 300, damping: 25 }}
        className="glass-panel-bright w-full max-w-4xl p-6"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between mb-6">
          <div>
            <div className="panel-header mb-1">
              <GitMerge size={13} />
              Algorithm Comparison Matrix
            </div>
            <p className="text-xs" style={{ color: "rgba(255,255,255,0.4)" }}>
              Side-by-side analysis of all three GC strategies
            </p>
          </div>
          <button onClick={onClose} className="btn-ghost p-2 rounded-full">
            <X size={16} />
          </button>
        </div>

        {/* 3 columns */}
        <div className="grid grid-cols-3 gap-4">
          {algos.map((key) => {
            const info = ALGORITHMS[key];
            const meta = ALGO_COLOR[key];
            const { color, Icon, bg, border } = meta;
            const result = lastGcResults?.[key];

            return (
              <motion.div
                key={key}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: algos.indexOf(key) * 0.1 }}
                className="rounded-2xl p-4 flex flex-col gap-3"
                style={{ background: bg, border: `1px solid ${border}` }}
              >
                {/* Title */}
                <div className="flex items-center gap-2">
                  <Icon size={14} style={{ color }} />
                  <span className="text-xs font-bold" style={{ color, fontFamily: "Orbitron, sans-serif", fontSize: "0.6rem" }}>
                    {info.label}
                  </span>
                </div>

                {/* Mini heap */}
                <MiniHeap color={color} nodes={5} collected={result?.collected ?? 1} />

                {/* Complexity */}
                <div className="text-[10px] rounded-lg p-2"
                  style={{ background: "rgba(0,0,0,0.3)", color: "rgba(200,220,255,0.7)" }}>
                  <div style={{ color, fontFamily: "Orbitron, sans-serif", fontSize: "8px", marginBottom: "4px" }}>COMPLEXITY</div>
                  <div>⏱ {info.complexity.time}</div>
                  <div>💾 {info.complexity.space}</div>
                </div>

                {/* Last run result */}
                {result ? (
                  <div className="text-[10px] rounded-lg p-2 space-y-1"
                    style={{ background: "rgba(57,255,20,0.06)", border: "1px solid rgba(57,255,20,0.2)" }}>
                    <div style={{ color: "#39ff14", fontFamily: "Orbitron, sans-serif", fontSize: "8px" }}>LAST RUN</div>
                    <div style={{ color: "rgba(200,240,200,0.8)" }}>Collected: <strong style={{ color: "#39ff14" }}>{result.collected}</strong></div>
                    <div style={{ color: "rgba(200,240,200,0.8)" }}>Time: <strong style={{ color: "#ffb700" }}>{result.timeMs}ms</strong></div>
                    <div style={{ color: "rgba(200,240,200,0.8)" }}>Type: {result.gcType}</div>
                  </div>
                ) : (
                  <div className="text-[10px] text-center py-2 rounded-lg"
                    style={{ background: "rgba(255,255,255,0.03)", color: "rgba(255,255,255,0.25)", border: "1px dashed rgba(255,255,255,0.1)" }}>
                    Not yet run in this session
                  </div>
                )}

                {/* Handles circular? */}
                <div className="flex items-center gap-1.5 text-[10px]"
                  style={{ color: key === "reference-counting" ? "#ff2d55" : "#39ff14" }}>
                  <Cpu size={9} />
                  {key === "reference-counting" ? "✕ Cannot detect circular refs" : "✓ Handles circular refs"}
                </div>

                {/* Pros summary */}
                <ul className="space-y-1">
                  {info.pros.slice(0, 2).map((p) => (
                    <li key={p} className="text-[10px]" style={{ color: "rgba(200,220,255,0.6)" }}>
                      + {p}
                    </li>
                  ))}
                </ul>
              </motion.div>
            );
          })}
        </div>

        <p className="mt-4 text-center text-[10px]" style={{ color: "rgba(255,255,255,0.3)" }}>
          Run each algorithm to populate "Last Run" metrics above
        </p>
      </motion.div>
    </motion.div>
  );
}
