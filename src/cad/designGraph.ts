/**
 * ForgeCAD Design Graph v0.
 *
 * The graph is the canonical, serializable source of truth. Geometry produced
 * by a CAD kernel is a derived artifact and can always be rebuilt from here.
 */

export const DESIGN_GRAPH_VERSION = '0.1.0' as const

export type Length = { value: number; unit: 'mm' }
export type Angle = { value: number; unit: 'deg' }

export const mm = (value: number): Length => ({ value, unit: 'mm' })
export const deg = (value: number): Angle => ({ value, unit: 'deg' })

export type Vec3 = readonly [Length, Length, Length]
export type AngleVec3 = readonly [Angle, Angle, Angle]

type NodeBase = {
  id: string
  name: string
  suppressed?: boolean
  provenance?: {
    source: 'user' | 'template' | 'generator' | 'optimizer'
    reason?: string
  }
}

export type BoxNode = NodeBase & {
  type: 'box'
  size: Vec3
}

export type CylinderNode = NodeBase & {
  type: 'cylinder'
  radius: Length
  height: Length
}

export type TransformNode = NodeBase & {
  type: 'transform'
  input: string
  translation: Vec3
  rotation: AngleVec3
}

export type BooleanNode = NodeBase & {
  type: 'union' | 'subtract' | 'intersect'
  left: string
  right: string
}

export type DesignNode = BoxNode | CylinderNode | TransformNode | BooleanNode

export type DesignGraph = {
  schemaVersion: typeof DESIGN_GRAPH_VERSION
  id: string
  name: string
  nodes: readonly DesignNode[]
  result: string
  metadata: {
    createdAt: string
    units: 'mm'
    generator?: { name: string; version: string }
  }
}

export function nodeDependencies(node: DesignNode): readonly string[] {
  if (node.type === 'transform') return [node.input]
  if (node.type === 'union' || node.type === 'subtract' || node.type === 'intersect') {
    return [node.left, node.right]
  }
  return []
}
