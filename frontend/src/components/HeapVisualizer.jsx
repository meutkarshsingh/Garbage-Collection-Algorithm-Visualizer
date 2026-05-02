import { useMemo, useRef, useState, useEffect, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import * as d3 from "d3";

const W = 760, H = 460;

const STATUS_META = {
  active:    { fill: "url(#grad-active)",    stroke: "#22c55e", glow: "#22c55e",  ringAnim: "svg-pulse-green" },
  candidate: { fill: "url(#grad-candidate)", stroke: "#f59e0b", glow: "#f59e0b",  ringAnim: "svg-blink-amber" },
  garbage:   { fill: "url(#grad-garbage)",   stroke: "#ef4444", glow: "#ef4444",  ringAnim: "svg-shake-red" },
};

const PHASE_META = {
  IDLE:               { label: "IDLE",               color: "#00fff5", bg: "rgba(0,255,245,0.08)",   bd: "rgba(0,255,245,0.25)" },
  ALLOCATING:         { label: "ALLOCATING",          color: "#00fff5", bg: "rgba(0,255,245,0.12)",  bd: "rgba(0,255,245,0.5)" },
  LINKING:            { label: "LINKING",             color: "#bf5fff", bg: "rgba(191,95,255,0.12)", bd: "rgba(191,95,255,0.5)" },
  "GC RUNNING":       { label: "GC RUNNING",          color: "#39ff14", bg: "rgba(57,255,20,0.12)",  bd: "rgba(57,255,20,0.5)" },
  "MEMORY RECLAIMED": { label: "MEMORY RECLAIMED",    color: "#39ff14", bg: "rgba(57,255,20,0.08)",  bd: "rgba(57,255,20,0.4)" },
  "UNREACHABLE FOUND":{ label: "UNREACHABLE FOUND",   color: "#ffb700", bg: "rgba(255,183,0,0.12)",  bd: "rgba(255,183,0,0.5)" },
};

function DissolveEffect({ x, y }) {
  const count = 12;
  return (
    <>
      {Array.from({ length: count }, (_, i) => {
        const angle = (i / count) * Math.PI * 2;
        const dist = 35 + Math.random() * 25;
        return (
          <motion.circle key={i} cx={x} cy={y} r={2 + Math.random() * 4}
            fill="#ef4444"
            initial={{ opacity: 1, scale: 1 }}
            animate={{ cx: x + Math.cos(angle) * dist, cy: y + Math.sin(angle) * dist, opacity: 0, scale: 0 }}
            transition={{ duration: 0.8, ease: "easeOut", delay: Math.random() * 0.1 }}
          />
        );
      })}
      <motion.circle cx={x} cy={y} r={20} fill="none" stroke="#ef4444" strokeWidth={3}
        initial={{ r: 20, opacity: 1 }}
        animate={{ r: 60, opacity: 0 }}
        transition={{ duration: 0.6, ease: "easeOut" }}
      />
    </>
  );
}

export default function HeapVisualizer({ objects, rootRefs, highlightedIds, circularReferences, phase, sweepActive, onSweepDone }) {
  const [tooltip, setTooltip] = useState(null);
  const [pan, setPan] = useState({ x: 0, y: 0, scale: 1 });
  const [dissolveParticles, setDissolveParticles] = useState([]);
  const isDragging = useRef(false);
  const dragStart = useRef({ x: 0, y: 0, tx: 0, ty: 0 });
  const positionsRef = useRef({});
  const prevIds = useRef(new Set(objects.map((o) => o.id)));

  const circleSet = useMemo(() => {
    const s = new Set();
    circularReferences?.forEach((c) => c.forEach((id) => s.add(id)));
    return s;
  }, [circularReferences]);

  const { nodes, links } = useMemo(() => {
    const baseNodes = objects.map((o) => ({ ...o }));
    const linkData = [];
    objects.forEach((obj) => {
      obj.refs.forEach((tid) => {
        if (objects.find((o) => o.id === tid))
          linkData.push({ source: obj.id, target: tid, kind: "object" });
      });
    });
    rootRefs.forEach((id) => {
      if (objects.find((o) => o.id === id))
        linkData.push({ source: "ROOT", target: id, kind: "root" });
    });

    const rootNode = { id: "ROOT", isRoot: true, fx: 64, fy: H / 2 };
    const simNodes = [rootNode, ...baseNodes.map((o) => {
      const prev = positionsRef.current[o.id];
      return { id: o.id, x: prev?.x, y: prev?.y };
    })];

    const sim = d3.forceSimulation(simNodes)
      .force("charge", d3.forceManyBody().strength(-200))
      .force("center", d3.forceCenter(W / 2, H / 2))
      .force("collide", d3.forceCollide().radius(60))
      .force("link", d3.forceLink(linkData.map((l) => ({ ...l }))).id((d) => d.id).distance(140).strength(0.4))
      .stop();
    for (let i = 0; i < 160; i++) sim.tick();

    const posMap = new Map(simNodes.map((n) => [n.id, n]));
    simNodes.forEach((n) => { if (!n.isRoot) positionsRef.current[n.id] = { x: n.x, y: n.y }; });

    const positionedNodes = baseNodes.map((obj) => ({
      ...obj,
      x: posMap.get(obj.id)?.x ?? Math.random() * W,
      y: posMap.get(obj.id)?.y ?? Math.random() * H,
    }));

    const positionedLinks = linkData.map((l) => ({
      ...l,
      sx: posMap.get(l.source)?.x ?? 64,
      sy: posMap.get(l.source)?.y ?? H / 2,
      tx: posMap.get(l.target)?.x ?? W / 2,
      ty: posMap.get(l.target)?.y ?? H / 2,
    })).filter((l) => l.sx != null && l.tx != null);

    return { nodes: positionedNodes, links: positionedLinks };
  }, [objects, rootRefs]);

  // Dissolve detection
  useEffect(() => {
    const curr = new Set(objects.map((o) => o.id));
    const collected = [...prevIds.current].filter((id) => !curr.has(id));
    if (collected.length > 0) {
      const ps = collected.map((id) => ({
        id, key: `${id}-${Date.now()}-${Math.random()}`,
        x: positionsRef.current[id]?.x ?? W / 2,
        y: positionsRef.current[id]?.y ?? H / 2,
      }));
      setDissolveParticles((p) => [...p, ...ps]);
      setTimeout(() => setDissolveParticles((p) => p.filter((d) => !collected.includes(d.id))), 750);
      collected.forEach((id) => { delete positionsRef.current[id]; });
    }
    prevIds.current = curr;
  }, [objects]);

  const onWheel = useCallback((e) => {
    e.preventDefault();
    const delta = e.deltaY > 0 ? 0.9 : 1.1;
    setPan((t) => ({ ...t, scale: Math.min(2.5, Math.max(0.35, t.scale * delta)) }));
  }, []);

  const onMouseDown = useCallback((e) => {
    isDragging.current = true;
    dragStart.current = { x: e.clientX, y: e.clientY, tx: pan.x, ty: pan.y };
  }, [pan]);

  const onMouseMove = useCallback((e) => {
    if (!isDragging.current) return;
    setPan((t) => ({
      ...t,
      x: dragStart.current.tx + (e.clientX - dragStart.current.x),
      y: dragStart.current.ty + (e.clientY - dragStart.current.y),
    }));
  }, []);

  const onMouseUp = useCallback(() => { isDragging.current = false; }, []);
  const pm = PHASE_META[phase] ?? PHASE_META.IDLE;

  return (
    <div className="glass-panel-bright flex flex-col h-full relative overflow-hidden">
      {/* Phase banner */}
      <div className="absolute top-3 left-0 right-0 flex justify-center z-10 pointer-events-none">
        <AnimatePresence mode="wait">
          <motion.div key={phase}
            initial={{ opacity: 0, y: -8, scale: 0.9 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.25 }}
            className="phase-badge"
            style={{ background: pm.bg, border: `1px solid ${pm.bd}`, color: pm.color }}
          >
            <span className="h-1.5 w-1.5 rounded-full animate-pulse" style={{ background: pm.color }} />
            {pm.label}
          </motion.div>
        </AnimatePresence>
      </div>

      {/* Header */}
      <div className="px-4 pt-3 pb-0 flex items-center justify-between">
        <div className="panel-header">Live Heap Memory</div>
        <span className="text-[9px] font-mono" style={{ color: "rgba(255,255,255,0.25)" }}>
          Scroll=zoom · Drag=pan · Hover=inspect
        </span>
      </div>

      {/* SVG */}
      <div className="flex-1 relative cursor-grab active:cursor-grabbing" style={{ minHeight: 0 }}>
        <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-full"
          onWheel={onWheel} onMouseDown={onMouseDown} onMouseMove={onMouseMove}
          onMouseUp={onMouseUp} onMouseLeave={onMouseUp}
          style={{ userSelect: "none" }}
        >
          <defs>
            {[["glow-cyan","#22d3ee"],["glow-green","#22c55e"],["glow-amber","#f59e0b"],["glow-red","#ef4444"],["glow-purple","#a855f7"]].map(([id]) => (
              <filter key={id} id={id} x="-60%" y="-60%" width="220%" height="220%">
                <feGaussianBlur stdDeviation="5" result="blur" />
                <feMerge><feMergeNode in="blur" /><feMergeNode in="SourceGraphic" /></feMerge>
              </filter>
            ))}
            <radialGradient id="grad-root" cx="50%" cy="30%" r="70%">
              <stop offset="0%" stopColor="#22d3ee" stopOpacity="0.9" />
              <stop offset="100%" stopColor="#0c4a6e" stopOpacity="0.95" />
            </radialGradient>
            <radialGradient id="grad-active" cx="50%" cy="30%" r="70%">
              <stop offset="0%" stopColor="#4ade80" stopOpacity="0.9" />
              <stop offset="100%" stopColor="#14532d" stopOpacity="0.95" />
            </radialGradient>
            <radialGradient id="grad-candidate" cx="50%" cy="30%" r="70%">
              <stop offset="0%" stopColor="#fcd34d" stopOpacity="0.9" />
              <stop offset="100%" stopColor="#78350f" stopOpacity="0.95" />
            </radialGradient>
            <radialGradient id="grad-garbage" cx="50%" cy="30%" r="70%">
              <stop offset="0%" stopColor="#f87171" stopOpacity="0.9" />
              <stop offset="100%" stopColor="#7f1d1d" stopOpacity="0.95" />
            </radialGradient>
            {["root","obj","circular"].map((k) => (
              <marker key={k} id={`arrow-${k}`} markerWidth="8" markerHeight="8" refX="7" refY="4" orient="auto">
                <path d="M0,0 L8,4 L0,8 z"
                  fill={k === "root" ? "#22d3ee" : k === "circular" ? "#a855f7" : "#64748b"}
                  opacity={k === "obj" ? 0.6 : 0.9} />
              </marker>
            ))}
            <pattern id="dots-grid" width="40" height="40" patternUnits="userSpaceOnUse">
              <circle cx="20" cy="20" r="0.8" fill="rgba(0,255,245,0.07)" />
            </pattern>
          </defs>

          <rect width={W} height={H} fill="url(#dots-grid)" />

          <g transform={`translate(${pan.x},${pan.y}) scale(${pan.scale})`}>
            {/* Links */}
            {links.map((link, idx) => {
              const srcR = link.source === "ROOT" ? 36 : 30;
              const dx = link.tx - link.sx, dy = link.ty - link.sy;
              const dist = Math.sqrt(dx * dx + dy * dy) || 1;
              const sx2 = link.sx + (dx / dist) * srcR;
              const sy2 = link.sy + (dy / dist) * srcR;
              const ex = link.tx - (dx / dist) * 30;
              const ey = link.ty - (dy / dist) * 30;
              const isCirc = circleSet.has(link.source) && circleSet.has(link.target);
              
              const sourceObj = objects.find(o => o.id === link.source);
              const targetObj = objects.find(o => o.id === link.target);
              const isSourceGarbage = sourceObj?.status === "garbage";
              const isTargetGarbage = targetObj?.status === "garbage";
              
              let stroke = "#475569";
              let strokeDasharray = "none";
              let strokeWidth = 1.2;
              let opacity = 0.5;
              
              if (link.kind === "root") {
                stroke = "#00fff5";
                strokeWidth = 2;
                opacity = 0.85;
              } else if (isSourceGarbage && isTargetGarbage) {
                stroke = "#ff2d55";
                strokeDasharray = "4,4";
                strokeWidth = 1.2;
              } else if (isSourceGarbage || isTargetGarbage) {
                stroke = "rgba(255,255,255,0.2)";
                strokeDasharray = "2,2";
                strokeWidth = 1;
                opacity = 0.3;
              } else {
                stroke = isCirc ? "#a855f7" : "#00fff5";
                strokeWidth = 1.5;
                opacity = 0.7;
              }
              
              const mId = link.kind === "root" ? "url(#arrow-root)" : isCirc ? "url(#arrow-circular)" : "url(#arrow-obj)";
              return (
                <motion.path key={`${link.source}-${link.target}-${idx}`}
                  d={`M ${sx2} ${sy2} Q ${(sx2 + ex) / 2} ${(sy2 + ey) / 2 - 22} ${ex} ${ey}`}
                  initial={{ pathLength: 0, opacity: 0 }}
                  animate={{ pathLength: 1, opacity }}
                  transition={{ duration: 0.5, ease: "easeOut" }}
                  stroke={stroke} strokeWidth={strokeWidth}
                  strokeDasharray={strokeDasharray}
                  fill="none" markerEnd={mId}
                  filter={link.kind === "root" ? "url(#glow-cyan)" : undefined}
                />
              );
            })}

            {/* ROOT */}
            <g transform={`translate(64,${H / 2})`}>
              <motion.circle r="68" fill="none" stroke="#00fff5" strokeWidth="1" strokeDasharray="6 12"
                animate={{ rotate: 360 }} transition={{ repeat: Infinity, duration: 20, ease: "linear" }}
              />
              <circle r="56" fill="none" stroke="rgba(0,255,245,0.2)" strokeWidth="1.5" className="svg-pulse-green" />
              <circle r="44" fill="none" stroke="rgba(0,255,245,0.4)" strokeWidth="2" />
              <circle r="36" fill="url(#grad-root)" stroke="#00fff5" strokeWidth="2.5" filter="url(#glow-cyan)" />
              <text y="-4" textAnchor="middle" fill="#a5f3fc" fontSize="9" fontWeight="700"
                fontFamily="Orbitron,sans-serif" letterSpacing="0.08em">ROOT</text>
              <text y="10" textAnchor="middle" fill="rgba(165,243,252,0.6)" fontSize="7"
                fontFamily="Orbitron,sans-serif">SET</text>
            </g>

            {/* Nodes */}
            <AnimatePresence>
            {nodes.map((node) => {
              const isH = highlightedIds.includes(node.id);
              const isC = circleSet.has(node.id);
              const meta = STATUS_META[node.status] ?? STATUS_META.active;
              const gf = node.status === "active" ? "url(#glow-green)"
                : node.status === "candidate" ? "url(#glow-amber)" : "url(#glow-red)";
              const isGarbage = node.status === "garbage";
              
              return (
                <motion.g key={node.id}
                  initial={{ scale: 0, opacity: 0 }}
                  animate={{ 
                    scale: 1, 
                    opacity: isGarbage ? 0.65 : 1, 
                    x: isGarbage ? [node.x - 3, node.x + 3, node.x - 3, node.x + 3, node.x] : node.x, 
                    y: node.y 
                  }}
                  exit={{ scale: 0, opacity: 0 }}
                  transition={{ 
                    type: "spring", stiffness: 300, damping: 20,
                    x: isGarbage ? { repeat: Infinity, duration: 0.4, repeatDelay: 1.5 } : {}
                  }}
                  onMouseEnter={() => setTooltip(node)}
                  onMouseLeave={() => setTooltip(null)}
                  style={{ cursor: "pointer" }}
                >
                  {isC && <circle r="44" fill="none" stroke="rgba(168,85,247,0.35)" strokeWidth="1.5" className="svg-blink-amber" />}
                  <circle r={isH ? 38 : 34} fill="none" stroke={meta.glow} strokeWidth="1"
                    opacity="0.25" className={meta.ringAnim} />
                  <circle r={isH ? 32 : 30} fill={meta.fill}
                    stroke={isH ? "#ffffff" : isC ? "#a855f7" : meta.stroke}
                    strokeWidth={isH ? 2.5 : 2} filter={gf}
                    className="transition-all duration-300" />
                  <text y={isGarbage ? "-7" : "-3"} textAnchor="middle" fill="#f8fafc" fontSize="9" fontWeight="700"
                    fontFamily="JetBrains Mono,monospace">{node.id}</text>
                  {!isGarbage && (
                    <text y="9" textAnchor="middle" fill="rgba(255,255,255,0.6)" fontSize="7"
                      fontFamily="JetBrains Mono,monospace">rc:{node.refCount}</text>
                  )}
                  {isGarbage && (
                    <text y="7" textAnchor="middle" fill="#ff2d55" fontSize="6.5" fontWeight="bold"
                      fontFamily="Orbitron,sans-serif" className="animate-pulse">UNREACHABLE</text>
                  )}
                  {node.generation === "old" && (
                    <text y={-38} textAnchor="middle" fontSize="7" fill="#bf5fff"
                      fontFamily="Orbitron,sans-serif">OLD</text>
                  )}
                </motion.g>
              );
            })}
            </AnimatePresence>

            {/* Dissolve effects */}
            {dissolveParticles.map((p) => <DissolveEffect key={p.key} x={p.x} y={p.y} />)}

            {/* Sweep beam */}
            <AnimatePresence>
              {sweepActive && (
                <motion.rect key="sweep" x={-50} y={0} width={60} height={H}
                  fill="rgba(57,255,20,0.1)" stroke="rgba(57,255,20,0.4)" strokeWidth="1"
                  initial={{ x: -60 }} animate={{ x: W + 60 }}
                  transition={{ duration: 1.6, ease: "easeInOut" }}
                  onAnimationComplete={onSweepDone}
                  style={{ filter: "blur(3px)" }}
                />
              )}
            </AnimatePresence>
          </g>
        </svg>

        {/* Tooltip */}
        <AnimatePresence>
          {tooltip && (
            <motion.div initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0 }}
              className="node-tooltip absolute pointer-events-none"
              style={{ left: 16, bottom: 16, zIndex: 20 }}
            >
              <div style={{ color: "#00fff5", fontFamily: "Orbitron,sans-serif", fontSize: "9px", marginBottom: 4 }}>
                {tooltip.id}
              </div>
              <div>Status: <span style={{ color: tooltip.status === "active" ? "#39ff14" : tooltip.status === "candidate" ? "#ffb700" : "#ff2d55" }}>{tooltip.status}</span></div>
              <div>RefCount: <span style={{ color: "#00fff5" }}>{tooltip.refCount}</span></div>
              <div>Generation: {tooltip.generation} (age {tooltip.age})</div>
              <div>Refs→: {tooltip.refs?.join(", ") || "none"}</div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Legend */}
      <div className="flex flex-wrap items-center gap-3 px-4 py-2" style={{ borderTop: "1px solid rgba(255,255,255,0.06)" }}>
        {[["#22c55e","Active"],["#f59e0b","Candidate"],["#ef4444","Garbage"],["#a855f7","Circular"],["#22d3ee","Root"]].map(([c, l]) => (
          <div key={l} className="flex items-center gap-1.5 text-[9px]" style={{ color: "rgba(255,255,255,0.45)" }}>
            <span className="h-2 w-2 rounded-full flex-shrink-0" style={{ background: c, boxShadow: `0 0 5px ${c}` }} />
            {l}
          </div>
        ))}
        <span className="ml-auto text-[9px] font-mono" style={{ color: "rgba(255,255,255,0.2)" }}>
          {nodes.length} objects
        </span>
      </div>
    </div>
  );
}
