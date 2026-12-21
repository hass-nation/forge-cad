# ForgeCAD — Master Project Plan

> **Mission:** make mechanical design programmable, verifiable, and accessible: requirements in, editable manufacturing-ready geometry out.

**Status:** Phase 0 prototype  
**Planning horizon:** 12 months  
**Initial vertical:** functional parts for FDM 3D printing  
**North-star workflow:** `requirements → constrained design graph → exact solid → engineering checks → simulation → manufacturing package`

---

## 1. Product thesis

Traditional CAD requires users to know *how* to draw a part before they can evaluate whether it satisfies the problem. Image-to-3D systems produce attractive meshes but not editable, dimensionally exact, manufacturable engineering models.

ForgeCAD reverses that workflow. The user specifies intent, constraints, interfaces, loads, material, process, and budget. ForgeCAD builds a transparent parametric feature tree, validates every operation, runs deterministic engineering checks, and explains why the design passes or fails.

The defensible product is not a chat box. It is the **design compiler** between ambiguous requirements and verifiable geometry.

### Product principles

1. **Exact geometry over decorative meshes.** B-rep solids are the source of truth.
2. **AI proposes; deterministic systems verify.** No model claim counts as an engineering result.
3. **Everything stays editable.** Generated designs expose dimensions, constraints, features, and assumptions.
4. **Evidence travels with the design.** Every export includes checks, solver inputs, results, and provenance.
5. **One narrow manufacturing process first.** Win FDM functional parts before CNC, sheet metal, or assemblies.
6. **Fast feedback before high fidelity.** Analytical checks run instantly; FEA runs when needed.
7. **Reproducible by default.** The same design graph and engine version must produce the same solid.

---

## 2. Target customer and wedge

### Initial user

A robotics, hardware-startup, university-lab, or maker-team engineer who repeatedly needs brackets, mounts, enclosures, adapters, plates, and structural frames but cannot justify a dedicated mechanical engineer for every iteration.

### Initial job to be done

> “Create a printable functional part that connects these interfaces, survives this load, fits this printer, and can be revised quickly.”

### First ten design families

1. L-brackets and gusseted brackets
2. Motor and bearing mounts
3. Sensor and camera mounts
4. Electronics enclosures
5. Adapter plates
6. Tube and extrusion clamps
7. Drone and robot frames
8. Gearbox or actuator covers
9. Cable guides and strain relief
10. Parametric jigs and fixtures

### Explicit non-goals for v1

- Safety-critical certification
- Free-form industrial styling
- Full assembly kinematics
- General-purpose replacement for SolidWorks
- Automatic design of pressure vessels, implants, aircraft, or other regulated hardware
- Inventing material properties without a traceable source

---

## 3. User journey

1. **Define:** user enters requirements or selects a design-family template.
2. **Clarify:** ForgeCAD identifies missing constraints and asks bounded questions.
3. **Compile:** requirements become a typed Design Specification.
4. **Generate:** a planner produces a feature graph using an allow-listed CAD DSL.
5. **Build:** the geometry kernel evaluates the graph into an exact B-rep solid.
6. **Inspect:** user edits dimensions, constraints, materials, and features.
7. **Check:** geometry, printability, cost, and analytical load checks update immediately.
8. **Simulate:** the user selects faces, fixtures, and loads; the backend meshes and solves.
9. **Optimize:** ForgeCAD proposes parameter changes, with before/after evidence.
10. **Release:** the user exports STEP/STL/3MF, drawings, a BOM, and a signed verification report.

---

## 4. System architecture

```text
React/TypeScript workbench
  ├── 3D viewport + selection + measurements
  ├── requirements editor
  ├── feature tree / parameter table
  └── analysis and manufacturing panels
              │
              ▼
Design Compiler (typed intermediate representation)
  ├── Requirement schema
  ├── Constraint solver
  ├── CAD DSL validator
  ├── Feature dependency graph
  └── deterministic evaluator
              │
       ┌──────┴────────┐
       ▼               ▼
Geometry worker       Cloud services
OpenCascade.js/WASM   ├── API + auth
B-rep + STEP/STL      ├── projects/versioning
                      ├── AI planning gateway
                      ├── Gmsh meshing workers
                      ├── CalculiX solver workers
                      └── object storage + job queue
```

### Frontend

- React + TypeScript
- React Three Fiber for visualization only
- Web Workers for geometry evaluation
- OpenCascade.js custom WASM build for B-rep construction and STEP exchange
- Zustand or equivalent small state store
- IndexedDB for local drafts and offline recovery
- Monaco-based DSL/feature inspector when code editing is introduced

### Backend

- Python/FastAPI for geometry-analysis orchestration and scientific integrations
- PostgreSQL for projects, revisions, jobs, materials, and audit records
- S3-compatible object storage for STEP, meshes, results, and reports
- Redis/Valkey-backed queue for mesh and solver jobs
- Isolated containers with CPU/memory/time limits
- OpenTelemetry traces across compile, geometry, mesh, and solve stages

### Engineering pipeline

- OpenCascade/OCCT: exact solids, booleans, fillets, STEP import/export, shape healing
- Gmsh: surface and tetrahedral meshing, quality metrics, local refinement
- CalculiX: linear static first; modal and thermal later
- 3MF/STL export for additive manufacturing
- AP242 STEP target for richer metadata when supported

### AI boundary

The model may produce only:

- a typed requirement document;
- calls to an allow-listed feature DSL;
- bounded parameter suggestions;
- explanations grounded in computed results.

The model may not directly emit executable Python, arbitrary shell commands, raw solver verdicts, or unvalidated geometry.

---

## 5. Core data model

### Design Specification

- units and coordinate system
- design-family identifier
- functional description
- interface geometry and keep-out zones
- named dimensions with ranges
- material and process
- load cases and safety targets
- manufacturing constraints
- cost and mass objectives
- assumptions and unresolved questions

### Design Graph

A directed acyclic graph of typed features:

- primitive/sketch
- constraint
- pad/extrude
- revolve
- boolean
- hole/pattern
- fillet/chamfer
- shell
- datum/coordinate frame
- import/reference geometry
- measurement/assertion

Every node stores stable ID, inputs, parameters, units, engine version, status, warnings, and provenance.

### Revision

A revision points to a design specification, design graph, geometry artifact hashes, analysis runs, exports, author, parent revision, and immutable toolchain versions.

### Analysis Run

- revision hash
- mesh settings and mesh-quality report
- material card
- fixtures and loads bound to persistent face selections
- solver/input versions
- convergence status
- result artifact hashes
- derived metrics
- warnings and limitations

---

## 6. Engineering roadmap

### Phase 0 — Interactive proof (complete)

**Goal:** show the product loop.

- Requirement prompt mapped to explicit parameters
- Editable drone-frame geometry
- Live analytical mass/stress/deflection/cost estimates
- Material selection and print-bed check
- Browser 3D preview
- STL export

**Exit:** a viewer understands the thesis in under two minutes.

### Phase 1 — Exact parametric CAD foundation (Weeks 1–6)

- Replace overlapping Three.js meshes with OpenCascade.js B-rep solids
- Define versioned Design Graph schema and JSON serialization
- Implement primitives, sketches, extrude, boolean, hole, fillet, chamfer, shell, and patterns
- Add feature tree, parameter table, undo/redo, rebuild status, and error localization
- Implement exact mass properties and bounding boxes
- Export valid STEP and watertight STL
- Add deterministic golden-model tests

**Exit criteria**

- 25 reference parts rebuild deterministically
- STEP files reopen successfully in at least two independent CAD applications
- 100 repeated builds produce identical topology/geometry hashes where stable
- Invalid operations identify the failing feature instead of crashing the app

### Phase 2 — Manufacturing-aware FDM vertical (Weeks 7–12)

- Printer profiles: bed, nozzle, layer height, materials
- Wall, hole, bridge, overhang, clearance, and minimum-feature checks
- Orientation suggestions and support-volume estimate
- 3MF export with units and metadata
- Cost/time estimator calibrated against real slicer outputs
- Template library for the first ten design families
- Design-rule explanations linked to affected faces

**Exit criteria**

- 90% of a 100-part benchmark receives the expected rule findings
- Dimensioned calibration parts print within documented tolerance
- Time and material estimates are within 15% of the reference slicer on benchmark parts

### Phase 3 — Requirement compiler and constrained generation (Weeks 13–18)

- JSON Schema for typed requirements
- Clarification-question engine
- CAD DSL with static typing, units, limits, and allow-listed operations
- Retrieval of relevant templates and manufacturing rules
- LLM planner producing DSL, never kernel calls
- Compile/repair loop using structured geometry errors
- “Why this dimension?” provenance UI
- Prompt-injection and resource-exhaustion test suite

**Exit criteria**

- 70% first-pass success on a private 100-task benchmark
- 90% success within two repair iterations
- Zero arbitrary-code execution paths
- Every generated dimension is tied to a requirement, rule, or explicit assumption

### Phase 4 — Analysis pipeline (Weeks 19–26)

- Face selection and persistent load/fixture references
- Gmsh tetrahedral meshing service
- Mesh-quality metrics and automatic refinement
- CalculiX linear-static worker
- Displacement, von Mises stress, principal stress, and safety-factor visualization
- Solver convergence and singularity diagnostics
- Analytical beam/plate checks used as independent sanity checks
- Downloadable solver deck and result files

**Exit criteria**

- Correlation against published verification cases within stated tolerances
- Mesh-convergence study stored with every serious result
- Failed or unconverged analyses never produce a green verdict
- Reproducible run from exported bundle

### Phase 5 — Optimization and design comparison (Weeks 27–34)

- Parameter sweeps and sensitivity analysis
- Multi-objective optimization: mass, safety factor, cost, print time
- Constraint-aware Bayesian or evolutionary optimization
- Visual revision diff for parameters, features, geometry, and analysis metrics
- Suggested reinforcements and material substitutions
- Human approval required before applying optimized changes

**Exit criteria**

- Demonstrate at least 20% mass reduction at equal safety target on benchmark parts
- Optimization resumes after worker interruption
- Every candidate is reproducible and linked to its solver evidence

### Phase 6 — Collaboration and commercial beta (Weeks 35–42)

- Accounts, organizations, projects, roles, and invitations
- Branch-like revisions, comments, design review, and release states
- Shareable read-only viewer
- Usage metering and billing
- Private-project encryption, signed URLs, retention controls, and audit log
- Hosted queues with fair-use limits and priority tiers
- Reliability dashboard and support workflow

**Exit criteria**

- Five design partners use ForgeCAD on real weekly tasks
- 99.5% API availability during beta
- No cross-tenant access in external security review
- A new user completes a verified part without founder assistance

### Phase 7 — Production v1 (Weeks 43–52)

- Hardened onboarding and example projects
- Manufacturing report and design-review PDF
- Public API and Python/TypeScript SDKs
- CI action to rebuild and verify design revisions
- Team administration, SSO on enterprise plan
- Backup/restore drills, incident runbooks, and status page
- Documentation, tutorials, and benchmark publication
- Launch with case studies from design partners

**Exit criteria**

- 20 active design teams
- 40% week-8 team retention
- 50% of created projects reach a successful export
- Median simple rebuild under 500 ms after WASM initialization
- Median queued linear-static job under 90 seconds
- At least three customers paying before broad launch

---

## 7. Repository evolution

```text
forge-cad/
  apps/
    web/                 # CAD workbench
    api/                 # auth, projects, orchestration
  packages/
    design-ir/           # schemas, units, graph, migrations
    cad-kernel/          # OpenCascade.js wrapper
    cad-dsl/             # parser, type checker, compiler
    viewer/              # rendering and selection
    manufacturing/       # FDM rules and estimates
    ui/                  # shared components
  services/
    mesh-worker/         # Gmsh
    solver-worker/       # CalculiX
    report-worker/       # verification packages
  benchmarks/
    geometry/
    manufacturing/
    generation/
    simulation/
  docs/
    architecture/
    adr/
    verification/
    security/
  infra/
    containers/
    terraform/
  examples/
```

Keep the current single Vite application until Phase 1 primitives work. Move to the monorepo only when there are at least two deployable applications or shared packages; avoid premature structure.

---

## 8. Verification strategy

### Geometry

- Unit tests for every feature operation
- Property-based tests over valid parameter ranges
- Golden STEP/B-rep fixtures
- Shape-validity, manifold, volume, centroid, and surface-area assertions
- Import/export round trips
- Fuzzing for booleans and fillets

### Simulation

- CalculiX verification examples
- Closed-form beam, plate, and torsion comparisons
- Mesh-convergence tests
- Conservation/equilibrium checks
- Cross-check selected cases in a second solver
- Explicit separation of “solver completed,” “converged,” and “validated”

### Generation

Create a versioned benchmark with:

- requirement completeness;
- compile success;
- geometry validity;
- rule compliance;
- target dimension accuracy;
- analysis correctness;
- number of repair turns;
- latency and cost;
- human preference;
- unsafe overclaim rate.

Never tune on the hidden evaluation split.

### CI gates

- format, lint, types, and unit tests
- deterministic geometry benchmark
- WASM bundle-size budget
- dependency and container scanning
- solver regression subset
- preview deployment
- nightly extended geometry and analysis suites

---

## 9. Security and safety

### Threats

- Prompt injection through imported files or project text
- Arbitrary code generation and execution
- Geometry “zip bombs” and pathological kernel operations
- Solver denial-of-service
- Malicious STEP/mesh uploads
- Cross-tenant artifact access
- Leaking proprietary designs to model providers
- False confidence in engineering verdicts

### Controls

- No arbitrary generated code execution
- Typed DSL with operation, count, dimension, and runtime limits
- Separate browser, API, mesher, and solver trust boundaries
- Sandboxed workers without outbound network access
- Content-addressed immutable artifacts
- File-type verification and parser limits
- Per-tenant authorization checks at every object boundary
- Redacted/private model-provider mode and clear data policy
- Visible assumptions, limitations, convergence, and evidence
- “Not validated” state as the default
- Safety-critical use excluded until a separate assurance program exists

---

## 10. Product metrics

### Activation

- Time to first valid solid
- Time to first successful export
- Percentage completing a template workflow
- Percentage resolving all blocking checks

### Value

- Design iterations saved
- Time from requirements to printable part
- Percentage of generated designs retained after editing
- Manufacturing-check precision/recall
- Successful print rate reported by users

### Reliability

- Geometry rebuild success
- Kernel crash rate
- STEP round-trip success
- Mesh success and solver convergence
- p50/p95 rebuild and analysis latency

### Business

- Weekly active teams
- Projects per active team
- Free-to-paid conversion
- Gross margin after compute
- Week-4/week-8 retention
- Expansion from individual to team seats

**North-star metric:** verified manufacturing packages exported per active team per month.

---

## 11. Business model

### Open-source core

- Design IR and migrations
- Core CAD DSL
- Local browser workbench
- Basic FDM checks
- Local STEP/STL export
- Reproducible examples and benchmarks

### Hosted product

- AI requirement compilation
- Cloud meshing and simulation
- Optimization
- Collaboration, review, history, and sharing
- Hosted artifact storage
- Private template libraries
- Organization controls, audit, SSO, support

### Candidate pricing to test

- **Free:** local projects, community templates, limited cloud jobs
- **Pro — $39–79/user/month:** private projects, AI generation, monthly analysis credits
- **Team — $149–299/workspace/month:** shared libraries, reviews, more compute
- **Enterprise:** SSO, private deployment, retention controls, SLA, custom validation

Do not finalize pricing from theory. Run willingness-to-pay interviews and paid pilots during Phases 2–4.

---

## 12. Go-to-market

### Design-partner program

Recruit 10 teams from robotics clubs, hardware accelerators, university labs, drone builders, and small automation integrators. Require each partner to contribute:

- five recurring part briefs;
- reference geometry or expected dimensions;
- actual print outcomes;
- a monthly recorded workflow review;
- permission to publish anonymized benchmark results.

### Launch content

- “Prompt to STEP, with every operation inspectable”
- 50-part manufacturability benchmark
- ForgeCAD vs decorative text-to-3D comparison
- Mass optimization with mesh-convergence evidence
- Git-style visual diff between mechanical revisions
- Reproducible public solver cases

### Funding milestones

**Pre-seed-ready evidence**

- exact CAD engine and STEP export working;
- 100-task benchmark with honest results;
- five active design partners;
- three paid pilots or strong letters of intent;
- a repeatable workflow saving at least 50% design time;
- clear compute economics.

Investors should see a technical moat (design compiler + verification data), a narrow entry market, and a credible expansion path—not a general “AI for CAD” claim.

---

## 13. Team plan

### Months 0–3

- Founder/full-stack technical lead
- Part-time mechanical/FEA advisor
- 5–10 design partners

### Months 4–8

- Geometry/kernel engineer
- Simulation engineer
- Product/frontend engineer
- Founder handles design partners and fundraising

### Months 9–12

- Backend/platform engineer
- Developer relations or applications engineer
- Security consultant before commercial beta

First specialist hire should follow the hardest validated bottleneck. Do not hire a large ML team before the typed compiler and benchmarks prove that model capability is the limiting factor.

---

## 14. Major risks and kill criteria

| Risk | Early signal | Mitigation / kill test |
|---|---|---|
| Generated CAD fails too often | <70% benchmark success after repair | Narrow design families; template-first compiler |
| Geometry kernel instability | frequent boolean/fillet failures | constrain operations; server fallback; kernel engineer |
| FEA creates false confidence | poor verification correlation | keep checks advisory; publish validation envelopes |
| Users prefer existing CAD plugins | low weekly retention | integrate/export first; interview churned users |
| Compute destroys margins | solver cost >20% revenue | quotas, local checks, cached artifacts, paid compute |
| No willingness to pay | pilots refuse even small payment | stop broad build; change segment or wedge |
| “AI CAD” becomes commoditized | competitors match generation | differentiate on verification, provenance, benchmarks |
| Scope expands too early | roadmap churn, incomplete core | FDM-only gate through Phase 4 |

**Pause or pivot** if, after Phase 3, fewer than three of ten design partners use ForgeCAD weekly or no partner will pay for the workflow.  
**Continue aggressively** if five partners repeatedly export parts, median design time falls by 50%, and generated designs require only bounded parameter edits.

---

## 15. Immediate six-week backlog

### Week 1

- Record five canonical user stories and acceptance tests
- Freeze Design Graph v0 schema
- Add Vitest and Playwright
- Create 10 golden reference parts
- Write ADR-001: B-rep source of truth

### Week 2

- Integrate OpenCascade.js in a Web Worker
- Build box, cylinder, extrude, and boolean operations
- Add shape validation and structured errors
- Render triangulation derived from the B-rep

### Week 3

- Add holes, patterns, fillets, and chamfers
- Implement parameter dependency tracking
- Add rebuild cancellation and worker recovery
- Measure cold-start, rebuild latency, and bundle size

### Week 4

- Implement feature tree and parameter editor
- Add undo/redo and JSON save/load
- Add exact volume, mass, area, and bounding box
- Build geometry regression tests

### Week 5

- Add STEP and watertight STL export
- Test round trips in FreeCAD and another CAD tool
- Add download manifest with engine/version hashes
- Document unsupported geometry cases

### Week 6

- Ship five usable templates
- Run 25-part acceptance benchmark
- Publish results and failure taxonomy
- Recruit first five design partners
- Decide Phase 2 scope from observed failures

---

## 16. Definition of done for v1

A release is v1 only when a target user can:

1. describe or select a supported functional part;
2. receive an exact, editable parametric solid;
3. see every assumption and generated feature;
4. modify dimensions without corrupting the model;
5. run traceable manufacturing and structural checks;
6. inspect mesh quality, convergence, and limitations;
7. compare revisions;
8. export STEP plus a fabrication format;
9. reproduce the result from a versioned project bundle;
10. complete the workflow on a real part without founder assistance.

Anything less is a prototype or beta and should be labeled honestly.
