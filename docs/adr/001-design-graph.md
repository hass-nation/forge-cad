# ADR-001: Versioned Design Graph as the source of truth

**Status:** Accepted  
**Date:** 2026-12-21

## Context

The prototype constructs display meshes directly. That cannot support stable editing, deterministic rebuilds, feature-level errors, semantic diffs, or reproducible simulation.

## Decision

ForgeCAD persists a versioned, topologically ordered Design Graph. Exact solids and display triangulations are derived artifacts.

Graph v0 begins with box, cylinder, transform, union, subtract, and intersect nodes. All physical values carry explicit units. Node IDs are stable and operations may reference only earlier nodes, making evaluation deterministic and error localization straightforward.

Every graph is validated and canonicalized before it can be evaluated or hashed.

## Consequences

- The OpenCascade worker will implement the graph evaluator rather than expose unrestricted kernel calls.
- Generated designs can use only schema-approved operations.
- Graph migrations are required whenever a breaking schema change ships.
- Content hashes can key geometry, mesh, simulation, and export caches.
- A feature cannot silently depend on mutable UI state.
