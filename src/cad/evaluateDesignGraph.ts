import type { DesignGraph, DesignNode } from './designGraph'
import { designGraphHash } from './canonicalizeDesignGraph'
import { validateDesignGraph } from './validateDesignGraph'

export type KernelBoolean = 'union' | 'subtract' | 'intersect'

export interface CadKernel<Shape> {
  box(size: readonly [number, number, number]): Shape
  cylinder(radius: number, height: number): Shape
  transform(
    shape: Shape,
    translation: readonly [number, number, number],
    rotationDegrees: readonly [number, number, number],
  ): Shape
  boolean(operation: KernelBoolean, left: Shape, right: Shape): Shape
  dispose(shape: Shape): void
}

export type EvaluationFailure = {
  ok: false
  nodeId?: string
  code: 'invalid_graph' | 'kernel_error' | 'missing_shape'
  message: string
  cause?: unknown
}

export type EvaluationSession<Shape> = {
  ok: true
  hash: string
  result: Shape
  /** Release every native shape allocated while evaluating this graph. */
  dispose(): void
}

function dimensions(node: DesignNode): readonly number[] {
  if (node.type === 'box') return node.size.map(item => item.value)
  if (node.type === 'cylinder') return [node.radius.value, node.height.value]
  return []
}

export function evaluateDesignGraph<Shape>(
  graph: DesignGraph,
  kernel: CadKernel<Shape>,
): EvaluationSession<Shape> | EvaluationFailure {
  const validation = validateDesignGraph(graph)
  if (!validation.ok) {
    return {
      ok: false,
      code: 'invalid_graph',
      message: validation.issues.map(issue => issue.message).join('; '),
    }
  }

  const shapes = new Map<string, Shape>()
  const allocated: Shape[] = []

  try {
    for (const node of validation.orderedNodes) {
      if (node.suppressed) continue

      let shape: Shape
      if (node.type === 'box') {
        shape = kernel.box(dimensions(node) as [number, number, number])
      } else if (node.type === 'cylinder') {
        shape = kernel.cylinder(node.radius.value, node.height.value)
      } else if (node.type === 'transform') {
        const input = shapes.get(node.input)
        if (!input) return missingShape(node.id, node.input, allocated, kernel)
        shape = kernel.transform(
          input,
          node.translation.map(item => item.value) as [number, number, number],
          node.rotation.map(item => item.value) as [number, number, number],
        )
      } else {
        const left = shapes.get(node.left)
        const right = shapes.get(node.right)
        if (!left) return missingShape(node.id, node.left, allocated, kernel)
        if (!right) return missingShape(node.id, node.right, allocated, kernel)
        shape = kernel.boolean(node.type, left, right)
      }

      shapes.set(node.id, shape)
      allocated.push(shape)
    }

    const result = shapes.get(graph.result)
    if (!result) return missingShape(undefined, graph.result, allocated, kernel)

    let disposed = false
    return {
      ok: true,
      hash: designGraphHash(graph),
      result,
      dispose() {
        if (disposed) return
        disposed = true
        for (const shape of [...allocated].reverse()) kernel.dispose(shape)
      },
    }
  } catch (cause) {
    for (const shape of [...allocated].reverse()) kernel.dispose(shape)
    return {
      ok: false,
      code: 'kernel_error',
      message: cause instanceof Error ? cause.message : 'CAD kernel evaluation failed',
      cause,
    }
  }
}

function missingShape<Shape>(
  nodeId: string | undefined,
  dependency: string,
  allocated: Shape[],
  kernel: CadKernel<Shape>,
): EvaluationFailure {
  for (const shape of [...allocated].reverse()) kernel.dispose(shape)
  return {
    ok: false,
    nodeId,
    code: 'missing_shape',
    message: `Node ${nodeId ?? 'result'} depends on unavailable shape ${dependency}`,
  }
}
