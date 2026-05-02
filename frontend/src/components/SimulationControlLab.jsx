import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Hash, Layers, ScanSearch, Plus, Link, Unlink, Play, RotateCcw,
         Zap, AlertTriangle, GitCompare, ChevronDown } from "lucide-react";
import { ALGORITHMS } from "../utils/gcAlgorithms";

const ICON_MAP = { Hash, ScanSearch, Layers };

const COLOR_MAP = {
  cyan:   { active: "active-cyan",   btn: "btn-neon-cyan",   text: "text-[#00fff5]", dot: "#00fff5" },
  green:  { active: "active-green",  btn: "btn-neon-green",  text: "text-[#39ff14]", dot: "#39ff14" },
  purple: { active: "active-purple", btn: "btn-neon-purple", text: "text-[#bf5fff]", dot: "#bf5fff" },
};

export default function SimulationControlLab({
  algorithm, setAlgorithm,
  gcType, setGcType,
  speed, setSpeed,
  referenceState, setReferenceState,
  objectIds,
  runAction,
  autoDemo, setAutoDemo,
  onCompare,
}) {
  const disableRef = objectIds.length < 2;

  return (
    <aside className="flex flex-col gap-3 h-full overflow-y-auto pr-1">
      {/* Header */}
      <div className="glass-panel p-4">
        <div className="panel-header mb-3">Simulation Control Lab</div>

        {/* Algorithm Cards */}
        <div className="flex flex-col gap-2">
          {Object.entries(ALGORITHMS).map(([key, info]) => {
            const Icon = ICON_MAP[info.icon] ?? Hash;
            const colors = COLOR_MAP[info.color];
            const isActive = algorithm === key;
            return (
              <motion.button
                key={key}
                type="button"
                whileHover={{ scale: 1.01, y: -4 }}
                whileTap={{ scale: 0.98 }}
                onClick={() => setAlgorithm(key)}
                className={`algo-card text-left relative overflow-hidden ${isActive ? colors.active : ""}`}
              >
                <div className="flex items-center gap-2 mb-1">
                  <Icon
                    size={13}
                    style={{ color: isActive ? colors.dot : "rgba(255,255,255,0.4)" }}
                  />
                  <span
                    className="font-display text-xs font-bold tracking-wide"
                    style={{
                      fontFamily: "Orbitron, sans-serif",
                      fontSize: "0.6rem",
                      color: isActive ? colors.dot : "rgba(255,255,255,0.8)",
                    }}
                  >
                    {info.label}
                  </span>
                  {isActive && (
                    <span
                      className="ml-auto rounded-full px-2 py-0.5 text-[9px] font-bold"
                      style={{
                        background: `${colors.dot}22`,
                        color: colors.dot,
                        border: `1px solid ${colors.dot}55`,
                      }}
                    >
                      ACTIVE
                    </span>
                  )}
                </div>
                <p className="text-[10px] leading-relaxed" style={{ color: "rgba(200,220,255,0.5)" }}>
                  {info.description}
                </p>
              </motion.button>
            );
          })}
        </div>

        {/* Generational gc type */}
        <AnimatePresence>
          {algorithm === "generational" && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: "auto" }}
              exit={{ opacity: 0, height: 0 }}
              className="mt-3 overflow-hidden"
            >
              <label className="control-label mb-1">GC Cycle Type</label>
              <select
                value={gcType}
                onChange={(e) => setGcType(e.target.value)}
                className="neon-select w-full"
              >
                <option value="minor">Minor GC (young gen)</option>
                <option value="major">Major GC (all gens)</option>
              </select>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Reference controls */}
      <div className="glass-panel p-4">
        <div className="panel-header mb-3">Reference Targets</div>
        <div className="grid grid-cols-2 gap-2 mb-2">
          <div>
            <label className="control-label mb-1">FROM</label>
            <select
              value={referenceState.fromId}
              onChange={(e) => setReferenceState((p) => ({ ...p, fromId: e.target.value }))}
              className="neon-select w-full"
              disabled={disableRef}
            >
              {objectIds.map((id) => <option key={id} value={id}>{id}</option>)}
            </select>
          </div>
          <div>
            <label className="control-label mb-1">TO</label>
            <select
              value={referenceState.toId}
              onChange={(e) => setReferenceState((p) => ({ ...p, toId: e.target.value }))}
              className="neon-select w-full"
              disabled={disableRef}
            >
              {objectIds.map((id) => <option key={id} value={id}>{id}</option>)}
            </select>
          </div>
        </div>
        <div>
          <label className="control-label mb-1">SOURCE</label>
          <select
            value={referenceState.fromRoot ? "root" : "object"}
            onChange={(e) => setReferenceState((p) => ({ ...p, fromRoot: e.target.value === "root" }))}
            className="neon-select w-full"
          >
            <option value="object">Object → Object</option>
            <option value="root">Root Set → Object</option>
          </select>
        </div>
      </div>

      {/* Action Buttons */}
      <div className="glass-panel p-4 flex flex-col gap-2">
        <div className="panel-header mb-2">Actions</div>

        <ActionBtn
          icon={<Plus size={13} />}
          label="Allocate Object"
          cls="btn-neon-cyan"
          onClick={() => runAction("allocate")}
        />
        <ActionBtn
          icon={<Link size={13} />}
          label="Create Reference"
          cls="btn-neon-cyan"
          disabled={disableRef}
          onClick={() => runAction("create-reference", referenceState)}
        />
        <ActionBtn
          icon={<Unlink size={13} />}
          label="Remove Reference"
          cls="btn-ghost"
          disabled={disableRef}
          onClick={() => runAction("remove-reference", referenceState)}
        />
        <ActionBtn
          icon={<Play size={13} />}
          label="Run Garbage Collector"
          cls="btn-neon-green"
          onClick={() => runAction("run-gc")}
        />
        <ActionBtn
          icon={<RotateCcw size={13} />}
          label="Reset Simulation"
          cls="btn-neon-red"
          onClick={() => runAction("reset")}
        />
      </div>

      {/* Speed slider */}
      <div className="glass-panel p-4">
        <div className="panel-header mb-3">Animation Speed</div>
        <input
          type="range"
          min={1}
          max={3}
          value={speed === "slow" ? 1 : speed === "medium" ? 2 : 3}
          onChange={(e) => {
            const v = Number(e.target.value);
            setSpeed(v === 1 ? "slow" : v === 2 ? "medium" : "fast");
          }}
          className="neon-range"
        />
        <div className="flex justify-between text-[10px] mt-1" style={{ color: "rgba(255,255,255,0.4)" }}>
          <span>Slow</span><span>Medium</span><span>Fast</span>
        </div>
      </div>

      {/* Special modes */}
      <div className="glass-panel p-4 flex flex-col gap-2">
        <div className="panel-header mb-2">Special Modes</div>

        <motion.button
          whileHover={{ scale: 1.05, y: -2, filter: "brightness(1.2)" }}
          whileTap={{ scale: 0.95 }}
          onClick={() => setAutoDemo((p) => !p)}
          className={`w-full flex items-center gap-2 ${autoDemo ? "btn-neon-amber" : "btn-ghost"}`}
          style={{ justifyContent: "center" }}
        >
          <Zap size={13} />
          <span>{autoDemo ? "Stop Auto Demo" : "Auto Demo Mode"}</span>
          {autoDemo && (
            <span className="ml-auto h-2 w-2 rounded-full bg-[#ffb700] animate-pulse" />
          )}
        </motion.button>

        <motion.button
          whileHover={{ scale: 1.05, y: -2, filter: "brightness(1.2)" }}
          whileTap={{ scale: 0.95 }}
          onClick={() => runAction("load-sample")}
          className="w-full btn-neon-purple flex items-center gap-2"
          style={{ justifyContent: "center" }}
        >
          <AlertTriangle size={13} />
          Circular Leak Scenario
        </motion.button>

        <motion.button
          whileHover={{ scale: 1.05, y: -2, filter: "brightness(1.2)" }}
          whileTap={{ scale: 0.95 }}
          onClick={onCompare}
          className="w-full btn-ghost flex items-center gap-2"
          style={{ justifyContent: "center" }}
        >
          <GitCompare size={13} />
          Compare All Algorithms
        </motion.button>
      </div>
    </aside>
  );
}

function ActionBtn({ icon, label, cls, disabled, onClick }) {
  const [clicked, setClicked] = useState(false);
  return (
    <motion.button
      whileHover={disabled ? {} : { scale: 1.05, y: -2, filter: "brightness(1.2)" }}
      whileTap={disabled ? {} : { scale: 0.95 }}
      className={`w-full flex items-center gap-2 relative overflow-hidden ${cls}`}
      disabled={disabled}
      onClick={(e) => {
        setClicked(true);
        setTimeout(() => setClicked(false), 300);
        onClick(e);
      }}
      style={{ justifyContent: "center" }}
    >
      <AnimatePresence>
        {clicked && (
          <motion.span
            initial={{ opacity: 0.5, scale: 0 }}
            animate={{ opacity: 0, scale: 2 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.4 }}
            className="absolute inset-0 bg-white/30 rounded-lg pointer-events-none"
          />
        )}
      </AnimatePresence>
      {icon}
      {label}
    </motion.button>
  );
}
