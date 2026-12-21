# ForgeCAD

**Verified generative engineering.** ForgeCAD turns product requirements into editable parametric geometry, then checks the result using deterministic engineering calculations.

This first vertical slice generates a configurable quadcopter frame. Every dimensional change updates mass, bending stress, safety factor, tip deflection, print time, material cost, and print-bed fit in real time. Designs export directly to STL.

## Run locally

```bash
npm install
npm run dev
```

For a production build:

```bash
npm run build
```

## What this prototype proves

- Natural-language requirements can map to explicit design parameters.
- Generated geometry remains editable instead of becoming an opaque mesh.
- Engineering checks are deterministic and inspectable.
- A browser can provide an immediate CAD-like feedback loop and fabrication export.

## Project plan

- [Master project plan](docs/PROJECT_PLAN.md) — product, architecture, 12-month roadmap, validation, business model, risks, and six-week backlog
- [Architecture decisions](docs/ARCHITECTURE.md) — geometry, design graph, AI boundary, analysis, and deployment choices
- [Milestone roadmap](docs/ROADMAP.md) — M0 through production v1
- [Execution epics](../../issues) — milestone tracking and exit gates

## Current engineering model

The solver estimates material volume and applies an infill correction, calculates cantilever bending stress per arm using a 2.5× dynamic load case, derives a material-specific safety factor, and estimates maximum arm deflection with Euler–Bernoulli beam theory.

> The current solver is an early design estimator, not a replacement for certified FEA or professional engineering review.

## Roadmap

1. Constructive solid geometry with bores and fastener patterns
2. STEP export through OpenCascade WASM
3. Meshing and finite-element analysis service
4. Constraint-based natural-language design compiler
5. Versioned design graph and visual CAD diffs
6. CNC and sheet-metal manufacturing rules

## Stack

React, TypeScript, Three.js, React Three Fiber, and Vite.

## License

Apache-2.0.

