import {
  DESIGN_GRAPH_VERSION,
  nodeDependencies,
  type DesignGraph,
  type DesignNode,
  type Length,
  type Vec3,
} from './designGraph'

export type GraphIssue = {
  code:
    | 'schema_version'
    | 'invalid_id'
    | 'duplicate_id'
    | 'missing_dependency'
    | 'forward_reference'
    | 'invalid_dimension'
    | 'missing_result'
    | 'suppressed_result'
  message: string
  nodeId?: string
  path?: string
}

export type GraphValidation =
  | { ok: true; orderedNodes: readonly DesignNode[] }
  | { ok: false; issues: readonly GraphIssue[] }

const ID_PATTERN = /^[a-z][a-z0-9_-]{0,63}$/i

function checkLength(value: Length, path: string, nodeId: string, issues: GraphIssue[]) {
  if (value.unit !== 'mm' || !Number.isFinite(value.value) || value.value <= 0) {
    issues.push({
      code: 'invalid_dimension',
      nodeId,
      path,
      message: `${path} must be a finite, positive length in millimetres`,
    })
  }
}

function checkVector(vector: Vec3, path: string, nodeId: string, issues: GraphIssue[], positive: boolean) {
  vector.forEach((quantity, index) => {
    const valid = quantity.unit === 'mm' && Number.isFinite(quantity.value)
      && (!positive || quantity.value > 0)
    if (!valid) {
      issues.push({
        code: 'invalid_dimension',
        nodeId,
        path: `${path}[${index}]`,
        message: `${path}[${index}] must be ${positive ? 'positive and ' : ''}finite in millimetres`,
      })
    }
  })
}

export function validateDesignGraph(graph: DesignGraph): GraphValidation {
  const issues: GraphIssue[] = []
  const seen = new Map<string, DesignNode>()

  if (graph.schemaVersion !== DESIGN_GRAPH_VERSION) {
    issues.push({
      code: 'schema_version',
      message: `Unsupported Design Graph version: ${graph.schemaVersion}`,
      path: 'schemaVersion',
    })
  }

  for (const node of graph.nodes) {
    if (!ID_PATTERN.test(node.id)) {
      issues.push({ code: 'invalid_id', nodeId: node.id, message: 'Node ID must be URL-safe and at most 64 characters' })
    }
    if (seen.has(node.id)) {
      issues.push({ code: 'duplicate_id', nodeId: node.id, message: `Duplicate node ID: ${node.id}` })
      continue
    }

    for (const dependency of nodeDependencies(node)) {
      if (!seen.has(dependency)) {
        const existsLater = graph.nodes.some(candidate => candidate.id === dependency)
        issues.push({
          code: existsLater ? 'forward_reference' : 'missing_dependency',
          nodeId: node.id,
          message: existsLater
            ? `Node ${node.id} references ${dependency} before it is defined`
            : `Node ${node.id} references missing node ${dependency}`,
        })
      }
    }

    if (node.type === 'box') checkVector(node.size, 'size', node.id, issues, true)
    if (node.type === 'cylinder') {
      checkLength(node.radius, 'radius', node.id, issues)
      checkLength(node.height, 'height', node.id, issues)
    }
    if (node.type === 'transform') {
      checkVector(node.translation, 'translation', node.id, issues, false)
      node.rotation.forEach((angle, index) => {
        if (angle.unit !== 'deg' || !Number.isFinite(angle.value)) {
          issues.push({
            code: 'invalid_dimension',
            nodeId: node.id,
            path: `rotation[${index}]`,
            message: `rotation[${index}] must be finite in degrees`,
          })
        }
      })
    }

    seen.set(node.id, node)
  }

  const result = seen.get(graph.result)
  if (!result) {
    issues.push({ code: 'missing_result', message: `Result node does not exist: ${graph.result}`, path: 'result' })
  } else if (result.suppressed) {
    issues.push({ code: 'suppressed_result', nodeId: result.id, message: 'The result node cannot be suppressed' })
  }

  return issues.length ? { ok: false, issues } : { ok: true, orderedNodes: graph.nodes }
}
