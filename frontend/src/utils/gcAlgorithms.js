export const ALGORITHMS = {
  "reference-counting": {
    label: "Reference Counting",
    icon: "Hash",
    color: "cyan",
    description: "Each object stores a reference count. Objects with count 0 are reclaimed immediately.",
    complexity: { time: "O(1) per dealloc", space: "O(n)" },
    pros: [
      "Immediate reclamation for isolated garbage",
      "Predictable, deterministic deallocation",
      "Low pause times — no stop-the-world phase",
    ],
    cons: [
      "Cannot reclaim circular references",
      "Every pointer assignment increments/decrements count",
      "Thread-safety requires atomic operations (costly)",
    ],
    useCases: ["CPython (core mechanism)", "Swift ARC", "COM object model", "Rust Rc<T>"],
    pseudocode: `ALLOCATE(obj):
  obj.refCount = 0
  heap.add(obj)

ADD_REF(obj):
  obj.refCount++

REMOVE_REF(obj):
  obj.refCount--
  if obj.refCount == 0:
    for each ref in obj.refs:
      REMOVE_REF(ref)
    heap.free(obj)

COLLECT():
  for each obj in heap:
    if obj.refCount == 0:
      heap.free(obj)`,
    failNote: "Circular references (A→B→A) keep refCounts above zero forever, causing memory leaks even when both objects are unreachable.",
  },

  "mark-sweep": {
    label: "Mark & Sweep",
    icon: "ScanSearch",
    color: "green",
    description: "Traverse from roots to mark reachable objects, then sweep everything unmarked.",
    complexity: { time: "O(heap size)", space: "O(depth of graph)" },
    pros: [
      "Collects ALL garbage including circular references",
      "No per-assignment bookkeeping overhead",
      "Simple two-phase conceptual model",
    ],
    cons: [
      "Stop-the-world pause during collection",
      "Touches entire heap every cycle",
      "Unpredictable pause times",
    ],
    useCases: ["Classic Lisp runtimes", "JavaScript engines (baseline)", "JVM early collectors"],
    pseudocode: `MARK PHASE:
  worklist = rootSet
  while worklist not empty:
    obj = worklist.pop()
    if not obj.marked:
      obj.marked = true
      worklist.push(obj.references)

SWEEP PHASE:
  for each obj in heap:
    if obj.marked:
      obj.marked = false   // reset for next GC
    else:
      heap.free(obj)       // unreachable — collect`,
    failNote: "Full heap traversal causes 'stop-the-world' pauses. Not suitable for real-time systems.",
  },

  generational: {
    label: "Generational GC",
    icon: "Layers",
    color: "purple",
    description: "Most objects die young. Collect young generation frequently, old generation rarely.",
    complexity: { time: "O(young gen) for minor", space: "O(n) with write barriers" },
    pros: [
      "Excellent throughput for short-lived objects",
      "Minor GC cycles are very fast",
      "Better CPU cache locality in young space",
    ],
    cons: [
      "Complex implementation with write barriers",
      "Major (full) collection is still expensive",
      "Promoted objects bloat old generation over time",
    ],
    useCases: ["Java HotSpot JVM", ".NET CLR", "V8 JavaScript engine", "Ruby MRI"],
    pseudocode: `MINOR GC (young generation):
  for each obj in youngGen:
    if reachable from root:
      obj.age++
      if obj.age >= THRESHOLD:
        promote(obj → oldGen)
    else:
      free(obj)

MAJOR GC (all generations):
  mark(rootSet)           // traverse all
  sweep(youngGen + oldGen)
  compact() if needed`,
    failNote: "Write barriers add overhead on every pointer store. Major GC is still a stop-the-world event.",
  },
};

export const SPEEDS = { slow: 1100, medium: 650, fast: 280 };

export const STATUS_COLORS = {
  active: "#22c55e",
  candidate: "#f59e0b",
  garbage: "#ef4444",
};

export function statusLabel(status) {
  if (status === "active") return "Active";
  if (status === "candidate") return "Candidate";
  return "Garbage";
}

export function buildReferenceOptions(objects) {
  const ids = objects.map((obj) => obj.id);
  return { from: ids, to: ids };
}

export function explainEvent(action, detail, algorithm) {
  const algo = ALGORITHMS[algorithm]?.label ?? algorithm;

  if (action === "allocate") {
    const id = detail.match(/Allocated (\S+)/)?.[1] ?? "new object";
    return `🟢 ${id} allocated in heap memory. Reference count initialized to 1 (root reference). Under ${algo}, this object is immediately tracked.`;
  }
  if (action === "reference") {
    if (detail.includes("->")) {
      const match = detail.match(/(\S+) -> (\S+)/);
      const [from, to] = match ? [match[1], match[2]] : ["source", "target"];
      return `🔗 Reference ${from} → ${to} created. ${to}'s reference count incremented. ${algo} will consider this edge when determining reachability.`;
    }
    if (detail.includes("Root now")) {
      const id = detail.match(/Root now references (\S+)/)?.[1] ?? "object";
      return `📌 Root set now anchors ${id}. Any object reachable from ${id} is guaranteed alive — the GC will not collect it.`;
    }
    if (detail.includes("removed")) {
      const match = detail.match(/Removed reference (\S+) -> (\S+)/);
      if (match) return `✂️ Reference ${match[1]} → ${match[2]} removed. ${match[2]}'s refCount decremented. It may now be unreachable — run GC to reclaim.`;
      const rootMatch = detail.match(/Root reference removed for (\S+)/);
      if (rootMatch) return `🔓 Root no longer anchors ${rootMatch[1]}. If no other references exist, this object is now candidate garbage.`;
      return `✂️ Reference removed. Object may become unreachable — run GC to detect and reclaim.`;
    }
  }
  if (action === "gc") {
    const n = detail.match(/collected (\d+)/)?.[1] ?? "0";
    const p = detail.match(/promoted (\d+)/)?.[1];
    if (algorithm === "reference-counting") {
      return `♻️ Reference Counting sweep complete. ${n} object(s) with refCount = 0 were freed instantly. ⚠️ Circular references survive — their counts never reach zero despite being unreachable.`;
    }
    if (algorithm === "mark-sweep") {
      return `♻️ Mark-and-Sweep complete. Phase 1 (MARK): Traversed from root set, marking all reachable nodes green. Phase 2 (SWEEP): Freed ${n} unmarked object(s). Circular garbage collected successfully.`;
    }
    if (algorithm === "generational") {
      const promoteMsg = p && p !== "0" ? ` ${p} survivor(s) promoted to old generation.` : "";
      return `♻️ Generational GC complete. ${n} young-generation object(s) reclaimed.${promoteMsg} Objects surviving multiple cycles gain old-gen protection.`;
    }
  }
  if (action === "reset") {
    return `🔄 Simulation reset. Heap wiped clean. All ${algo} tracking state cleared. Ready for fresh scenario.`;
  }
  return detail;
}
