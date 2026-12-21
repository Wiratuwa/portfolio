// Background dressing. Muted blues only, no pointer events: orange is for what can be clicked.
import { useLayoutEffect, useMemo, useRef, type ReactNode } from "react"
import { useFrame, useThree } from "@react-three/fiber"
import {
  AdditiveBlending, CatmullRomCurve3, Matrix4, Object3D, Shape, Vector3,
  type InstancedMesh, type MeshBasicMaterial,
} from "three"

import type { SceneLayout, Vec3 } from "./layout"
import { SHADE } from "./palette"
import { FLOOR, place, viewOf, type Item, type Wish } from "./scenery-place"

const ignore = () => null

type Part = {
  geometry: ReactNode
  color: string
  at?: Vec3
  turn?: Vec3
  scale?: Vec3
  /** How the piece moves when motion is on. */
  move?: "sway" | "spin" | "drift"
  glow?: boolean
  opacity?: number
}

const root = new Object3D()
const local = new Object3D()
const matrix = new Matrix4()

/** One instanced mesh: the same part of every item of a kind. */
function Instanced({ items, part, motion, span }: { items: Item[]; part: Part; motion: boolean; span: [number, number] }) {
  const mesh = useRef<InstancedMesh>(null)
  const material = useRef<MeshBasicMaterial>(null)
  const clock = useRef(0)
  const invalidate = useThree((state) => state.invalidate)
  const { at = [0, 0, 0], turn = [0, 0, 0], scale = [1, 1, 1], move, glow, opacity = 1 } = part

  const write = (time: number) => {
    const target = mesh.current!
    items.forEach((item, i) => {
      let x = item.x
      if (move === "drift") {
        const [from, to] = span
        x = from + ((((item.x - from + time * 0.22) % (to - from)) + (to - from)) % (to - from))
      }
      const bob = move === "spin" ? Math.sin(time * 0.9 + i * 1.7) * 0.12 : 0
      root.position.set(x, item.y + bob, item.z)
      root.rotation.set(0, item.turn, move === "sway" ? Math.sin(time * 1.1 + i * 1.9) * 0.05 : 0)
      root.scale.set(item.size * (item.stretch ?? 1), item.size, item.size)
      root.updateMatrix()
      local.position.set(...at)
      local.rotation.set(...turn)
      if (move === "spin") local.rotation.z += time * (i % 2 ? 0.5 : -0.4)
      local.scale.set(...scale)
      local.updateMatrix()
      target.setMatrixAt(i, matrix.multiplyMatrices(root.matrix, local.matrix))
    })
    target.instanceMatrix.needsUpdate = true
  }

  useLayoutEffect(() => {
    write(clock.current)
    invalidate()
  })

  useFrame((_, delta) => {
    if (!motion || !(move || glow)) return
    clock.current += Math.min(delta, 0.05)
    if (move) write(clock.current)
    if (glow) material.current!.opacity = opacity * (0.75 + 0.25 * Math.sin(clock.current * 1.6))
  })

  return (
    <instancedMesh ref={mesh} args={[undefined, undefined, items.length]} frustumCulled={false} raycast={ignore}>
      {part.geometry}
      {glow ? (
        <meshBasicMaterial ref={material} color={part.color} transparent opacity={opacity} depthWrite={false} blending={AdditiveBlending} />
      ) : (
        <meshLambertMaterial color={part.color} transparent={opacity < 1} opacity={opacity} />
      )}
    </instancedMesh>
  )
}

function Kind({ items, parts, motion, span = [0, 1] }: { items: Item[]; parts: Part[]; motion: boolean; span?: [number, number] }) {
  if (!items.length) return null
  return parts.map((part, i) => <Instanced key={`${i}-${items.length}`} items={items} part={part} motion={motion} span={span} />)
}

const box = (w: number, h: number, d: number) => <boxGeometry args={[w, h, d]} />
const tube = (top: number, bottom: number, h: number) => <cylinderGeometry args={[top, bottom, h, 7]} />
const cone = (r: number, h: number) => <coneGeometry args={[r, h, 7]} />
const ball = (r: number) => <icosahedronGeometry args={[r, 0]} />

const gearShape = new Shape()
for (let i = 0; i < 32; i++) {
  const radius = i % 4 < 2 ? 0.34 : 0.26
  const angle = (i / 32) * Math.PI * 2
  gearShape[i ? "lineTo" : "moveTo"](Math.cos(angle) * radius, Math.sin(angle) * radius)
}

/** A flat disc under each standing item, so nothing hangs in mid-air. */
const pad = (radius: number): Part => ({ geometry: tube(radius, radius * 0.9, 0.08), color: SHADE.ground, at: [0, -0.04, 0] })

const TREE: Part[] = [
  pad(0.45),
  { geometry: tube(0.07, 0.1, 0.4), color: SHADE.dark, at: [0, 0.2, 0] },
  { geometry: cone(0.45, 0.75), color: SHADE.mid, at: [0, 0.7, 0], move: "sway" },
  { geometry: cone(0.33, 0.6), color: SHADE.light, at: [0, 1.08, 0], move: "sway" },
]
const STREET_LAMP: Part[] = [
  pad(0.25),
  { geometry: tube(0.04, 0.06, 1.35), color: SHADE.dark, at: [0, 0.67, 0] },
  { geometry: box(0.24, 0.16, 0.24), color: SHADE.light, at: [0, 1.4, 0] },
  { geometry: ball(0.28), color: SHADE.pale, at: [0, 1.38, 0], glow: true, opacity: 0.35 },
]
const BENCH: Part[] = [
  pad(0.5),
  { geometry: box(0.85, 0.08, 0.3), color: SHADE.light, at: [0, 0.27, 0] },
  { geometry: box(0.85, 0.24, 0.06), color: SHADE.mid, at: [0, 0.46, -0.15], turn: [-0.15, 0, 0] },
  { geometry: box(0.07, 0.27, 0.26), color: SHADE.dark, at: [-0.34, 0.13, 0] },
  { geometry: box(0.07, 0.27, 0.26), color: SHADE.dark, at: [0.34, 0.13, 0] },
]
const FENCE: Part[] = [
  ...[-0.4, 0, 0.4].map((x): Part => ({ geometry: box(0.08, 0.42, 0.08), color: SHADE.mid, at: [x, 0.21, 0] })),
  { geometry: box(0.95, 0.06, 0.04), color: SHADE.light, at: [0, 0.32, 0] },
  { geometry: box(0.95, 0.06, 0.04), color: SHADE.light, at: [0, 0.18, 0] },
]
const BUSH: Part[] = [
  pad(0.34),
  { geometry: ball(0.26), color: SHADE.mid, at: [-0.08, 0.18, 0] },
  { geometry: ball(0.19), color: SHADE.light, at: [0.17, 0.13, 0.08] },
]
const CLOUD: Part[] = [
  { geometry: ball(0.38), color: SHADE.light, scale: [1.3, 0.7, 0.8], move: "drift", opacity: 0.55 },
  { geometry: ball(0.28), color: SHADE.light, at: [0.46, -0.05, 0], scale: [1.2, 0.7, 0.8], move: "drift", opacity: 0.55 },
  { geometry: ball(0.24), color: SHADE.light, at: [-0.46, -0.07, 0], scale: [1.2, 0.7, 0.8], move: "drift", opacity: 0.55 },
]

const DESK_LAMP: Part[] = [
  pad(0.42),
  { geometry: tube(0.2, 0.24, 0.07), color: SHADE.mid, at: [0, 0.04, 0] },
  { geometry: box(0.06, 0.65, 0.06), color: SHADE.light, at: [-0.1, 0.35, 0], turn: [0, 0, 0.3] },
  { geometry: box(0.06, 0.5, 0.06), color: SHADE.light, at: [-0.03, 0.83, 0], turn: [0, 0, -0.75] },
  { geometry: cone(0.2, 0.24), color: SHADE.pale, at: [0.18, 0.95, 0], turn: [0, 0, 0.5] },
  { geometry: ball(0.2), color: SHADE.pale, at: [0.23, 0.83, 0], glow: true, opacity: 0.35 },
]
const PLANT: Part[] = [
  pad(0.3),
  { geometry: tube(0.2, 0.14, 0.3), color: SHADE.light, at: [0, 0.15, 0] },
  { geometry: ball(0.22), color: SHADE.mid, at: [0, 0.48, 0], scale: [0.9, 1.3, 0.9], move: "sway" },
  { geometry: ball(0.14), color: SHADE.mid, at: [0.15, 0.4, 0.05], move: "sway" },
]
const CRATE: Part[] = [
  pad(0.45),
  { geometry: box(0.55, 0.45, 0.55), color: SHADE.mid, at: [0, 0.23, 0] },
  { geometry: box(0.59, 0.07, 0.59), color: SHADE.dark, at: [0, 0.1, 0] },
  { geometry: box(0.59, 0.07, 0.59), color: SHADE.dark, at: [0, 0.36, 0] },
]
const GEAR: Part[] = [
  { geometry: <extrudeGeometry args={[gearShape, { depth: 0.1, bevelEnabled: false }]} />, color: SHADE.light, move: "spin" },
]
const PATH: Part[] = [{ geometry: box(1, 0.05, 0.42), color: SHADE.dark }]

type Props = { layout: SceneLayout; motion: boolean }

/** "A small town along the road". */
export function Town({ layout, curve, motion }: Props & { curve: CatmullRomCurve3 }) {
  const { items, clouds, span } = useMemo(() => {
    const road = curve.getPoints(90).map((p): [number, number] => [p.x, p.z])
    const wishes: Wish[] = [
      { name: "tree", count: 8, radius: 0.46, tall: 1.4 },
      { name: "lamp", count: 4, radius: 0.28, tall: 1.5 },
      { name: "bench", count: 3, radius: 0.5, tall: 0.6 },
      { name: "fence", count: 4, radius: 0.5, tall: 0.45 },
      { name: "bush", count: 8, radius: 0.34, tall: 0.45 },
    ]
    const view = viewOf(layout)
    const span: [number, number] = [view.left - 1, view.right + 1]
    const count = layout.vertical ? 2 : 4
    // Far behind everything, near the top of the picture.
    const clouds = Array.from({ length: count }, (_, i): Item => {
      const z = view.backZ - 6
      const height = view.top - 0.35 - (i % 2) * 0.4
      return { x: span[0] + ((i + 0.6) / count) * (span[1] - span[0]), y: (height + z * view.sin) / view.cos, z, turn: 0, size: 0.8 + (i % 3) * 0.15 }
    })
    return { items: place(layout, wishes, road, 11), clouds, span }
  }, [layout, curve])

  return (
    <group>
      <Kind items={items.tree} parts={TREE} motion={motion} />
      <Kind items={items.lamp} parts={STREET_LAMP} motion={motion} />
      <Kind items={items.bench} parts={BENCH} motion={motion} />
      <Kind items={items.fence} parts={FENCE} motion={motion} />
      <Kind items={items.bush} parts={BUSH} motion={motion} />
      <Kind items={clouds} parts={CLOUD} motion={motion} span={span} />
    </group>
  )
}

/** "A maker campus": paths between the platforms and the clutter of building things. */
export function Campus({ layout, motion, walks }: Props & { walks?: [number, number][] }) {
  const { items, paths, cables } = useMemo(() => {
    const wishes: Wish[] = [
      { name: "lamp", count: 4, radius: 0.42, tall: 1.15 },
      { name: "crate", count: 6, radius: 0.42, tall: 0.5 },
      { name: "plant", count: 7, radius: 0.3, tall: 0.75 },
      { name: "gear", count: 5, radius: 0.36, tall: 0.4, floats: 1.2 },
    ]
    const items = place(layout, wishes, [], 29)

    // Walkways from each platform to the next.
    const pairs = walks ?? layout.spots.slice(1).map((_, i): [number, number] => [i, i + 1])
    const paths = pairs.map(([a, b]): Item => {
      const from = layout.spots[a]
      const to = layout.spots[b]
      const dx = to[0] - from[0]
      const dz = to[2] - from[2]
      const stretch = Math.max(0.1, Math.hypot(dx, dz) - 3.3)
      return { x: (from[0] + to[0]) / 2, y: FLOOR, z: (from[2] + to[2]) / 2, turn: Math.atan2(-dz, dx), size: 1, stretch }
    })

    // A cable from a few crates to the nearest platform.
    const cables = items.crate.slice(0, layout.vertical ? 2 : 4).map((crate) => {
      const from = new Vector3(crate.x, FLOOR + 0.03, crate.z)
      const [px, , pz] = layout.spots.reduce((a, b) =>
        Math.hypot(a[0] - crate.x, a[2] - crate.z) < Math.hypot(b[0] - crate.x, b[2] - crate.z) ? a : b)
      const platform = new Vector3(px, FLOOR + 0.03, pz)
      const end = platform.clone().add(from.clone().sub(platform).setLength(1.7))
      const side = new Vector3(from.z - end.z, 0, end.x - from.x).setLength(0.35)
      return new CatmullRomCurve3([from, from.clone().lerp(end, 0.35).add(side), from.clone().lerp(end, 0.7).sub(side), end])
    })
    return { items, paths, cables }
  }, [layout, walks])

  return (
    <group>
      <Kind items={paths} parts={PATH} motion={motion} />
      {cables.map((curve, i) => (
        <mesh key={i} raycast={ignore}>
          <tubeGeometry args={[curve, 32, 0.035, 5]} />
          <meshLambertMaterial color={SHADE.light} />
        </mesh>
      ))}
      <Kind items={items.lamp} parts={DESK_LAMP} motion={motion} />
      <Kind items={items.crate} parts={CRATE} motion={motion} />
      <Kind items={items.plant} parts={PLANT} motion={motion} />
      <Kind items={items.gear} parts={GEAR} motion={motion} />
    </group>
  )
}
