import { motion, AnimatePresence } from "framer-motion";
import { Trash, AlertTriangle, AlertCircle } from "lucide-react";

export default function GarbageQueuePanel({ objects }) {
  const garbageObjects = objects.filter((o) => o.status === "garbage");

  return (
    <aside className="glass-panel p-4 flex flex-col h-full overflow-hidden">
      <div className="panel-header mb-3 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Trash size={12} style={{ color: "#ff2d55" }} />
          <span style={{ color: "#ff2d55" }}>Pending Garbage</span>
        </div>
        <span className="text-[9px] px-2 py-0.5 rounded-full" style={{ background: "rgba(255,45,85,0.15)", color: "#ff2d55", border: "1px solid rgba(255,45,85,0.4)" }}>
          {garbageObjects.length} waiting
        </span>
      </div>

      <div className="flex-1 overflow-y-auto space-y-2 pr-1">
        <AnimatePresence mode="popLayout">
          {garbageObjects.length === 0 ? (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="flex flex-col items-center justify-center h-full text-center p-4 opacity-50"
            >
              <AlertCircle size={24} style={{ color: "rgba(255,255,255,0.2)" }} className="mb-2" />
              <p className="text-[10px]" style={{ color: "rgba(255,255,255,0.4)" }}>
                No pending garbage.<br />All memory is reachable.
              </p>
            </motion.div>
          ) : (
            garbageObjects.map((obj) => (
              <motion.div
                key={obj.id}
                layout
                initial={{ opacity: 0, x: 20, scale: 0.95 }}
                animate={{ opacity: 1, x: 0, scale: 1 }}
                exit={{ opacity: 0, x: -20, scale: 0.95 }}
                className="rounded-lg px-3 py-2 flex items-center gap-3 relative overflow-hidden"
                style={{
                  background: "rgba(255,45,85,0.08)",
                  border: "1px solid rgba(255,45,85,0.3)",
                }}
              >
                {/* Warning blinker */}
                <motion.div
                  className="w-1.5 h-1.5 rounded-full bg-[#ff2d55]"
                  animate={{ opacity: [1, 0.3, 1] }}
                  transition={{ repeat: Infinity, duration: 1.2, ease: "easeInOut" }}
                  style={{ boxShadow: "0 0 8px #ff2d55" }}
                />
                
                <div className="flex-1">
                  <div className="font-bold text-[11px] font-mono tracking-wider" style={{ color: "#ff2d55" }}>
                    {obj.id}
                  </div>
                  <div className="text-[9px] flex items-center gap-1 mt-0.5" style={{ color: "rgba(255,160,170,0.8)" }}>
                    <AlertTriangle size={8} /> Unreachable
                  </div>
                </div>
                
                <div className="text-[9px] text-right" style={{ color: "rgba(255,255,255,0.4)" }}>
                  <div>Refs: {obj.refCount}</div>
                  <div>Age: {obj.age}</div>
                </div>
              </motion.div>
            ))
          )}
        </AnimatePresence>
      </div>
    </aside>
  );
}
