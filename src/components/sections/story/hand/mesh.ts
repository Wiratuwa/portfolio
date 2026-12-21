// The hand as one smooth skinned surface, built in code. No model files.
// Palm faces the camera, fingers up, thumb on the left; the origin is the wrist.
import { Bone, BufferAttribute, Group, Object3D, Skeleton, SkinnedMesh, Vector3 } from "three"

import { skinMaterial } from "./skin"
import { polygonize, type Field } from "./surface"

/** Knuckle position, three bone lengths, radii from knuckle to tip, and the open fan. */
const FINGERS = [
  { at: [-0.43, 1.0, 0], bones: [0.46, 0.33, 0.27], radii: [0.133, 0.118, 0.106, 0.095], spread: 0.16 },
  { at: [-0.13, 1.08, 0], bones: [0.51, 0.37, 0.29], radii: [0.136, 0.12, 0.108, 0.097], spread: 0.04 },
  { at: [0.17, 1.05, 0], bones: [0.47, 0.34, 0.28], radii: [0.131, 0.116, 0.104, 0.093], spread: -0.08 },
  { at: [0.45, 0.94, 0], bones: [0.37, 0.27, 0.24], radii: [0.117, 0.103, 0.093, 0.083], spread: -0.21 },
]
const THUMB = { at: [-0.45, 0.34, 0.07], bones: [0.44, 0.36, 0.3], radii: [0.215, 0.16, 0.128, 0.108] }

type Cone = { a: Vector3; b: Vector3; ra: number; rb: number }

const cone = (a: number[], b: number[], ra: number, rb: number): Cone => ({
  a: new Vector3(...a),
  b: new Vector3(...b),
  ra,
  rb,
})

/** The palm: a few soft rays from the wrist to the knuckles, and the pad of the thumb. */
const PALM: Cone[] = [
  cone([0, -0.18, 0], [0, 0.3, 0], 0.31, 0.36),
  ...FINGERS.map((f) => cone([f.at[0] * 0.55, 0.22, 0], [f.at[0], f.at[1] - 0.04, 0], 0.22, f.radii[0] * 1.08)),
  cone([-0.08, 0.2, 0.04], [-0.42, 0.42, 0.08], 0.25, 0.19),
  cone([-0.42, 0.5, 0.02], [-0.4, 0.92, 0], 0.13, 0.11),
]

/** The palm is flatter than it is wide. */
const FLAT = 1.3

/** Position along the cone's axis (0 to 1) and the distance from that axis. */
function project(c: Cone, x: number, y: number, z: number, from = 0) {
  const dx = c.b.x - c.a.x
  const dy = c.b.y - c.a.y
  const dz = c.b.z - c.a.z
  const length2 = dx * dx + dy * dy + dz * dz
  const raw = ((x - c.a.x) * dx + (y - c.a.y) * dy + (z - c.a.z) * dz) / length2
  const t = Math.min(1, Math.max(from, raw))
  const distance = Math.hypot(x - c.a.x - dx * t, y - c.a.y - dy * t, z - c.a.z - dz * t)
  return { t, distance, radius: c.ra + (c.rb - c.ra) * Math.max(0, t), length: Math.sqrt(length2) }
}

const distanceTo = (c: Cone, x: number, y: number, z: number) => {
  const p = project(c, x, y, z)
  return p.distance - p.radius
}

/** A union with a rounded crease of size `k`. */
const blend = (a: number, b: number, k: number) => {
  const h = Math.max(0, k - Math.abs(a - b)) / k
  return Math.min(a, b) - h * h * k * 0.25
}

const smooth = (from: number, to: number, v: number) => {
  const t = Math.min(1, Math.max(0, (v - from) / (to - from)))
  return t * t * (3 - 2 * t)
}

export type Rig = {
  root: Group
}

export function buildHand(cell = 0.032): Rig {
  const palmBone = new Bone()
  const bones: Bone[] = [palmBone]
  /** Per digit (thumb first), its three bones. */
  const chains: Bone[][] = []

  const digit = (d: number, at: number[], lengths: number[]) => {
    let parent = palmBone
    const chain = lengths.map((_, i) => {
      const bone = new Bone()
      bone.name = `joint-${d}-${i}`
      if (i === 0) bone.position.set(at[0], at[1], at[2])
      else bone.position.y = lengths[i - 1]
      parent.add(bone)
      bones.push(bone)
      parent = bone
      return bone
    })
    const tip = new Object3D()
    tip.name = `tip-${d}`
    tip.position.y = lengths[2]
    chain[2].add(tip)
    chains.push(chain)
    return { chain, tip }
  }

  // The pose the surface is built in: open, with the fingers fanned so none touch.
  const thumb = digit(0, THUMB.at, THUMB.bones)
  thumb.chain[0].rotation.set(0.1, 0.6, 0.85, "ZXY")
  thumb.chain[1].rotation.set(0.08, 0, -0.012)
  thumb.chain[2].rotation.set(0.1, 0, 0)
  const digits = [thumb, ...FINGERS.map((f, i) => {
    const built = digit(i + 1, f.at, f.bones)
    built.chain[0].rotation.set(0.02, 0, f.spread, "ZXY")
    built.chain[1].rotation.x = 0.04
    built.chain[2].rotation.x = 0.03
    return built
  })]
  palmBone.updateMatrixWorld(true)

  const radii = [THUMB.radii, ...FINGERS.map((f) => f.radii)]
  const shapes = digits.map(({ chain, tip }, d) => {
    const points = [...chain, tip].map((o) => o.getWorldPosition(new Vector3()))
    return [0, 1, 2].map((i): Cone => ({ a: points[i], b: points[i + 1], ra: radii[d][i], rb: radii[d][i + 1] }))
  })

  const field: Field = (x, y, z) => {
    let palm = 10
    for (const part of PALM) palm = blend(palm, distanceTo(part, x, y, z * FLAT), 0.12)
    // Each digit melts into the palm, but never into its neighbour.
    let result = palm
    for (const shape of shapes) {
      let d = 10
      for (const part of shape) d = Math.min(d, distanceTo(part, x, y, z))
      result = Math.min(result, blend(palm, d, 0.1))
    }
    return result
  }

  const min = new Vector3(Infinity, Infinity, Infinity)
  const max = min.clone().negate()
  for (const c of [...PALM, ...shapes.flat()]) {
    for (const [p, r] of [[c.a, c.ra], [c.b, c.rb]] as const) {
      min.min(p.clone().subScalar(r + 0.08))
      max.max(p.clone().addScalar(r + 0.08))
    }
  }
  const geometry = polygonize(field, min, max, cell)

  // Skin weights: how much each vertex follows the palm and its nearest digit.
  const position = geometry.getAttribute("position")
  const indices = new Uint16Array(position.count * 4)
  const weights = new Float32Array(position.count * 4)
  for (let v = 0; v < position.count; v++) {
    const x = position.getX(v)
    const y = position.getY(v)
    const z = position.getZ(v)
    let best = { ratio: Infinity, along: 0, digit: 0 }
    shapes.forEach((shape, d) => {
      let before = 0
      shape.forEach((part, i) => {
        const p = project(part, x, y, z, i === 0 ? -1 : 0)
        const ratio = p.distance / p.radius
        if (ratio < best.ratio) best = { ratio, along: before + p.t * p.length, digit: d }
        before += p.length
      })
    })
    const [first, second] = shapes[best.digit].map((c) => c.a.distanceTo(c.b))
    const r = radii[best.digit]
    const base = best.digit === 0 ? 0.24 : 0.15
    const follow = smooth(-base * 0.7, base, best.along) * (1 - smooth(1.2, 2, best.ratio))
    const outer = smooth(first - r[1] * 1.1, first + r[1] * 1.1, best.along)
    const end = smooth(first + second - r[2] * 1.1, first + second + r[2] * 1.1, best.along)
    const start = 1 + best.digit * 3
    indices.set([0, start, start + 1, start + 2], v * 4)
    weights.set([1 - follow, follow * (1 - outer), follow * outer * (1 - end), follow * outer * end], v * 4)
  }
  geometry.setAttribute("skinIndex", new BufferAttribute(indices, 4))
  geometry.setAttribute("skinWeight", new BufferAttribute(weights, 4))

  const mesh = new SkinnedMesh(geometry, skinMaterial([0.75, -0.25]))
  // Its bounds change with every pose.
  mesh.frustumCulled = false
  const root = new Group()
  root.add(palmBone, mesh)
  root.updateMatrixWorld(true)
  mesh.bind(new Skeleton(bones))
  return { root }
}
