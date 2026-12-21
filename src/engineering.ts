export type MaterialKey = 'pla' | 'petg' | 'nylon'

export const materials = {
  pla: { name: 'PLA+', density: 1.24, strength: 52, modulus: 3500, cost: 22, color: '#d7ff3f' },
  petg: { name: 'PETG', density: 1.27, strength: 48, modulus: 2100, cost: 26, color: '#46d9ff' },
  nylon: { name: 'Nylon-CF', density: 1.15, strength: 76, modulus: 6200, cost: 58, color: '#ff8f45' },
} satisfies Record<MaterialKey, { name: string; density: number; strength: number; modulus: number; cost: number; color: string }>

export type Design = {
  span: number; armWidth: number; thickness: number; hubSize: number;
  motorDiameter: number; payload: number; material: MaterialKey; infill: number
}

export function analyse(d: Design) {
  const mat = materials[d.material]
  const armLength = Math.max(10, d.span / 2 - d.hubSize / 2)
  const hubVolume = d.hubSize ** 2 * d.thickness
  const armsVolume = 4 * armLength * d.armWidth * d.thickness
  const motorPads = 4 * Math.PI * (d.motorDiameter * .62) ** 2 * d.thickness
  const overlap = 4 * d.armWidth * d.thickness * d.motorDiameter * .45
  const volumeMm3 = hubVolume + armsVolume + motorPads - overlap
  const effectiveVolume = volumeMm3 * (.28 + .72 * d.infill / 100)
  const mass = effectiveVolume / 1000 * mat.density
  const forcePerArm = (d.payload + mass / 1000) * 9.81 * 2.5 / 4
  const sectionModulus = d.armWidth * d.thickness ** 2 / 6
  const stress = forcePerArm * armLength / sectionModulus
  const safetyFactor = mat.strength / stress
  const inertia = d.armWidth * d.thickness ** 3 / 12
  const deflection = forcePerArm * armLength ** 3 / (3 * mat.modulus * inertia)
  const printHours = effectiveVolume / 1000 / 7.5
  const cost = mass / 1000 * mat.cost
  const bedFit = d.span + d.motorDiameter * .24 <= 220
  return { mass, stress, safetyFactor, deflection, printHours, cost, bedFit, volumeMm3 }
}

