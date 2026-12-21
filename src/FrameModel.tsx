import { useMemo } from 'react'
import * as THREE from 'three'
import { RoundedBox } from '@react-three/drei'
import type { Design } from './engineering'
import { materials } from './engineering'

export function createFrameGroup(d: Design) {
  const group = new THREE.Group()
  const mat = new THREE.MeshStandardMaterial({ color: materials[d.material].color, roughness: .52, metalness: .08 })
  const armLength = d.span / 2 - d.hubSize / 2
  const armGeo = new THREE.BoxGeometry(armLength, d.thickness, d.armWidth)
  const padGeo = new THREE.CylinderGeometry(d.motorDiameter * .62, d.motorDiameter * .62, d.thickness, 48)
  for (let i = 0; i < 4; i++) {
    const angle = Math.PI / 4 + i * Math.PI / 2
    const radius = d.hubSize / 2 + armLength / 2
    const arm = new THREE.Mesh(armGeo, mat)
    arm.position.set(Math.cos(angle) * radius, 0, Math.sin(angle) * radius)
    arm.rotation.y = -angle
    group.add(arm)
    const pad = new THREE.Mesh(padGeo, mat)
    pad.position.set(Math.cos(angle) * d.span / 2, 0, Math.sin(angle) * d.span / 2)
    group.add(pad)
  }
  const hub = new THREE.Mesh(new THREE.BoxGeometry(d.hubSize, d.thickness, d.hubSize), mat)
  group.add(hub)
  return group
}

export default function FrameModel({ design }: { design: Design }) {
  const group = useMemo(() => createFrameGroup(design), [design])
  return <>
    <primitive object={group} />
    <RoundedBox args={[design.hubSize * .55, design.thickness + 2, design.hubSize * .55]} radius={3} smoothness={4} position={[0, 1, 0]}>
      <meshStandardMaterial color="#171a18" roughness={.35} />
    </RoundedBox>
  </>
}

