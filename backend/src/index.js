const fs = require("node:fs");
const path = require("node:path");
const express = require("express");
const cors = require("cors");
const { GarbageCollectionSimulator } = require("./simulator");

const app = express();
const PORT = Number(process.env.PORT || 4000);

app.use(cors());
app.use(express.json());

const simulator = new GarbageCollectionSimulator();

const SAMPLE_PATH = path.resolve(__dirname, "..", "data", "sampleScenario.json");

const ok = (res, data) => res.status(200).json({ success: true, data });
const badRequest = (res, message) => res.status(400).json({ success: false, message });

app.get("/health", (_req, res) => {
  ok(res, { status: "ok" });
});

app.get("/metrics", (_req, res) => {
  ok(res, simulator.getSnapshot());
});

app.post("/simulate", (req, res) => {
  const { action, payload = {} } = req.body ?? {};
  if (!action) {
    return badRequest(res, "Missing action in request body.");
  }

  let snapshot;
  switch (action) {
    case "allocate":
      snapshot = simulator.allocateObject(payload);
      break;
    case "create-reference":
      snapshot = simulator.createReference(payload);
      break;
    case "remove-reference":
      snapshot = simulator.removeReference(payload);
      break;
    case "run-gc":
      snapshot = simulator.runGC(payload);
      break;
    case "load-sample": {
      const raw = fs.readFileSync(SAMPLE_PATH, "utf-8");
      const scenario = JSON.parse(raw);
      simulator.reset(scenario.seedState);
      scenario.operations.forEach((step) => {
        if (step.action === "allocate") simulator.allocateObject(step.payload);
        if (step.action === "create-reference") simulator.createReference(step.payload);
        if (step.action === "remove-reference") simulator.removeReference(step.payload);
      });
      snapshot = simulator.getSnapshot();
      break;
    }
    default:
      return badRequest(res, `Unsupported action: ${action}`);
  }

  return ok(res, snapshot);
});

app.post("/reset", (_req, res) => {
  ok(res, simulator.reset());
});

app.listen(PORT, () => {
  // eslint-disable-next-line no-console
  console.log(`GC simulator backend listening on http://localhost:${PORT}`);
});
