import { useMemo } from "react";
import * as d3 from "d3";
import { STATUS_COLORS, statusLabel } from "../utils/gcAlgorithms";

function MemoryGrid({ objects, rootRefs, highlightedIds, circularReferences }) {
  const { nodes, links } = useMemo(() => {
    const baseNodes = objects.map((obj) => ({ ...obj }));
    const linkData = [];

    objects.forEach((obj) => {
      obj.refs.forEach((targetId) => {
        if (objects.find((item) => item.id === targetId)) {
          linkData.push({ source: obj.id, target: targetId, kind: "object" });
        }
      });
    });

    rootRefs.forEach((id) => {
      if (objects.find((obj) => obj.id === id)) {
        linkData.push({ source: "ROOT", target: id, kind: "root" });
      }
    });

    // Pin ROOT at a fixed visual anchor so positionMap coords always match the drawn circle
    const rootNode = { id: "ROOT", isRoot: true, fx: 40, fy: 210 };
    const simulationNodes = [rootNode, ...baseNodes.map((obj) => ({ id: obj.id }))];
    const simulationLinks = linkData.map((link) => ({ ...link }));

    const simulation = d3
      .forceSimulation(simulationNodes)
      .force("charge", d3.forceManyBody().strength(-250))
      .force("center", d3.forceCenter(320, 220))
      .force("collide", d3.forceCollide().radius(34))
      .force("link", d3.forceLink(simulationLinks).id((d) => d.id).distance(78).strength(0.35))
      .stop();

    for (let i = 0; i < 140; i += 1) simulation.tick();

    const positionMap = new Map(simulationNodes.map((node) => [node.id, node]));

    const positionedNodes = baseNodes.map((obj) => ({
      ...obj,
      x: positionMap.get(obj.id)?.x ?? Math.random() * 620,
      y: positionMap.get(obj.id)?.y ?? Math.random() * 360,
    }));

    const positionedLinks = linkData
      .map((link) => ({
        ...link,
        // Use simulation-computed position for ROOT (which is pinned at fx=40, fy=210)
        sourceNode: positionMap.get(link.source),
        targetNode: positionMap.get(link.target),
      }))
      .filter((link) => link.sourceNode && link.targetNode);

    return { nodes: positionedNodes, links: positionedLinks };
  }, [objects, rootRefs]);

  const circleSet = useMemo(() => {
    const ids = new Set();
    circularReferences?.forEach((cycle) => cycle.forEach((id) => ids.add(id)));
    return ids;
  }, [circularReferences]);

  return (
    <section className="rounded-2xl border border-white/20 bg-slate-900/40 p-4 shadow-glass backdrop-blur-lg">
      <div className="mb-2 flex items-center justify-between">
        <h2 className="font-display text-xl text-cyan-100">Memory Visualization Panel</h2>
        <span className="rounded-full bg-slate-800/70 px-3 py-1 text-xs text-slate-200">
          ROOT → [{rootRefs.join(", ") || "none"}]
        </span>
      </div>

      <div className="relative overflow-hidden rounded-xl border border-slate-700 bg-slate-950/70">
        <svg viewBox="0 0 640 420" className="h-[420px] w-full">
          <defs>
            <marker
              id="arrow"
              markerWidth="8"
              markerHeight="8"
              refX="7"
              refY="4"
              orient="auto"
            >
              <path d="M0,0 L8,4 L0,8 z" fill="#94a3b8" />
            </marker>
          </defs>

          <circle cx="40" cy="210" r="28" fill="#0f172a" stroke="#38bdf8" strokeWidth="2" />
          <text x="40" y="215" textAnchor="middle" fill="#a5f3fc" fontSize="10" fontWeight="600">
            ROOT
          </text>

          {links.map((link, idx) => {
            // Use simulation-computed source position (ROOT is pinned at fx=40, fy=210)
            const sx = link.sourceNode.x ?? 40;
            const sy = link.sourceNode.y ?? 210;
            const tx = link.targetNode.x;
            const ty = link.targetNode.y;
            // Offset source to edge of circle (r=28 for ROOT, r=24 for objects)
            const srcR = link.source === "ROOT" ? 28 : 24;
            const dx = tx - sx;
            const dy = ty - sy;
            const dist = Math.sqrt(dx * dx + dy * dy) || 1;
            const startX = sx + (dx / dist) * srcR;
            const startY = sy + (dy / dist) * srcR;
            const midX = (startX + tx) / 2;
            const midY = (startY + ty) / 2 - 18;
            return (
              <path
                key={`${link.source}-${link.target}-${idx}`}
                d={`M ${startX} ${startY} Q ${midX} ${midY} ${tx} ${ty}`}
                stroke={link.kind === "root" ? "#22d3ee" : "#64748b"}
                strokeWidth="1.8"
                fill="none"
                markerEnd="url(#arrow)"
                opacity="0.8"
              />
            );
          })}

          {nodes.map((node) => {
            const highlighted = highlightedIds.includes(node.id);
            const cycleNode = circleSet.has(node.id);
            return (
              <g key={node.id} transform={`translate(${node.x},${node.y})`}>
                <circle
                  r={cycleNode ? 30 : 24}
                  fill={STATUS_COLORS[node.status]}
                  stroke={highlighted ? "#f8fafc" : cycleNode ? "#fb7185" : "#1e293b"}
                  strokeWidth={highlighted || cycleNode ? 3 : 2}
                  className="transition-all duration-300"
                />
                <text
                  y={-2}
                  textAnchor="middle"
                  fill="#0f172a"
                  fontSize="9"
                  fontWeight="700"
                >
                  {node.id}
                </text>
                <text
                  y={10}
                  textAnchor="middle"
                  fill="#0f172a"
                  fontSize="8"
                  fontWeight="600"
                >
                  rc:{node.refCount}
                </text>
                <title>
                  {`${node.id} | ${statusLabel(node.status)} | refs: ${node.refs.join(", ") || "none"} | gen: ${node.generation}`}
                </title>
              </g>
            );
          })}
        </svg>
      </div>

      <div className="mt-3 grid gap-2 text-xs text-slate-200 sm:grid-cols-3">
        <div className="legend-pill bg-green-500/20">Green: Active objects</div>
        <div className="legend-pill bg-yellow-400/20">Yellow: Candidate for collection</div>
        <div className="legend-pill bg-red-500/20">Red: Garbage</div>
      </div>
    </section>
  );
}

export default MemoryGrid;
