import { useRef, type ComponentType } from "react"
import { useFrame } from "@react-three/fiber"
import { animate } from "animejs"
import { Object3D, type Group, type InstancedMesh, type Mesh, type MeshBasicMaterial } from "three"

import { useAction, useObjectState } from "./object-state"
import { EMBER, INK, SAND, STEEL } from "./palette"
import { Box, Cylinder, Part } from "./scene-kit"

/** Everything here stands on the desk at y = 0. */
function Books() {
  const tablet = useRef<Group>(null)
  useAction(tablet, (target) =>
    animate(target.position, { y: [0.72, 1.35, 0.72], duration: 900, delay: 450, ease: "inOutQuad" }))

  return (
    <>
      <Box size={[1.7, 0.24, 1.2]} position={[-0.25, 0.12, 0]} color={EMBER} />
      <Box size={[1.55, 0.22, 1.1]} position={[-0.2, 0.35, 0]} rotation-y={0.14} />
      <Box size={[1.45, 0.2, 1.05]} position={[-0.3, 0.56, 0]} rotation-y={-0.1} color={STEEL} />
      <group ref={tablet} position={[-0.25, 0.72, 0]} rotation-y={0.08}>
        <Box size={[1.1, 0.09, 0.8]} color={INK} />
        <Box size={[0.95, 0.02, 0.65]} position={[0, 0.055, 0]} />
        {[-0.16, 0.02, 0.2].map((z) => (
          <Box key={z} size={[0.6, 0.01, 0.06]} position={[-0.08, 0.07, z]} color={STEEL} />
        ))}
      </group>
    </>
  )
}

/** For the entry that reached the semifinal. */
function Trophy() {
  return (
    <group position={[1.15, 0, 0.45]}>
      <Box size={[0.42, 0.14, 0.42]} position={[0, 0.07, 0]} color={INK} />
      <Cylinder radius={0.06} height={0.24} position={[0, 0.26, 0]} color={EMBER} />
      <Part position={[0, 0.56, 0]} color={EMBER}>
        <cylinderGeometry args={[0.28, 0.12, 0.4, 10]} />
      </Part>
      {[-0.29, 0.29].map((x) => (
        <Part key={x} position={[x, 0.6, 0]} color={EMBER}>
          <torusGeometry args={[0.12, 0.035, 6, 12]} />
        </Part>
      ))}
    </group>
  )
}

const DROPS = 56
const drop = new Object3D()

function Sprinkler() {
  const mist = useRef<InstancedMesh>(null)
  const spray = useRef<Group>(null)
  const clock = useRef(0)
  const { motion } = useObjectState()

  useAction(spray, (target) =>
    animate(target.scale, { x: [1, 1.5, 1], y: [1, 1.3, 1], z: [1, 1.5, 1], duration: 1200, delay: 450, ease: "inOutQuad" }))

  useFrame((_, delta) => {
    const drops = mist.current!
    if (motion) clock.current += Math.min(delta, 0.05)
    for (let i = 0; i < DROPS; i++) {
      const life = (clock.current * 0.45 + i / DROPS) % 1
      const angle = i * 2.4
      const reach = 0.1 + life * (0.75 + (i % 3) * 0.18)
      drop.position.set(Math.cos(angle) * reach, life * 0.7 - life * life * 1.3, Math.sin(angle) * reach)
      drop.scale.setScalar(1 - life * 0.55)
      drop.updateMatrix()
      drops.setMatrixAt(i, drop.matrix)
    }
    drops.instanceMatrix.needsUpdate = true
  })

  return (
    <>
      <Cylinder radius={0.55} height={0.55} position={[0, 0.28, 0]} />
      <Cylinder radius={0.57} height={0.1} position={[0, 0.4, 0]} color={EMBER} />
      <Cylinder radius={0.08} height={1.1} position={[0, 1.1, 0]} color={INK} />
      <Cylinder radius={0.22} height={0.16} position={[0, 1.72, 0]} color={EMBER} />
      <group ref={spray} position={[0, 1.8, 0]}>
        <instancedMesh ref={mist} args={[undefined, undefined, DROPS]} frustumCulled={false} raycast={() => null}>
          <icosahedronGeometry args={[0.07, 0]} />
          <meshBasicMaterial color={SAND} transparent opacity={0.85} />
        </instancedMesh>
      </group>
    </>
  )
}

function Globe() {
  const globe = useRef<Group>(null)
  useAction(globe, (target) =>
    animate(target.rotation, { y: [0, Math.PI * 2], duration: 1300, delay: 450, ease: "inOutQuad" }))

  return (
    <>
      <group position={[-0.65, 0, 0.35]}>
        <Cylinder radius={0.38} height={0.14} position={[0, 0.07, 0]} color={INK} />
        <Cylinder radius={0.06} height={0.35} position={[0, 0.3, 0]} />
        <group ref={globe} position={[0, 0.95, 0]}>
          <Part>
            <icosahedronGeometry args={[0.55, 1]} />
          </Part>
          {[0, Math.PI / 2].map((turn) => (
            <Part key={turn} rotation-y={turn} color={STEEL}>
              <torusGeometry args={[0.55, 0.03, 6, 24]} />
            </Part>
          ))}
          <Part rotation-x={Math.PI / 2} color={STEEL}>
            <torusGeometry args={[0.55, 0.03, 6, 24]} />
          </Part>
          {/* Leaf */}
          <Part position={[0.2, 0.72, 0]} rotation-z={0.6} scale={[0.34, 0.07, 0.19]} color={EMBER}>
            <icosahedronGeometry args={[1, 1]} />
          </Part>
          <Cylinder radius={0.03} height={0.2} position={[0.03, 0.6, 0]} rotation-z={-0.8} color={EMBER} />
        </group>
      </group>
      {/* Presentation board */}
      <group position={[0.65, 0, -0.3]} rotation-y={-0.2}>
        {[-0.45, 0.45].map((x) => (
          <Cylinder key={x} radius={0.045} height={0.85} position={[x, 0.42, 0]} color={INK} />
        ))}
        <Box size={[1.35, 0.95, 0.08]} position={[0, 1.3, 0]} />
        {[0.22, 0.38, 0.58].map((tall, i) => (
          <Box
            key={tall}
            size={[0.2, tall, 0.03]}
            position={[-0.32 + i * 0.32, 0.95 + tall / 2, 0.06]}
            color={i === 2 ? EMBER : STEEL}
          />
        ))}
      </group>
    </>
  )
}

function Speaker() {
  const body = useRef<Group>(null)
  useAction(body, (target) =>
    animate(target.scale, { x: [1, 1.18, 0.94, 1.1, 1], z: [1, 1.18, 0.94, 1.1, 1], y: [1, 0.88, 1.06, 0.95, 1], duration: 900, delay: 450 }))

  return (
    <group ref={body}>
      <Cylinder radius={0.7} height={1.15} sides={12} position={[0, 0.58, 0]} color={INK} />
      <Cylinder radius={0.72} height={0.14} sides={12} position={[0, 0.45, 0]} color={EMBER} />
      <Cylinder radius={0.62} height={0.1} sides={12} position={[0, 1.2, 0]} />
      <Cylinder radius={0.2} height={0.05} sides={12} position={[0, 1.27, 0]} color={STEEL} />
    </group>
  )
}

/** Rings that keep pulsing while the work is still in progress. */
function SoundRings() {
  const rings = useRef<(Mesh | null)[]>([])
  const clock = useRef(0)
  const { motion } = useObjectState()

  useFrame((_, delta) => {
    if (motion) clock.current += Math.min(delta, 0.05)
    rings.current.forEach((ring, i) => {
      if (!ring) return
      const life = (clock.current * 0.6 + i / 3) % 1
      ring.scale.setScalar(0.55 + life * 0.9)
      ;(ring.material as MeshBasicMaterial).opacity = 0.95 * (1 - life)
    })
  })

  return (
    <>
      {[0, 1, 2].map((i) => (
        <mesh
          key={i}
          ref={(ring) => {
            rings.current[i] = ring
          }}
          position-y={1.45 + i * 0.12}
          rotation-x={-Math.PI / 2}
          raycast={() => null}
        >
          <torusGeometry args={[0.9, 0.03, 6, 40]} />
          <meshBasicMaterial color={EMBER} transparent depthWrite={false} />
        </mesh>
      ))}
    </>
  )
}

function Truck() {
  const truck = useRef<Group>(null)
  useAction(truck, (target) =>
    animate(target.position, { x: [0, 0.55, -0.15, 0], duration: 1200, delay: 450, ease: "inOutQuad" }))

  return (
    <>
      <group ref={truck}>
        <Box size={[1.45, 0.9, 0.85]} position={[-0.4, 0.83, -0.2]} />
        <Box size={[0.65, 0.68, 0.85]} position={[0.68, 0.72, -0.2]} color={EMBER} />
        <Box size={[0.04, 0.26, 0.66]} position={[1.02, 0.86, -0.2]} color={INK} />
        <Box size={[2.1, 0.14, 0.75]} position={[-0.05, 0.34, -0.2]} color={STEEL} />
        {[-0.75, 0.65].map((x) =>
          [-0.62, 0.22].map((z) => (
            <Cylinder key={`${x},${z}`} radius={0.25} height={0.14} sides={12} position={[x, 0.25, z]} rotation-x={Math.PI / 2} color={INK} />
          )),
        )}
      </group>
      {/* Parcels */}
      {(
        [
          [-0.55, 0.22, 0.85, 0.44],
          [0.05, 0.18, 0.95, 0.36],
          [-0.5, 0.6, 0.85, 0.3],
        ] as const
      ).map(([x, y, z, size], i) => (
        <group key={i} position={[x, y, z]} rotation-y={i * 0.3}>
          <Box size={[size, size, size]} color={i === 1 ? EMBER : SAND} />
          <Box size={[0.08, 0.01, size]} position={[0, size / 2 + 0.005, 0]} color={INK} />
        </group>
      ))}
    </>
  )
}

const models: Record<string, ComponentType> = {
  books: Books,
  sprinkler: Sprinkler,
  globe: Globe,
  speaker: Speaker,
  truck: Truck,
}

export default function WorkshopModel({ object, status }: { object: string; status?: string }) {
  const Model = models[object]
  return (
    <group scale={1.22}>
      <Model />
      {status === "Semifinalist" && <Trophy />}
      {status === "In progress" && <SoundRings />}
    </group>
  )
}
