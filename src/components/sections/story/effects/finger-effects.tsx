// One small effect per fingertip: DeepSeek, Grok, Qwen, Kimi, Mistral.
import { useRef, type RefObject } from "react"
import { useFrame } from "@react-three/fiber"
import { Object3D, type Group, type InstancedMesh } from "three"

import { ramp, type Stage } from "../stage"
import { EMBER, Glow, Mat, SAND, STEEL } from "./kit"

type Props = { stageRef: RefObject<Stage> }

const dot = new Object3D()
const DOTS = 56

/** A tangled line that pulls itself straight. */
export function Untangle({ stageRef }: Props) {
  const mesh = useRef<InstancedMesh>(null)
  useFrame(() => {
    const k = ramp(stageRef.current.powers[3].t, [0.15, 0.95])
    for (let i = 0; i < DOTS; i++) {
      const u = i / (DOTS - 1)
      const knot = 1 - k
      dot.position.set(
        (u - 0.5) * 1.8 + Math.sin(u * 31) * 0.45 * knot,
        Math.sin(u * 19) * 0.5 * knot + Math.cos(u * 47) * 0.2 * knot,
        0,
      )
      dot.updateMatrix()
      mesh.current!.setMatrixAt(i, dot.matrix)
    }
    mesh.current!.instanceMatrix.needsUpdate = true
  })
  return (
    <instancedMesh ref={mesh} args={[undefined, undefined, DOTS]} frustumCulled={false}>
      <circleGeometry args={[0.055, 10]} />
      <Glow color={SAND} />
    </instancedMesh>
  )
}

const BARS = [0.35, 0.6, 0.45, 0.95]

/** A lightning ping over rising bars. */
export function Ping({ stageRef }: Props) {
  const bars = useRef<(Group | null)[]>([])
  const ring = useRef<Group>(null)
  const bolt = useRef<Group>(null)
  useFrame(({ clock }) => {
    const t = stageRef.current.powers[4].t
    bars.current.forEach((bar, i) => (bar!.scale.y = Math.max(0.02, BARS[i] * ramp(t, [i * 0.12, 0.55 + i * 0.12]))))
    const beat = (clock.elapsedTime * 1.4) % 1
    ring.current!.scale.setScalar(0.3 + beat * 0.9)
    ring.current!.visible = beat < 0.7
    bolt.current!.scale.setScalar(1 + (beat < 0.15 ? 0.25 : 0))
  })
  return (
    <group>
      {BARS.map((_, i) => (
        <group key={i} ref={(node) => void (bars.current[i] = node)} position={[-0.45 + i * 0.3, -0.45, 0]}>
          <mesh position-y={0.5}>
            <boxGeometry args={[0.2, 1, 0.08]} />
            <Mat color={i === 3 ? EMBER : SAND} />
          </mesh>
        </group>
      ))}
      <group ref={bolt} position={[-0.55, 0.45, 0.1]}>
        <mesh position={[0.07, 0.14, 0]} rotation-z={-0.55}>
          <coneGeometry args={[0.11, 0.42, 3]} />
          <Glow />
        </mesh>
        <mesh position={[-0.07, -0.14, 0]} rotation-z={Math.PI - 0.55}>
          <coneGeometry args={[0.11, 0.42, 3]} />
          <Glow />
        </mesh>
        <group ref={ring}>
          <mesh>
            <ringGeometry args={[0.36, 0.41, 32]} />
            <Glow />
          </mesh>
        </group>
      </group>
    </group>
  )
}

/** Code blocks stacking up. */
export function Stack({ stageRef }: Props) {
  const blocks = useRef<(Group | null)[]>([])
  useFrame(() => {
    const t = stageRef.current.powers[5].t
    blocks.current.forEach((block, i) => {
      const k = ramp(t, [i * 0.2, i * 0.2 + 0.35])
      block!.visible = k > 0
      block!.position.set((1 - k) * (i % 2 ? 0.8 : -0.8), -0.4 + i * 0.28 + (1 - k) * 0.5, 0)
    })
  })
  return (
    <group>
      {[0, 1, 2, 3].map((i) => (
        <group key={i} ref={(node) => void (blocks.current[i] = node)}>
          <mesh>
            <boxGeometry args={[1.2, 0.23, 0.14]} />
            <Mat color={STEEL} />
          </mesh>
          <mesh position={[-0.3 + (i % 3) * 0.08, 0, 0.08]}>
            <planeGeometry args={[0.35, 0.055]} />
            <Glow />
          </mesh>
          <mesh position={[0.18 + (i % 2) * 0.08, 0, 0.08]}>
            <planeGeometry args={[0.42, 0.055]} />
            <Glow color={SAND} />
          </mesh>
        </group>
      ))}
    </group>
  )
}

/** Pages fan out, then press back into one summary. */
export function Pages({ stageRef }: Props) {
  const pages = useRef<(Group | null)[]>([])
  useFrame(() => {
    const t = stageRef.current.powers[6].t
    const fan = ramp(t, [0, 0.45]) * (1 - ramp(t, [0.65, 1]))
    pages.current.forEach((page, i) => {
      page!.rotation.z = (2 - i) * 0.38 * fan
      page!.position.z = i * 0.03
    })
  })
  return (
    <group position-y={-0.45}>
      {[0, 1, 2, 3, 4].map((i) => (
        <group key={i} ref={(node) => void (pages.current[i] = node)}>
          <mesh position-y={0.5}>
            <planeGeometry args={[0.66, 0.86]} />
            <Glow color={i % 2 ? "#cdbcae" : SAND} />
          </mesh>
          {i === 4 &&
            [0.7, 0.55, 0.4].map((y) => (
              <mesh key={y} position={[0, y, 0.01]}>
                <planeGeometry args={[0.46, 0.05]} />
                <Glow color={STEEL} />
              </mesh>
            ))}
        </group>
      ))}
    </group>
  )
}

/** A swirl of wind that writes three quick lines. */
export function Wind({ stageRef }: Props) {
  const mesh = useRef<InstancedMesh>(null)
  const lines = useRef<(Group | null)[]>([])
  useFrame(({ clock }) => {
    const t = stageRef.current.powers[7].t
    for (let i = 0; i < DOTS; i++) {
      const u = i / DOTS
      const angle = u * 13 - clock.elapsedTime * 4
      const reach = 0.08 + u * 0.4
      dot.position.set(-0.45 + Math.cos(angle) * reach, 0.1 + Math.sin(angle) * reach * 0.7, 0)
      dot.scale.setScalar(u * ramp(t, [0, 0.3]))
      dot.updateMatrix()
      mesh.current!.setMatrixAt(i, dot.matrix)
    }
    dot.scale.setScalar(1)
    mesh.current!.instanceMatrix.needsUpdate = true
    lines.current.forEach((line, i) => (line!.scale.x = Math.max(0.001, ramp(t, [0.2 + i * 0.22, 0.55 + i * 0.22]))))
  })
  return (
    <group>
      <instancedMesh ref={mesh} args={[undefined, undefined, DOTS]} frustumCulled={false}>
        <circleGeometry args={[0.045, 8]} />
        <Glow />
      </instancedMesh>
      {[0.75, 0.55, 0.68].map((length, i) => (
        <group key={i} ref={(node) => void (lines.current[i] = node)} position={[0.05, 0.3 - i * 0.24, 0]}>
          <mesh position-x={length / 2}>
            <planeGeometry args={[length, 0.07]} />
            <Glow color={SAND} />
          </mesh>
        </group>
      ))}
    </group>
  )
}
