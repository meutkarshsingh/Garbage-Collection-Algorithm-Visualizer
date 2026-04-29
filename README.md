# Garbage Collection Algorithm Visualizer

A full-stack interactive simulator for teaching memory management and garbage collection algorithms.

## What this project includes

- Interactive heap visualization with object nodes and reference links
- Algorithms:
  - Reference Counting
  - Mark-and-Sweep
  - Generational GC (minor and major)
- Real-time simulation controls:
  - Allocate Object
  - Create Reference
  - Remove Reference
  - Run Garbage Collector
  - Reset Simulation
  - Speed control (Slow/Medium/Fast)
  - Step-by-step mode
- Metrics panel:
  - Allocated objects
  - Collected objects
  - Current objects
  - Memory usage percentage
  - Last GC cycle time
- Educational sidebar with algorithm explanation, pros/cons, use cases, and pseudocode
- Circular reference detection and inefficiency alerts
- Operation timeline/history log
- Dark/Light mode toggle and subtle sound effects for allocation/collection

## Tech stack

- Frontend: React + Vite + Tailwind CSS
- Backend: Node.js + Express
- Visualization: D3 force layout + SVG rendering
- Animation: Framer Motion

## Folder structure

- backend/
  - data/sampleScenario.json
  - src/index.js
  - src/simulator.js
- frontend/
  - src/components/MemoryGrid.jsx
  - src/components/ControlPanel.jsx
  - src/components/AlgorithmSelector.jsx
  - src/components/MetricsDashboard.jsx
  - src/pages/Home.jsx
  - src/utils/gcAlgorithms.js

## Prerequisites

- Node.js 18+
- npm 9+

## Setup and run

### 1) Install dependencies

Backend:

```bash
cd backend
npm install
```

Frontend:

```bash
cd frontend
npm install
```

### 2) Start backend server

```bash
cd backend
npm run start
```

Backend runs at `http://localhost:4000`.

### 3) Start frontend dev server

```bash
cd frontend
npm run dev
```

Frontend runs at `http://localhost:5173`.

## API endpoints

- `POST /simulate`
  - Actions:
    - `allocate`
    - `create-reference`
    - `remove-reference`
    - `run-gc`
    - `load-sample`
- `GET /metrics`
- `POST /reset`

Example request:

```json
{
  "action": "run-gc",
  "payload": {
    "algorithm": "generational",
    "gcType": "minor"
  }
}
```

## Sample dataset

Use the `Load Sample` button in the UI. It loads:

- `backend/data/sampleScenario.json`

The sample includes a circular reference pair to demonstrate Reference Counting limitations.

## Build validation

Frontend production build:

```bash
cd frontend
npm run build
```

## Notes

- The frontend uses a Vite dev proxy (`/api`) to forward API requests to the backend.
- If memory is full, allocation triggers a warning alert.
- Circular references are highlighted and listed under inefficiency alerts.

## Future bonus ideas

- Export visualization as GIF (requires frame-capture pipeline)
- More detailed pause/resume stepping with per-phase controls
- Multiple heap presets for classroom exercises
