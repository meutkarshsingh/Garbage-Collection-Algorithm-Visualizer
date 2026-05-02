import { motion, AnimatePresence } from "framer-motion";
import { X, ChevronRight, Circle } from "lucide-react";

const STEPS = [
  {
    title: "Step 1 — Allocate Objects",
    description: "Click 'Allocate Object' in the left panel to create memory objects in the heap. Each new object starts in the 'young' generation and is attached to the root set.",
    hint: "👈 Click 'Allocate Object' 3–4 times",
    color: "#00fff5",
  },
  {
    title: "Step 2 — Create References",
    description: "Select a 'From' and 'To' object in the Reference Targets section, then click 'Create Reference'. This builds a pointer graph showing how objects relate to each other.",
    hint: "👈 Select two objects and click 'Create Reference'",
    color: "#bf5fff",
  },
  {
    title: "Step 3 — Break Root References",
    description: "Set the source to 'Root Set → Object' and click 'Remove Reference'. This severs the root anchor — the object may become unreachable and eligible for garbage collection.",
    hint: "👈 Set source to Root Set, then Remove Reference",
    color: "#ffb700",
  },
  {
    title: "Step 4 — Identify Garbage",
    description: "Objects with no path from the root set turn red in the heap visualization. These are 'garbage' — allocated memory that can never be accessed again by the program.",
    hint: "🔴 Watch for red nodes in the center panel",
    color: "#ff2d55",
  },
  {
    title: "Step 5 — Run Garbage Collector",
    description: "Click 'Run Garbage Collector'. The selected algorithm sweeps the heap, reclaims unreachable objects (watch the sweep beam!), and frees memory. Check the AI Teacher for a full explanation.",
    hint: "👈 Click 'Run Garbage Collector'",
    color: "#39ff14",
  },
];

export default function TutorialOverlay({ step, onNext, onSkip }) {
  if (step === null || step === undefined) return null;
  const current = STEPS[step];
  if (!current) return null;

  return (
    <AnimatePresence>
      <motion.div
        key="tutorial-backdrop"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 z-40 flex items-end justify-center pb-8 px-4"
        style={{ pointerEvents: "none" }}
      >
        <motion.div
          initial={{ opacity: 0, y: 40, scale: 0.95 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 20 }}
          transition={{ type: "spring", stiffness: 280, damping: 22 }}
          className="glass-panel-bright w-full max-w-2xl p-5 relative overflow-hidden"
          style={{
            pointerEvents: "auto",
            border: `1px solid ${current.color}55`,
            boxShadow: `0 0 40px ${current.color}20`,
          }}
        >
          {/* Animated glowing border effect */}
          <motion.div
            className="absolute inset-0 pointer-events-none"
            animate={{ opacity: [0.3, 0.6, 0.3] }}
            transition={{ repeat: Infinity, duration: 2, ease: "easeInOut" }}
            style={{ boxShadow: `inset 0 0 20px ${current.color}40` }}
          />

          {/* Step dots */}
          <div className="flex items-center gap-2 mb-4">
            {STEPS.map((_, i) => (
              <motion.div
                key={i}
                className="h-1.5 rounded-full"
                animate={{
                  width: i === step ? 24 : 6,
                  y: i === step ? [0, -3, 0] : 0,
                  backgroundColor: i === step ? current.color : i < step ? "rgba(255,255,255,0.3)" : "rgba(255,255,255,0.1)",
                  boxShadow: i === step ? `0 0 8px ${current.color}` : "none",
                }}
                transition={{
                  y: { repeat: Infinity, duration: 1.5, ease: "easeInOut" },
                  default: { duration: 0.3 }
                }}
              />
            ))}
            <span className="ml-auto text-[9px]" style={{ color: "rgba(255,255,255,0.35)", fontFamily: "Orbitron,sans-serif" }}>
              {step + 1} / {STEPS.length}
            </span>
          </div>

          {/* Content */}
          <div className="flex items-start gap-4">
            <div
              className="rounded-full flex items-center justify-center flex-shrink-0"
              style={{ width: 40, height: 40, background: `${current.color}15`, border: `1px solid ${current.color}40` }}
            >
              <span className="font-bold text-sm" style={{ color: current.color, fontFamily: "Orbitron,sans-serif" }}>
                {step + 1}
              </span>
            </div>

            <div className="flex-1">
              <h3 className="font-bold mb-1.5" style={{ color: current.color, fontFamily: "Orbitron,sans-serif", fontSize: "0.75rem" }}>
                {current.title}
              </h3>
              <p className="text-xs leading-relaxed mb-2" style={{ color: "rgba(200,220,255,0.8)" }}>
                {current.description}
              </p>
              <div className="text-[10px] rounded-lg px-3 py-1.5 inline-block"
                style={{ background: `${current.color}10`, border: `1px solid ${current.color}30`, color: current.color }}>
                {current.hint}
              </div>
            </div>
          </div>

          {/* Buttons */}
          <div className="flex items-center justify-between mt-4">
            <button onClick={onSkip} className="btn-ghost text-[10px]">
              <X size={10} className="inline mr-1" />
              Skip Tutorial
            </button>
            <motion.button
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              onClick={onNext}
              className="btn-neon-cyan flex items-center gap-1.5 text-[10px]"
              style={{ background: `${current.color}15`, borderColor: `${current.color}55`, color: current.color }}
            >
              {step < STEPS.length - 1 ? "Next Step" : "Finish"}
              <ChevronRight size={11} />
            </motion.button>
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}
