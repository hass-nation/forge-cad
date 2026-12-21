import { describe, expect, it } from 'vitest'
import { canonicalizeDesignGraph, designGraphHash } from './canonicalizeDesignGraph'
import { deg, DESIGN_GRAPH_VERSION, mm, type DesignGraph } from './designGraph'
import { validateDesignGraph } from './validateDesignGraph'

const validGraph = (): DesignGraph => ({
  schemaVersion: DESIGN_GRAPH_VERSION,
  id: 'motor-mount',
  name: 'Motor mount',
  metadata: { createdAt: '2026-12-21T00:00:00.000Z', units: 'mm' },
  nodes: [
    { id: 'plate', name: 'Base plate', type: 'box', size: [mm(60), mm(40), mm(5)] },
    { id: 'bore', name: 'Motor bore', type: 'cylinder', radius: mm(10), height: mm(5) },
    {
      id: 'center-bore',
      name: 'Centre bore',
      type: 'transform',
      input: 'bore',
      translation: [mm(30), mm(20), mm(0)],
      rotation: [deg(0), deg(0), deg(0)],
    },
    { id: 'result', name: 'Finished mount', type: 'subtract', left: 'plate', right: 'center-bore' },
  ],
  result: 'result',
})

describe('validateDesignGraph', () => {
  it('accepts a valid, topologically ordered graph', () => {
    expect(validateDesignGraph(validGraph())).toEqual({ ok: true, orderedNodes: validGraph().nodes })
  })

  it('rejects missing dependencies without throwing', () => {
    const graph = validGraph()
    graph.nodes = graph.nodes.map(node => node.id === 'result' && node.type === 'subtract'
      ? { ...node, right: 'does-not-exist' }
      : node)

    const result = validateDesignGraph(graph)
    expect(result.ok).toBe(false)
    if (!result.ok) expect(result.issues).toContainEqual(expect.objectContaining({ code: 'missing_dependency' }))
  })

  it('rejects non-positive primitive dimensions', () => {
    const graph = validGraph()
    graph.nodes = [{ id: 'bad', name: 'Bad box', type: 'box', size: [mm(10), mm(0), mm(2)] }]
    graph.result = 'bad'

    const result = validateDesignGraph(graph)
    expect(result.ok).toBe(false)
    if (!result.ok) expect(result.issues).toContainEqual(expect.objectContaining({ code: 'invalid_dimension' }))
  })

  it('rejects forward references to preserve deterministic evaluation order', () => {
    const graph = validGraph()
    graph.nodes = [...graph.nodes].reverse()

    const result = validateDesignGraph(graph)
    expect(result.ok).toBe(false)
    if (!result.ok) expect(result.issues.some(issue => issue.code === 'forward_reference')).toBe(true)
  })
})

describe('canonical Design Graph', () => {
  it('is stable across object key insertion order', () => {
    const graph = validGraph()
    const reordered = JSON.parse(JSON.stringify(graph)) as DesignGraph
    reordered.metadata = { units: 'mm', createdAt: graph.metadata.createdAt }

    expect(canonicalizeDesignGraph(reordered)).toBe(canonicalizeDesignGraph(graph))
    expect(designGraphHash(reordered)).toBe(designGraphHash(graph))
  })

  it('refuses to hash invalid geometry programs', () => {
    const graph = validGraph()
    graph.result = 'missing'
    expect(() => designGraphHash(graph)).toThrow('invalid Design Graph')
  })
})
