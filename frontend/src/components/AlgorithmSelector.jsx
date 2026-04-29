import { ALGORITHMS } from "../utils/gcAlgorithms";

function AlgorithmSelector({ algorithm, setAlgorithm, gcType, setGcType }) {
  return (
    <section className="rounded-2xl border border-white/20 bg-slate-900/40 p-4 shadow-glass backdrop-blur-lg">
      <h2 className="font-display text-xl text-cyan-100">Algorithm Selector</h2>
      <div className="mt-3 grid gap-2 md:grid-cols-3">
        {Object.entries(ALGORITHMS).map(([key, value]) => (
          <button
            key={key}
            type="button"
            onClick={() => setAlgorithm(key)}
            className={`rounded-xl px-3 py-2 text-left text-sm transition ${
              algorithm === key
                ? "bg-cyan-400/20 text-cyan-100 ring-1 ring-cyan-300"
                : "bg-slate-800/60 text-slate-300 hover:bg-slate-700/70"
            }`}
          >
            <div className="font-semibold">{value.label}</div>
            <div className="mt-1 text-xs opacity-80">{value.description}</div>
          </button>
        ))}
      </div>

      {algorithm === "generational" ? (
        <div className="mt-3 flex items-center gap-2 text-sm text-slate-200">
          <span>GC Cycle:</span>
          <select
            value={gcType}
            onChange={(e) => setGcType(e.target.value)}
            className="rounded-md border border-slate-500 bg-slate-800 px-2 py-1"
          >
            <option value="minor">Minor GC</option>
            <option value="major">Major GC</option>
          </select>
        </div>
      ) : null}
    </section>
  );
}

export default AlgorithmSelector;
