import { AnimatePresence, motion } from "framer-motion";
import { Clock, Cpu, Link, Plus, RotateCcw, AlertTriangle } from "lucide-react";

const ACTION_STYLES = {
  allocate:  { color: "#00fff5", border: "#00fff5", Icon: Plus },
  reference: { color: "#bf5fff", border: "#bf5fff", Icon: Link },
  gc:        { color: "#39ff14", border: "#39ff14", Icon: Cpu },
  reset:     { color: "rgba(255,255,255,0.4)", border: "rgba(255,255,255,0.2)", Icon: RotateCcw },
  warning:   { color: "#ffb700", border: "#ffb700", Icon: AlertTriangle },
};

function getStyle(action) {
  return ACTION_STYLES[action] ?? ACTION_STYLES.reference;
}

export default function OperationTimeline({ history }) {
  return (
    <div className="glass-panel p-4 flex flex-col h-full">
      <div className="panel-header mb-3">
        <Clock size={12} />
        Operation Timeline
      </div>

      <div className="flex-1 overflow-y-auto space-y-2 pr-1" style={{ maxHeight: "240px" }}>
        <AnimatePresence initial={false}>
          {history.length === 0 && (
            <motion.p
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="text-xs text-center py-4"
              style={{ color: "rgba(255,255,255,0.25)" }}
            >
              No operations yet. Start the simulation.
            </motion.p>
          )}
          {history.map((item) => {
            const { color, border, Icon } = getStyle(item.action);
            return (
              <motion.div
                key={item.id}
                layout
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: 20 }}
                transition={{ duration: 0.25 }}
                className="timeline-entry"
                style={{ borderLeftColor: border }}
              >
                <div className="flex items-center gap-2">
                  <Icon size={10} style={{ color, flexShrink: 0 }} />
                  <span
                    className="text-[9px] uppercase tracking-widest font-bold"
                    style={{ color, fontFamily: "Orbitron, sans-serif" }}
                  >
                    {item.action}
                  </span>
                  <span
                    className="ml-auto text-[9px] font-mono"
                    style={{ color: "rgba(255,255,255,0.3)" }}
                  >
                    {new Date(item.timestamp).toLocaleTimeString()}
                  </span>
                </div>
                <div
                  className="mt-1 text-[10px] leading-relaxed"
                  style={{ color: "rgba(200,220,255,0.65)" }}
                >
                  {item.detail}
                </div>
              </motion.div>
            );
          })}
        </AnimatePresence>
      </div>
    </div>
  );
}
