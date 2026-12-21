// Claude: a node map organises itself. Gemini: tiles assemble into a picture. GPT: shapes morph and orbit.
import { useMemo, useRef, type RefObject } from "react"
import { useFrame } from "@react-three/fiber"
import { BufferAttribute, BufferGeometry, type Group, type Mesh } from "three"

import { ramp, type Stage } from "../stage"
import { EMBER, Glow, Mat, SAND, STEEL } from "./kit"

type Props = { stageRef: RefObject<Stage> }

/** Where each node starts (scattered) and ends (a tidy tree). */
const NODES = [
  { from: [-0.9, -0.2], to: [0, 0.5] },
  { from: [1.1, 0.6], to: [-0.7, 0.05] },
  { from: [0.2, -0.45], to: [0.7, 0.05] },
  { from: [-0.4, 0.75], to: [-1.05, -0.45] },
  { from: [0.75, -0.3], to: [-0.35, -0.45] },
  { from: [-1.2, 0.35], to: [0.35, -0.45] },
  { from: [0.4, 0.3], to: [1.05, -0.45] },
]
const LINKS = [[0, 1], [0, 2], [1, 3], [1, 4], [2, 5], [2, 6]]

export function NodeMap({ stageRef }: Props) {
  const nodes = useRef<(Group | null)[]>([])
  const lines = useRef<BufferGeometry>(null)
  const geometry = useMemo(() => {
    const built = new BufferGeometry()
    built.setAttribute("position", new BufferAttribute(new Float32Array(LINKS.length * 6), 3))
    return built
  }, [])

  useFrame(({ clock }) => {
    const t = stageRef.current.powers[0].t
    NODES.forEach(({ from, to }, i) => {
      const k = ramp(t, [i * 0.05, 0.6 + i * 0.05])
      const loose = (1 - k) * 0.12
      nodes.current[i]!.position.set(
        from[0] + (to[0] - from[0]) * k + Math.sin(clock.elapsedTime * 3 + i) * loose,
        from[1] + (to[1] - from[1]) * k + Math.cos(clock.elapsedTime * 2.6 + i) * loose,
        0,
      )
    })
    const position = lines.current!.getAttribute("position") as BufferAttribute
    const joined = ramp(t, [0.5, 1])
    LINKS.forEach(([a, b], i) => {
      const from = nodes.current[a]!.position
      const to = nodes.current[b]!.position
      position.setXYZ(i * 2, from.x, from.y, 0)
      position.setXYZ(i * 2 + 1, from.x + (to.x - from.x) * joined, from.y + (to.y - from.y) * joined, 0)
    })
    position.needsUpdate = true
  })

  return (
    <group>
      <lineSegments frustumCulled={false}>
        <primitive object={geometry} ref={lines} attach="geometry" />
        <lineBasicMaterial color={SAND} />
      </lineSegments>
      {NODES.map((_, i) => (
        <group key={i} ref={(node) => void (nodes.current[i] = node)}>
          <mesh>
            <sphereGeometry args={[i === 0 ? 0.17 : 0.11, 16, 12]} />
            <Glow color={i === 0 ? EMBER : SAND} />
          </mesh>
        </group>
      ))}
    </group>
  )
}

const COLS = 6
const ROWS = 4
/** The picture the tiles make: sky, a sun and two hills. */
const colourOf = (c: number, r: number) => {
  if (c === 4 && r === 2) return EMBER
  if (r === 0 || (r === 1 && (c === 1 || c === 4))) return SAND
  return STEEL
}

export function Tiles({ stageRef }: Props) {
  const tiles = useRef<(Mesh | null)[]>([])

  useFrame(() => {
    const t = stageRef.current.powers[1].t
    tiles.current.forEach((tile, i) => {
      const c = i % COLS
      const r = Math.floor(i / COLS)
      const k = ramp(t, [(i % 7) * 0.05, 0.65 + (i % 5) * 0.06])
      const away = 1 - k
      tile!.position.set((c - (COLS - 1) / 2) * 0.34 + Math.sin(i * 2.3) * 1.2 * away, (r - (ROWS - 1) / 2) * 0.34 + Math.cos(i * 1.7) * 0.9 * away, away * 0.4)
      tile!.rotation.set(away * (i % 3), away * 4, away * Math.sin(i))
    })
  })

  return (
    <group>
      {Array.from({ length: COLS * ROWS }, (_, i) => (
        <mesh key={i} ref={(node) => void (tiles.current[i] = node)}>
          <boxGeometry args={[0.32, 0.32, 0.05]} />
          <Mat color={colourOf(i % COLS, Math.floor(i / COLS))} />
        </mesh>
      ))}
    </group>
  )
}

export function Morphing({ stageRef }: Props) {
  const shapes = useRef<(Group | null)[]>([])

  useFrame(({ clock }) => {
    const t = stageRef.current.powers[2].t
    const time = clock.elapsedTime
    shapes.current.forEach((shape, i) => {
      const angle = (i / 5) * Math.PI * 2 + time * 0.7 + t * 3
      const reach = 0.25 + ramp(t, [0, 0.6]) * 1.05
      shape!.position.set(Math.cos(angle) * reach, Math.sin(angle) * reach * 0.5, Math.sin(angle) * 0.5)
      shape!.rotation.set(time * 0.9 + i, time * 0.7, 0)
      // Stretch and squash out of step with each other, so each keeps changing shape.
      const a = Math.sin(time * 2.2 + i * 1.3) * 0.4
      shape!.scale.set(1 + a, 1 - a * 0.7, 1 + a * 0.3)
    })
  })

  return (
    <group>
      {[0, 1, 2, 3, 4].map((i) => (
        <group key={i} ref={(node) => void (shapes.current[i] = node)}>
          <mesh>
            {i === 0 && <icosahedronGeometry args={[0.23, 0]} />}
            {i === 1 && <torusGeometry args={[0.18, 0.07, 10, 20]} />}
            {i === 2 && <boxGeometry args={[0.3, 0.3, 0.3]} />}
            {i === 3 && <coneGeometry args={[0.2, 0.38, 12]} />}
            {i === 4 && <sphereGeometry args={[0.2, 20, 14]} />}
            <Mat color={i % 2 ? EMBER : SAND} />
          </mesh>
        </group>
      ))}
    </group>
  )
}
