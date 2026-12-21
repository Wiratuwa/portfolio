import { useRef, type ComponentType } from "react"
import { animate } from "animejs"
import type { Group, Mesh } from "three"

import { useAction } from "./object-state"
import { EMBER, INK, SAND, STEEL } from "./palette"
import { Box, Cylinder, Island, Part } from "./scene-kit"


function School() {
  const flash = useRef<Mesh>(null)
  const screen = useRef<Group>(null)
  useAction(screen, (target) =>
    animate(target.scale, { x: [1, 1.25, 1], y: [1, 1.25, 1], duration: 700, delay: 500, ease: "inOutQuad" }))
  useAction(flash, (target) =>
    animate(target.scale, { x: [0, 1, 0], y: [0, 1, 0], z: [0, 1, 0], duration: 450, delay: 800, ease: "outQuad" }))

  return (
    <>
      <Box size={[2, 1.1, 1]} position={[-0.2, 0.55, -0.55]} />
      {/* Hip roof: a four-sided cone, squared up and then stretched over the walls. */}
      <group position={[-0.2, 1.4, -0.55]} scale={[1.55, 1, 0.85]}>
        <Part rotation-y={Math.PI / 4} color={EMBER}>
          <coneGeometry args={[1, 0.6, 4]} />
        </Part>
      </group>
      <Box size={[0.32, 0.55, 0.05]} position={[-0.2, 0.28, -0.04]} color={INK} />
      {[-0.95, -0.6, 0.2, 0.55].map((x) => (
        <Box key={x} size={[0.22, 0.28, 0.05]} position={[x, 0.7, -0.04]} color={STEEL} />
      ))}
      {/* Camera on a tripod */}
      <group position={[0.85, 0, 0.65]}>
        {[0, 1, 2].map((i) => (
          <group key={i} rotation-y={(i * Math.PI * 2) / 3}>
            <Cylinder radius={0.035} height={0.8} position={[0, 0.37, 0.18]} rotation-x={-0.45} color={SAND} />
          </group>
        ))}
        <Box size={[0.55, 0.36, 0.34]} position={[0, 0.9, 0]} color={INK} />
        <Cylinder radius={0.13} height={0.24} position={[0, 0.9, 0.27]} rotation-x={Math.PI / 2} color={EMBER} />
        <mesh ref={flash} position={[0.2, 1.18, 0.2]} scale={0}>
          <sphereGeometry args={[0.28, 10, 8]} />
          <meshBasicMaterial color="#fff6ea" />
        </mesh>
      </group>
      {/* Monitor */}
      <group position={[-0.85, 0, 0.7]}>
        <Box size={[0.4, 0.07, 0.3]} position={[0, 0.04, 0]} />
        <Box size={[0.08, 0.3, 0.08]} position={[0, 0.2, 0]} />
        <group ref={screen} position={[0, 0.6, 0]}>
          <Box size={[0.85, 0.58, 0.08]} />
          <Box size={[0.73, 0.46, 0.02]} position={[0, 0, 0.05]} color={INK} />
          <Box size={[0.22, 0.22, 0.02]} position={[-0.12, 0.02, 0.07]} color={EMBER} />
        </group>
      </group>
    </>
  )
}

function Drafting() {
  const pen = useRef<Group>(null)
  useAction(pen, (target) =>
    animate(target.position, { x: [0, -0.28, 0.28, -0.18, 0], z: [0, 0.12, -0.08, 0.14, 0], duration: 1100, delay: 500, ease: "inOutSine" }))

  return (
    <>
      <group position={[-0.35, 0, -0.25]}>
        {[[-0.85, -0.45], [0.85, -0.45], [-0.85, 0.45], [0.85, 0.45]].map(([x, z]) => (
          <Box key={`${x},${z}`} size={[0.1, 0.9, 0.1]} position={[x, 0.45, z]} color={STEEL} />
        ))}
        <group position={[0, 1, 0]} rotation-x={0.38}>
          <Box size={[2.1, 0.1, 1.35]} />
          {/* Blueprint */}
          <Box size={[1.3, 0.02, 0.95]} position={[-0.25, 0.07, 0]} color={STEEL} />
          {[-0.28, 0, 0.28].map((z) => (
            <Box key={z} size={[1.1, 0.01, 0.025]} position={[-0.25, 0.085, z]} />
          ))}
          <Box size={[0.025, 0.01, 0.75]} position={[-0.45, 0.085, 0]} />
          {/* Ruler */}
          <Box size={[0.2, 0.05, 1.2]} position={[0.72, 0.09, 0]} rotation-y={0.18} color={EMBER} />
        </group>
      </group>
      {/* Pen tablet on its stand */}
      <group position={[0.75, 0, 0.8]}>
        <Cylinder radius={0.32} height={0.4} position={[0, 0.2, 0]} />
        <Box size={[0.9, 0.08, 0.65]} position={[0, 0.45, 0]} color={INK} />
        <Box size={[0.65, 0.02, 0.45]} position={[0, 0.5, 0]} color={STEEL} />
        <group ref={pen}>
          <Cylinder radius={0.04} height={0.65} position={[0.1, 0.8, 0]} rotation-z={-0.6} color={EMBER} />
        </group>
      </group>
    </>
  )
}

function Campus() {
  const flag = useRef<Group>(null)
  useAction(flag, (target) =>
    animate(target.rotation, { y: [0, 0.7, -0.5, 0.35, 0], duration: 1300, delay: 500, ease: "inOutSine" }))

  return (
    <>
      <group position={[-0.25, 0, -0.55]}>
        <Box size={[2.1, 0.16, 1.1]} position={[0, 0.08, 0]} />
        <Box size={[1.8, 0.95, 0.5]} position={[0, 0.63, -0.2]} color={STEEL} />
        {[-0.75, -0.25, 0.25, 0.75].map((x) => (
          <Cylinder key={x} radius={0.1} height={0.95} position={[x, 0.63, 0.25]} />
        ))}
        <Box size={[2.1, 0.18, 1.1]} position={[0, 1.2, 0]} />
        <Part position={[0, 1.54, 0]} rotation-x={-Math.PI / 2} scale={[1.25, 1, 0.5]} color={EMBER}>
          <cylinderGeometry args={[1, 1, 0.9, 3]} />
        </Part>
      </group>
      <group position={[1.15, 0, 0.35]}>
        <Cylinder radius={0.045} height={2} position={[0, 1, 0]} />
        <group ref={flag} position={[0, 1.78, 0]}>
          <Box size={[0.65, 0.38, 0.04]} position={[0.34, 0, 0]} color={EMBER} />
        </group>
      </group>
      {/* Laptop */}
      <group position={[-0.45, 0, 0.8]}>
        <Box size={[0.95, 0.07, 0.65]} position={[0, 0.04, 0]} />
        <group position={[0, 0.07, -0.3]} rotation-x={-0.25}>
          <Box size={[0.95, 0.62, 0.06]} position={[0, 0.31, 0]} />
          <Box size={[0.82, 0.5, 0.02]} position={[0, 0.31, 0.04]} color={INK} />
          <Box size={[0.5, 0.06, 0.02]} position={[-0.08, 0.4, 0.055]} color={EMBER} />
        </group>
      </group>
    </>
  )
}

const contents: Record<string, ComponentType> = { school: School, drafting: Drafting, campus: Campus }

export default function RoadModel({ object }: { object: string }) {
  const Contents = contents[object]
  return (
    <>
      <Island />
      {/* Turned a little so two faces of everything show. */}
      <group rotation-y={Math.PI / 9}>
        <Contents />
      </group>
    </>
  )
}
