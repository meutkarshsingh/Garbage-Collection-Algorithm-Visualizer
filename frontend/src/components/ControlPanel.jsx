function ControlPanel({
  speed,
  setSpeed,
  stepMode,
  setStepMode,
  runAction,
  referenceState,
  setReferenceState,
  objectIds,
}) {
  const disableRefControls = objectIds.length < 2;

  return (
    <section className="rounded-2xl border border-white/20 bg-slate-900/40 p-4 shadow-glass backdrop-blur-lg">
      <h2 className="font-display text-xl text-cyan-100">Simulation Controls</h2>
      <div className="mt-3 flex flex-wrap gap-2">
        <button className="btn-primary" onClick={() => runAction("allocate")}>Allocate Object</button>
        <button
          className="btn-primary"
          disabled={disableRefControls}
          onClick={() => runAction("create-reference", referenceState)}
        >
          Create Reference
        </button>
        <button
          className="btn-primary"
          disabled={disableRefControls}
          onClick={() => runAction("remove-reference", referenceState)}
        >
          Remove Reference
        </button>
        <button className="btn-accent" onClick={() => runAction("run-gc")}>Run Garbage Collector</button>
        <button className="btn-muted" onClick={() => runAction("reset")}>Reset Simulation</button>
      </div>

      <div className="mt-4 grid gap-3 lg:grid-cols-4">
        <label className="control-label">
          Speed
          <select value={speed} onChange={(e) => setSpeed(e.target.value)} className="control-input">
            <option value="slow">Slow</option>
            <option value="medium">Medium</option>
            <option value="fast">Fast</option>
          </select>
        </label>

        <label className="control-label">
          From
          <select
            value={referenceState.fromId}
            onChange={(e) => setReferenceState((prev) => ({ ...prev, fromId: e.target.value }))}
            className="control-input"
          >
            {objectIds.map((id) => (
              <option key={`from-${id}`} value={id}>
                {id}
              </option>
            ))}
          </select>
        </label>

        <label className="control-label">
          To
          <select
            value={referenceState.toId}
            onChange={(e) => setReferenceState((prev) => ({ ...prev, toId: e.target.value }))}
            className="control-input"
          >
            {objectIds.map((id) => (
              <option key={`to-${id}`} value={id}>
                {id}
              </option>
            ))}
          </select>
        </label>

        <label className="control-label">
          Reference Source
          <select
            value={referenceState.fromRoot ? "root" : "object"}
            onChange={(e) =>
              setReferenceState((prev) => ({ ...prev, fromRoot: e.target.value === "root" }))
            }
            className="control-input"
          >
            <option value="object">Object</option>
            <option value="root">Root Set</option>
          </select>
        </label>
      </div>

      <label className="mt-3 inline-flex items-center gap-2 text-sm text-slate-200">
        <input
          type="checkbox"
          checked={stepMode}
          onChange={(e) => setStepMode(e.target.checked)}
          className="h-4 w-4 rounded border-slate-600 bg-slate-800"
        />
        Step-by-step execution mode
      </label>
    </section>
  );
}

export default ControlPanel;
