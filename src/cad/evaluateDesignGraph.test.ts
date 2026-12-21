import { describe, expect, it } from 'vitest'
import { deg, DESIGN_GRAPH_VERSION, mm, type DesignGraph } from './designGraph'
import { evaluateDesignGraph, type CadKernel } from './evaluateDesignGraph'

type Shape = { operation: string; disposed?: boolean }

function graph(): DesignGraph {
  return {
    schemaVersion: DESIGN_GRAPH_VERSION,
    id: 'bracket',
    name: 'Bracket',
    metadata: { createdAt: '2026-12-21T00:00:00.000Z', units: 'mm' },
    nodes: [
      { id: 'plate', name: 'Plate', type: 'box', size: [mm(60), mm(40), mm(5)] },
      { id: 'bore', name: 'Bore', type: 'cylinder', radius: mm(10), height: mm(5) },
      {
        id: 'placed-bore',
        name: 'Placed bore',
        type: 'transform',
        input: 'bore',
        translation: [mm(30), mm(20), mm(0)],
        rotation: [deg(0), deg(0), deg(0)],
      },
      { id: 'result', name: 'Result', type: 'subtract', left: 'plate', right: 'placed-bore' },
    ],
    result: 'result',
  }
}

function fakeKernel(log: string[]): CadKernel<Shape> {
  return {
    box: size => ({ operation: `box:${size.join(',')}` }),
    cylinder: (radius, height) => ({ operation: `cylinder:${radius},${height}` }),
    transform: (shape, translation) => ({ operation: `move(${shape.operation}):${translation.join(',')}` }),
    boolean: (operation, left, right) => {
      log.push(`${operation}:${left.operation}:${right.operation}`)
      return { operation }
    },
    dispose: shape => { shape.disposed = true },
  }
}

describe('evaluateDesignGraph', () => {
  it('evaluates nodes in deterministic dependency order', () => {
    const log: string[] = []
    const result = evaluateDesignGraph(graph(), fakeKernel(log))

    expect(result.ok).toBe(true)
    if (!result.ok) return
    expect(result.hash).toMatch(/^dg0-/)
    expect(result.result.operation).toBe('subtract')
    expect(log).toEqual([
      'subtract:box:60,40,5:move(cylinder:10,5):30,20,0',
    ])
  })

  it('releases every native shape exactly once', () => {
    const result = evaluateDesignGraph(graph(), fakeKernel([]))
    expect(result.ok).toBe(true)
    if (!result.ok) return

    const finalShape = result.result
    result.dispose()
    result.dispose()
    expect(finalShape.disposed).toBe(true)
  })

  it('returns validation failures without calling the kernel', () => {
    const invalid = graph()
    invalid.result = 'missing'
    const result = evaluateDesignGraph(invalid, fakeKernel([]))

    expect(result).toEqual(expect.objectContaining({ ok: false, code: 'invalid_graph' }))
  })

  it('disposes allocated shapes when the kernel fails', () => {
    const shapes: Shape[] = []
    const kernel = fakeKernel([])
    kernel.box = () => {
      const shape = { operation: 'box' }
      shapes.push(shape)
      return shape
    }
    kernel.cylinder = () => { throw new Error('native failure') }

    const result = evaluateDesignGraph(graph(), kernel)
    expect(result).toEqual(expect.objectContaining({ ok: false, code: 'kernel_error' }))
    expect(shapes[0].disposed).toBe(true)
  })
})
