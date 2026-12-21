# ForgeCAD Architecture Decisions

This document records the initial technical decisions behind the master plan. Each decision should graduate into an individual ADR as implementation begins.

## ADR-001: Exact B-rep is the source of truth

**Decision:** use OpenCascade/OCCT solids as the canonical geometry. Three.js receives triangulated display meshes only.

**Why:** exact topology, dimensional geometry, shape validation, STEP exchange, and robust mass properties are mandatory for engineering workflows. Display meshes cannot preserve these guarantees.

**Consequence:** the current overlapping display primitives must be replaced. Kernel work moves to a Web Worker because geometry operations can block the UI.

## ADR-002: Designs are programs, not files

**Decision:** persist a versioned, typed Design Graph and rebuild the solid from it. Store exported geometry as derived, content-addressed artifacts.

**Why:** editable generation, provenance, migration, diffing, deterministic rebuilds, and optimization all require semantic feature history.

**Consequence:** every feature type needs a schema, evaluator, validation contract, migration strategy, and stable ID.

## ADR-003: LLM output stops at a constrained DSL

**Decision:** models may emit typed requirement objects and allow-listed DSL operations. They cannot execute arbitrary code or declare analysis success.

**Why:** CAD kernels are fragile under unconstrained operations, and generated code creates security and reproducibility problems.

**Consequence:** invest early in parser errors, static units, resource limits, repair messages, and a benchmark.

## ADR-004: Two-tier verification

**Decision:** run instant analytical/manufacturing checks in the client, then asynchronous FEA for suitable load cases.

**Why:** users need immediate feedback, while high-fidelity simulation is slower and requires mesh/convergence evidence.

**Consequence:** analytical checks must state their validity envelope; FEA results must expose convergence and mesh quality.

## ADR-005: Separate mesh and solve workers

**Decision:** isolate Gmsh and CalculiX in separate container jobs with immutable inputs and outputs.

**Why:** independent retries, scaling, sandboxing, observability, tool upgrades, and reproducibility.

**Consequence:** define versioned job manifests and content hashes before building the cloud pipeline.

## ADR-006: FDM functional parts are the first domain

**Decision:** optimize product, rules, templates, and benchmarks for functional FDM parts.

**Why:** fast physical feedback, accessible users, tractable rules, and a clear path from geometry to outcome.

**Consequence:** reject premature CNC, sheet-metal, free-form surfacing, and complex assembly features until exit gates are met.

## ADR-007: Open core, hosted verification platform

**Decision:** keep the Design IR, DSL, core workbench, and basic checks open source. Charge for hosted AI, simulation, optimization, collaboration, and enterprise controls.

**Why:** open source creates trust and adoption; cloud analysis and team workflows create recurring value.

**Consequence:** package boundaries must prevent the hosted product from becoming an unreproducible closed fork.

## Initial technology map

| Capability | Choice | Notes |
|---|---|---|
| Web workbench | React + TypeScript | preserve current prototype |
| Visualization | React Three Fiber | visualization/selection only |
| CAD kernel | OpenCascade.js / OCCT | custom WASM build as scope stabilizes |
| Design schema | JSON Schema + TypeScript types | explicit version and migrations |
| Units | typed quantity layer | never pass ambiguous naked numbers |
| API | FastAPI | good scientific Python integration |
| Database | PostgreSQL | relational project/revision/job model |
| Artifacts | S3-compatible storage | content-addressed, signed access |
| Queue | Redis/Valkey-backed jobs | replace if scale demands it |
| Mesher | Gmsh | quality metrics and local refinement |
| Solver | CalculiX | linear static first |
| Observability | OpenTelemetry | correlated compile-to-solve traces |
| Deployment | containers | strict worker resource/network limits |

## Required proof before major infrastructure work

Do not build multi-tenant cloud infrastructure until the local engine can rebuild 25 reference parts, export STEP reliably, and provide repeatable FDM checks. Product risk is currently larger than scaling risk.
