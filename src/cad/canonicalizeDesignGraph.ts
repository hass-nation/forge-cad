import type { DesignGraph } from './designGraph'
import { validateDesignGraph } from './validateDesignGraph'

function stableValue(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(stableValue)
  if (value && typeof value === 'object') {
    return Object.fromEntries(
      Object.entries(value as Record<string, unknown>)
        .filter(([, item]) => item !== undefined)
        .sort(([left], [right]) => left.localeCompare(right))
        .map(([key, item]) => [key, stableValue(item)]),
    )
  }
  return value
}

/** Stable JSON used for cache keys, diffs, artifacts, and reproducible builds. */
export function canonicalizeDesignGraph(graph: DesignGraph): string {
  const validation = validateDesignGraph(graph)
  if (!validation.ok) {
    throw new Error(`Cannot canonicalize an invalid Design Graph: ${validation.issues.map(i => i.code).join(', ')}`)
  }
  return JSON.stringify(stableValue(graph))
}

/** Lightweight deterministic hash. Replace with SHA-256 at the artifact boundary. */
export function designGraphHash(graph: DesignGraph): string {
  const input = canonicalizeDesignGraph(graph)
  let hash = 0x811c9dc5
  for (let index = 0; index < input.length; index += 1) {
    hash ^= input.charCodeAt(index)
    hash = Math.imul(hash, 0x01000193)
  }
  return `dg0-${(hash >>> 0).toString(16).padStart(8, '0')}`
}
