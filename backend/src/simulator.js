const DEFAULT_CAPACITY = 48;

class GarbageCollectionSimulator {
  constructor(config = {}) {
    this.capacity = config.capacity ?? DEFAULT_CAPACITY;
    this.reset();
  }

  reset(seedState) {
    this.objects = new Map();
    this.rootRefs = new Set();
    this.nextId = 1;
    this.metrics = {
      allocatedCount: 0,
      collectedCount: 0,
      lastGcTimeMs: 0,
      lastAlgorithm: null,
    };
    this.history = [];
    this.lastGc = null;
    this.alerts = [];

    if (seedState?.objects?.length) {
      seedState.objects.forEach((obj) => {
        this.objects.set(obj.id, {
          id: obj.id,
          refs: new Set(obj.refs ?? []),
          generation: obj.generation ?? "young",
          age: obj.age ?? 0,
          refCount: 0,
          reachable: false,
          status: "active",
        });
      });
      (seedState.rootRefs ?? []).forEach((id) => this.rootRefs.add(id));
      this.nextId = seedState.nextId ?? this.objects.size + 1;
      this.metrics.allocatedCount = seedState.allocatedCount ?? this.objects.size;
    }

    this.recomputeGraphState();
    this.pushHistory("reset", "Simulation reset.");
    return this.getSnapshot();
  }

  pushHistory(action, detail) {
    this.history.unshift({
      id: `${Date.now()}-${Math.random().toString(16).slice(2, 8)}`,
      action,
      detail,
      timestamp: new Date().toISOString(),
    });
    this.history = this.history.slice(0, 100);
  }

  getObject(id) {
    return this.objects.get(id);
  }

  allocateObject(options = {}) {
    this.alerts = [];
    if (this.objects.size >= this.capacity) {
      this.alerts.push({
        type: "warning",
        code: "MEMORY_FULL",
        message: "Heap is full. Run a GC cycle or reset the simulation.",
      });
      return this.getSnapshot();
    }

    const id = options.id ?? `obj-${this.nextId++}`;
    if (this.objects.has(id)) {
      this.alerts.push({
        type: "warning",
        code: "DUPLICATE_ID",
        message: `Object ${id} already exists.`,
      });
      return this.getSnapshot();
    }

    this.objects.set(id, {
      id,
      refs: new Set(),
      generation: "young",
      age: 0,
      refCount: 0,
      reachable: false,
      status: "active",
    });

    if (options.attachToRoot !== false) {
      this.rootRefs.add(id);
    }

    this.metrics.allocatedCount += 1;
    this.pushHistory("allocate", `Allocated ${id}${options.attachToRoot === false ? "" : " from root"}.`);
    this.recomputeGraphState();
    return this.getSnapshot();
  }

  createReference({ fromId, toId, fromRoot = false }) {
    this.alerts = [];
    if (fromRoot) {
      if (!this.objects.has(toId)) {
        this.alerts.push({ type: "error", code: "TARGET_NOT_FOUND", message: `Target ${toId} not found.` });
        return this.getSnapshot();
      }
      this.rootRefs.add(toId);
      this.pushHistory("reference", `Root now references ${toId}.`);
      this.recomputeGraphState();
      return this.getSnapshot();
    }

    const source = this.getObject(fromId);
    const target = this.getObject(toId);
    if (!source || !target) {
      this.alerts.push({ type: "error", code: "OBJECT_NOT_FOUND", message: "Source or target object not found." });
      return this.getSnapshot();
    }

    source.refs.add(target.id);
    this.pushHistory("reference", `Created reference ${fromId} -> ${toId}.`);
    this.recomputeGraphState();
    return this.getSnapshot();
  }

  removeReference({ fromId, toId, fromRoot = false }) {
    this.alerts = [];
    if (fromRoot) {
      this.rootRefs.delete(toId);
      this.pushHistory("reference", `Root reference removed for ${toId}.`);
      this.recomputeGraphState();
      return this.getSnapshot();
    }

    const source = this.getObject(fromId);
    if (!source) {
      this.alerts.push({ type: "error", code: "OBJECT_NOT_FOUND", message: `Source ${fromId} not found.` });
      return this.getSnapshot();
    }

    source.refs.delete(toId);
    this.pushHistory("reference", `Removed reference ${fromId} -> ${toId}.`);
    this.recomputeGraphState();
    return this.getSnapshot();
  }

  recomputeGraphState() {
    this.objects.forEach((obj) => {
      obj.refCount = 0;
      obj.reachable = false;
      obj.status = "candidate";
    });

    this.objects.forEach((obj) => {
      obj.refs.forEach((targetId) => {
        const target = this.getObject(targetId);
        if (target) {
          target.refCount += 1;
        }
      });
    });

    this.rootRefs.forEach((id) => {
      const obj = this.getObject(id);
      if (obj) {
        obj.refCount += 1;
      }
    });

    const stack = [...this.rootRefs];
    while (stack.length) {
      const id = stack.pop();
      const obj = this.getObject(id);
      if (!obj || obj.reachable) continue;
      obj.reachable = true;
      obj.refs.forEach((refId) => stack.push(refId));
    }

    this.objects.forEach((obj) => {
      if (obj.reachable) {
        obj.status = "active";
      } else if (obj.refCount === 0) {
        obj.status = "garbage";
      } else {
        obj.status = "candidate";
      }
    });

    this.circularReferences = this.detectCircularReferences();
    if (this.circularReferences.length) {
      this.alerts.push({
        type: "info",
        code: "CIRCULAR_REFERENCE",
        message: "Potential circular reference cycle detected.",
        cycles: this.circularReferences,
      });
    }
  }

  detectCircularReferences() {
    const unreachable = Array.from(this.objects.values()).filter((obj) => !obj.reachable);
    const unreachableIds = new Set(unreachable.map((obj) => obj.id));
    const visited = new Set();
    const cycles = [];

    const dfs = (startId, currentId, path) => {
      const obj = this.getObject(currentId);
      if (!obj) return;
      visited.add(currentId);
      for (const nextId of obj.refs) {
        if (!unreachableIds.has(nextId)) continue;
        if (nextId === startId && path.length > 1) {
          cycles.push([...path, nextId]);
          continue;
        }
        if (!path.includes(nextId)) {
          dfs(startId, nextId, [...path, nextId]);
        }
      }
    };

    unreachable.forEach((obj) => {
      if (visited.has(obj.id)) return;
      dfs(obj.id, obj.id, [obj.id]);
    });

    return cycles.slice(0, 8);
  }

  collectObjects(ids) {
    let collected = 0;
    ids.forEach((id) => {
      if (!this.objects.has(id)) return;
      this.objects.delete(id);
      this.rootRefs.delete(id);
      this.objects.forEach((obj) => obj.refs.delete(id));
      collected += 1;
    });
    this.metrics.collectedCount += collected;
    return collected;
  }

  runReferenceCounting() {
    const start = performance.now();
    this.recomputeGraphState();

    const collectable = Array.from(this.objects.values())
      .filter((obj) => obj.refCount === 0)
      .map((obj) => obj.id);

    const collected = this.collectObjects(collectable);
    this.recomputeGraphState();

    const time = Number((performance.now() - start).toFixed(2));
    this.metrics.lastGcTimeMs = time;
    this.metrics.lastAlgorithm = "reference-counting";
    this.lastGc = {
      algorithm: "reference-counting",
      collected,
      traversal: [],
      swept: collectable,
      promoted: [],
      gcType: "full",
      timeMs: time,
      note: this.circularReferences.length
        ? "Circular references remain because their counts never reached zero."
        : "Reference counting removed all zero-reference objects.",
    };
    this.pushHistory("gc", `Reference Counting collected ${collected} object(s).`);
    return this.getSnapshot();
  }

  runMarkAndSweep() {
    const start = performance.now();
    this.recomputeGraphState();

    const traversal = [];
    const marked = new Set();
    const stack = [...this.rootRefs];

    while (stack.length) {
      const id = stack.pop();
      if (marked.has(id)) continue;
      const obj = this.getObject(id);
      if (!obj) continue;
      marked.add(id);
      traversal.push(id);
      obj.refs.forEach((refId) => stack.push(refId));
    }

    const swept = Array.from(this.objects.values())
      .filter((obj) => !marked.has(obj.id))
      .map((obj) => obj.id);

    const collected = this.collectObjects(swept);
    this.recomputeGraphState();

    const time = Number((performance.now() - start).toFixed(2));
    this.metrics.lastGcTimeMs = time;
    this.metrics.lastAlgorithm = "mark-sweep";
    this.lastGc = {
      algorithm: "mark-sweep",
      collected,
      traversal,
      swept,
      promoted: [],
      gcType: "full",
      timeMs: time,
      note: "Mark phase visited reachable objects, sweep phase reclaimed unmarked objects.",
    };
    this.pushHistory("gc", `Mark-and-Sweep collected ${collected} object(s).`);
    return this.getSnapshot();
  }

  runGenerational(gcType = "minor") {
    const start = performance.now();
    this.recomputeGraphState();

    const marked = new Set();
    const stack = [...this.rootRefs];
    while (stack.length) {
      const id = stack.pop();
      if (marked.has(id)) continue;
      const obj = this.getObject(id);
      if (!obj) continue;
      marked.add(id);
      obj.refs.forEach((refId) => stack.push(refId));
    }

    const promoted = [];
    this.objects.forEach((obj) => {
      if (marked.has(obj.id) && obj.generation === "young") {
        obj.age += 1;
        if (obj.age >= 2) {
          obj.generation = "old";
          promoted.push(obj.id);
        }
      }
    });

    const swept = Array.from(this.objects.values())
      .filter((obj) => {
        if (marked.has(obj.id)) return false;
        if (gcType === "major") return true;
        return obj.generation === "young";
      })
      .map((obj) => obj.id);

    const collected = this.collectObjects(swept);
    this.recomputeGraphState();

    const time = Number((performance.now() - start).toFixed(2));
    this.metrics.lastGcTimeMs = time;
    this.metrics.lastAlgorithm = "generational";
    this.lastGc = {
      algorithm: "generational",
      collected,
      traversal: Array.from(marked),
      swept,
      promoted,
      gcType,
      timeMs: time,
      note:
        gcType === "minor"
          ? "Minor GC sweeps unreachable young objects and may promote survivors."
          : "Major GC sweeps unreachable objects in both generations.",
    };
    this.pushHistory(
      "gc",
      `Generational ${gcType} GC collected ${collected} object(s), promoted ${promoted.length}.`,
    );
    return this.getSnapshot();
  }

  runGC({ algorithm, gcType = "minor" }) {
    this.alerts = [];
    switch (algorithm) {
      case "reference-counting":
        return this.runReferenceCounting();
      case "mark-sweep":
        return this.runMarkAndSweep();
      case "generational":
        return this.runGenerational(gcType);
      default:
        this.alerts.push({ type: "error", code: "UNKNOWN_ALGORITHM", message: `Unknown algorithm: ${algorithm}` });
        return this.getSnapshot();
    }
  }

  getSnapshot() {
    const objects = Array.from(this.objects.values()).map((obj) => ({
      id: obj.id,
      refs: Array.from(obj.refs),
      refCount: obj.refCount,
      reachable: obj.reachable,
      status: obj.status,
      generation: obj.generation,
      age: obj.age,
    }));

    const memoryUsagePercent = Number(((objects.length / this.capacity) * 100).toFixed(2));

    return {
      capacity: this.capacity,
      objects,
      rootRefs: Array.from(this.rootRefs),
      history: this.history,
      alerts: this.alerts,
      circularReferences: this.circularReferences,
      lastGc: this.lastGc,
      metrics: {
        ...this.metrics,
        currentObjects: objects.length,
        memoryUsagePercent,
      },
    };
  }
}

module.exports = {
  GarbageCollectionSimulator,
};
