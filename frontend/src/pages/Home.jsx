import { useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { GraduationCap, FlaskConical, Cpu } from "lucide-react";

import ParticleBackground from "../components/ParticleBackground";
import SimulationControlLab from "../components/SimulationControlLab";
import HeapVisualizer from "../components/HeapVisualizer";
import AITeacherPanel from "../components/AITeacherPanel";
import OperationTimeline from "../components/OperationTimeline";
import PerformanceMetrics from "../components/PerformanceMetrics";
import TutorialOverlay from "../components/TutorialOverlay";
import ComparePanel from "../components/ComparePanel";
import { SPEEDS } from "../utils/gcAlgorithms";

const EMPTY_STATE = {
  capacity: 48,
  objects: [],
  rootRefs: [],
  history: [],
  alerts: [],
  circularReferences: [],
  lastGc: null,
  metrics: { allocatedCount: 0, collectedCount: 0, currentObjects: 0, memoryUsagePercent: 0, lastGcTimeMs: 0 },
};

const PHASE_FOR_ACTION = {
  allocate: "ALLOCATING",
  "create-reference": "LINKING",
  "remove-reference": "LINKING",
  "run-gc": "GC RUNNING",
  reset: "IDLE",
  "load-sample": "ALLOCATING",
};

// Auto-demo sequence
const DEMO_STEPS = ["allocate", "allocate", "allocate", "create-reference", "create-reference", "remove-reference", "run-gc"];

export default function Home() {
  const [state, setState] = useState(EMPTY_STATE);
  const [algorithm, setAlgorithm] = useState("reference-counting");
  const [gcType, setGcType] = useState("minor");
  const [speed, setSpeed] = useState("medium");
  const [referenceState, setReferenceState] = useState({ fromId: "", toId: "", fromRoot: false });
  const [highlightedIds, setHighlightedIds] = useState([]);
  const [toasts, setToasts] = useState([]);
  const [phase, setPhase] = useState("IDLE");
  const [sweepActive, setSweepActive] = useState(false);
  const [autoDemo, setAutoDemo] = useState(false);
  const [compareMode, setCompareMode] = useState(false);
  const [tutorialStep, setTutorialStep] = useState(null);
  const [lastGcResults, setLastGcResults] = useState({});
  const demoTimerRef = useRef(null);
  const demoStepRef = useRef(0);
  const phaseTimerRef = useRef(null);

  const objectIds = useMemo(() => state.objects.map((o) => o.id), [state.objects]);

  // Initial load
  useEffect(() => {
    fetch("/api/metrics")
      .then((r) => r.json())
      .then((p) => setState(p.data ?? EMPTY_STATE))
      .catch(() => {});
  }, []);

  // Sync reference dropdowns when objects change
  useEffect(() => {
    if (!objectIds.length) return;
    setReferenceState((prev) => ({
      ...prev,
      fromId: objectIds.includes(prev.fromId) ? prev.fromId : objectIds[0],
      toId: objectIds.includes(prev.toId) ? prev.toId : objectIds[Math.min(1, objectIds.length - 1)],
    }));
  }, [objectIds]);

  // Toast from alerts
  useEffect(() => {
    if (!state.alerts?.length) return;
    const items = state.alerts.map((a) => ({ ...a, id: crypto.randomUUID() }));
    setToasts((p) => [...items, ...p].slice(0, 5));
  }, [state.alerts]);

  // Auto-dismiss toasts
  useEffect(() => {
    if (!toasts.length) return;
    const t = setTimeout(() => setToasts((p) => p.slice(0, -1)), 3200);
    return () => clearTimeout(t);
  }, [toasts]);

  // Phase auto-reset to IDLE
  const setPhaseTemp = (p) => {
    setPhase(p);
    clearTimeout(phaseTimerRef.current);
    if (p !== "IDLE") {
      phaseTimerRef.current = setTimeout(() => setPhase("IDLE"), 3000);
    }
  };

  // GC step-through animation
  const playSteps = async (gc) => {
    const sequence = [...(gc?.traversal ?? []), ...(gc?.swept ?? [])];
    const delay = SPEEDS[speed];
    for (const id of sequence) {
      setHighlightedIds([id]);
      await new Promise((r) => setTimeout(r, delay));
    }
    setHighlightedIds([]);
  };

  const runAction = async (action, payload = {}) => {
    setPhaseTemp(PHASE_FOR_ACTION[action] ?? "IDLE");

    if (action === "reset") {
      const res = await fetch("/api/reset", { method: "POST" });
      const result = await res.json();
      setState(result.data ?? EMPTY_STATE);
      setHighlightedIds([]);
      setPhase("IDLE");
      return;
    }

    const endpointPayload = {
      action,
      payload:
        action === "run-gc"
          ? { algorithm, gcType }
          : action === "create-reference" || action === "remove-reference"
          ? payload.fromRoot
            ? { fromRoot: true, toId: payload.toId }
            : { fromId: payload.fromId, toId: payload.toId }
          : payload,
    };

    const res = await fetch("/api/simulate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(endpointPayload),
    });
    const result = await res.json();
    const nextState = result.data ?? EMPTY_STATE;
    setState(nextState);

    if (action === "run-gc") {
      // Trigger sweep beam for mark-sweep
      if (algorithm === "mark-sweep") setSweepActive(true);

      // Store GC result for compare panel
      if (nextState.lastGc) {
        setLastGcResults((p) => ({ ...p, [algorithm]: nextState.lastGc }));
      }

      // Detect if any garbage was cleaned
      const collected = nextState.lastGc?.collected ?? 0;
      setPhaseTemp(collected > 0 ? "MEMORY RECLAIMED" : "IDLE");

      await playSteps(nextState.lastGc);
    }

    // Detect unreachable objects
    if (action !== "run-gc" && nextState.objects?.some((o) => o.status === "garbage")) {
      setPhaseTemp("UNREACHABLE FOUND");
    }
  };

  // Auto Demo mode
  useEffect(() => {
    if (!autoDemo) { clearInterval(demoTimerRef.current); return; }
    demoStepRef.current = 0;
    const tick = async () => {
      const step = DEMO_STEPS[demoStepRef.current % DEMO_STEPS.length];
      await runAction(step, referenceState);
      demoStepRef.current++;
    };
    tick();
    demoTimerRef.current = setInterval(tick, SPEEDS[speed] + 1200);
    return () => clearInterval(demoTimerRef.current);
  }, [autoDemo, speed]);

  return (
    <div className="relative min-h-screen" style={{ fontFamily: "Manrope, sans-serif" }}>
      <ParticleBackground />

      <div className="relative z-10 flex flex-col min-h-screen px-3 py-3 gap-3">
        {/* ── HEADER ─────────────────────────────────────────── */}
        <header className="glass-panel px-5 py-3 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="rounded-xl p-2" style={{ background: "rgba(0,255,245,0.1)", border: "1px solid rgba(0,255,245,0.3)" }}>
              <FlaskConical size={18} style={{ color: "#00fff5" }} />
            </div>
            <div>
              <h1 style={{
                fontFamily: "Orbitron, sans-serif",
                fontSize: "1rem",
                fontWeight: 700,
                color: "#00fff5",
                letterSpacing: "0.05em",
                lineHeight: 1.2,
              }}>
                GC Algorithm Visualizer
              </h1>
              <p className="text-[10px]" style={{ color: "rgba(200,220,255,0.5)" }}>
                Futuristic Memory Laboratory · OS Education Platform
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              className="btn-ghost flex items-center gap-1.5 text-[10px]"
              onClick={() => runAction("load-sample")}
            >
              <Cpu size={11} />
              Load Sample
            </button>
            <button
              className="btn-neon-cyan flex items-center gap-1.5 text-[10px]"
              onClick={() => setTutorialStep(tutorialStep === null ? 0 : null)}
            >
              <GraduationCap size={11} />
              {tutorialStep === null ? "Start Tutorial" : "Stop Tutorial"}
            </button>
          </div>
        </header>

        {/* ── 3-COLUMN MAIN ─────────────────────────────────── */}
        <div className="flex-1 grid gap-3 min-h-0"
          style={{ gridTemplateColumns: "272px 1fr 300px", gridTemplateRows: "1fr" }}>

          {/* LEFT — Control Lab */}
          <SimulationControlLab
            algorithm={algorithm} setAlgorithm={setAlgorithm}
            gcType={gcType} setGcType={setGcType}
            speed={speed} setSpeed={setSpeed}
            referenceState={referenceState} setReferenceState={setReferenceState}
            objectIds={objectIds}
            runAction={runAction}
            autoDemo={autoDemo} setAutoDemo={setAutoDemo}
            onCompare={() => setCompareMode(true)}
          />

          {/* CENTER — Heap Visualizer */}
          <HeapVisualizer
            objects={state.objects}
            rootRefs={state.rootRefs}
            highlightedIds={highlightedIds}
            circularReferences={state.circularReferences}
            phase={phase}
            sweepActive={sweepActive}
            onSweepDone={() => setSweepActive(false)}
          />

          {/* RIGHT — AI Teacher */}
          <AITeacherPanel
            history={state.history}
            algorithm={algorithm}
            circularReferences={state.circularReferences}
            lastGc={state.lastGc}
          />
        </div>

        {/* ── BOTTOM BAR ─────────────────────────────────────── */}
        <div className="grid gap-3" style={{ gridTemplateColumns: "1fr 1fr" }}>
          <OperationTimeline history={state.history} />
          <PerformanceMetrics metrics={state.metrics} circularReferences={state.circularReferences} />
        </div>
      </div>

      {/* ── TOASTS ─────────────────────────────────────────── */}
      <div className="fixed right-4 top-4 z-50 space-y-2 max-w-xs">
        <AnimatePresence>
          {toasts.map((toast) => (
            <motion.div
              key={toast.id}
              initial={{ opacity: 0, x: 30 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 30 }}
              className="rounded-xl px-4 py-3 text-xs backdrop-blur-xl"
              style={{
                background: toast.type === "error"
                  ? "rgba(127,29,29,0.9)"
                  : toast.code === "MEMORY_FULL"
                  ? "rgba(120,53,15,0.9)"
                  : "rgba(5,15,35,0.95)",
                border: toast.type === "error"
                  ? "1px solid rgba(255,45,85,0.5)"
                  : toast.code === "MEMORY_FULL"
                  ? "1px solid rgba(255,183,0,0.5)"
                  : "1px solid rgba(0,255,245,0.35)",
                color: toast.type === "error" ? "#fca5a5"
                  : toast.code === "MEMORY_FULL" ? "#fde68a"
                  : "#a5f3fc",
              }}
            >
              {toast.message}
            </motion.div>
          ))}
        </AnimatePresence>
      </div>

      {/* ── TUTORIAL ─────────────────────────────────────────── */}
      <TutorialOverlay
        step={tutorialStep}
        onNext={() => {
          if (tutorialStep >= 4) setTutorialStep(null);
          else setTutorialStep((s) => s + 1);
        }}
        onSkip={() => setTutorialStep(null)}
      />

      {/* ── COMPARE PANEL ─────────────────────────────────────── */}
      <AnimatePresence>
        {compareMode && (
          <ComparePanel
            onClose={() => setCompareMode(false)}
            lastGcResults={lastGcResults}
          />
        )}
      </AnimatePresence>
    </div>
  );
}
