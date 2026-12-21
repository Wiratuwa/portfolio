// The "How I use AI" town: a platform for each assistant around the hand, in the same
// style and with the same scenery as the Competitions scene.
import { useMemo, useRef, useState, type RefObject } from "react"
import { useFrame } from "@react-three/fiber"
import type { Group, Mesh, MeshBasicMaterial } from "three"

import { GROUND, type Vec3 } from "../experience/layout"
import { ObjectState } from "../experience/object-state"
import { Island } from "../experience/scene-kit"
import { Campus } from "../experience/scenery"
import Prop from "./effects/props"
import Token from "./effects/token"
import { ramp, type Stage } from "./stage"
import { COS, RAD, SIN, type Town } from "./town"
import { EMBER } from "./effects/kit"

type Props = {
  town: Town
  stageRef: RefObject<Stage>
  /** The assistant under the pointer or focus, or -1. */
  heldRef: RefObject<number>
  iconsRef: RefObject<(HTMLDivElement | null)[]>
}

function Station({ index, spot, town, stageRef, heldRef, iconsRef }: Props & { index: number; spot: Vec3 }) {
  const root = useRef<Group>(null)
  const lift = useRef<Group>(null)
  const ring = useRef<Mesh>(null)
  const token = useRef<Group>(null)
  // Outlined while it is the one playing.
  const [active, setActive] = useState(false)
  const state = useMemo(() => ({ active, play: 0, motion: true }), [active])

  useFrame(({ clock, size }, delta) => {
    const stage = stageRef.current
    const on = heldRef.current === index || stage.lit === index
    if (on !== active) setActive(on)
    const appear = ramp(stage.appear, [index * 0.07, index * 0.07 + 0.5])
    root.current!.visible = appear > 0.01
    root.current!.scale.setScalar(Math.max(0.001, appear))

    const time = clock.elapsedTime
    const up = (on ? 0.3 : 0) + Math.sin(time * 1.3 + index * 2.1) * 0.07
    lift.current!.position.y += (up - lift.current!.position.y) * Math.min(1, delta * 9)
    const phase = (time * (on ? 1.2 : 0.55) + index * 0.33) % 1
    ring.current!.scale.setScalar(1 + phase * (on ? 0.22 : 0.1))
    ;(ring.current!.material as MeshBasicMaterial).opacity = (on ? 1 : 0.85) - phase * 0.65

    // In the finale the token leaves its platform for the fist.
    const g = stage.gather
    const zoom = town.layout.zoom
    // The hand's pivot, seen from the middle of the scene, in world units.
    const frame = document.querySelector('[data-hand="grid"]')!.getBoundingClientRect()
    const handX = (stage.x - frame.left - frame.width / 2) / zoom
    const handUp = (frame.top + frame.height / 2 - stage.y) / zoom
    const home: Vec3 = [1.1, 1.75 + Math.sin(time * 1.7 + index) * 0.08, 0]
    const to: Vec3 = [handX - spot[0], handUp * COS + 4 * SIN, -handUp * SIN + 4 * COS - spot[2]]
    const coin = token.current!
    coin.position.set(home[0] + (to[0] - home[0]) * g, home[1] + (to[1] - home[1]) * g, home[2] + (to[2] - home[2]) * g)
    coin.scale.setScalar(1.45 * (on ? 1.2 : 1) * (1 - g * 0.85))

    const icon = iconsRef.current[index]
    if (!icon) return
    const shown = appear > 0.95 && g < 0.9 && stage.arrive === 0
    icon.style.visibility = shown ? "visible" : "hidden"
    if (!shown) return
    coin.updateWorldMatrix(true, false)
    const e = coin.matrixWorld.elements
    const wide = Math.hypot(e[0], e[1], e[2])
    icon.style.transform = `translate(${size.width / 2 + e[12]}px, ${size.height / 2 - e[13]}px) translate(-50%, -50%) scale(${(wide * 0.42) / 48})`
  })

  return (
    <group position={spot}>
      <group ref={root}>
        <mesh ref={ring} position-y={GROUND} rotation-x={-Math.PI / 2}>
          <ringGeometry args={[1.92, 2.02, 48]} />
          <meshBasicMaterial color={EMBER} transparent depthWrite={false} />
        </mesh>
        <group ref={lift}>
          <ObjectState value={state}>
            <Island />
            <group position={[-0.25, 0.8, 0]} scale={1.8}>
              <Prop index={index} />
            </group>
          </ObjectState>
          <group ref={token} rotation-x={-RAD}>
            <Token />
          </group>
        </group>
      </group>
    </group>
  )
}

/** Placed so that the middle of the world sits on the middle of the pinned scene. */
export default function Stations(props: Props) {
  const { town } = props
  const world = useRef<Group>(null)

  useFrame(({ size }) => {
    const scene = document.querySelector('[data-hand="grid"]')?.getBoundingClientRect()
    const group = world.current!
    group.visible = Boolean(scene) && scene!.bottom > 0 && scene!.top < size.height
    if (!group.visible) {
      props.iconsRef.current.forEach((icon) => icon && (icon.style.visibility = "hidden"))
      return
    }
    group.position.set(scene!.left + scene!.width / 2 - size.width / 2, size.height / 2 - (scene!.top + scene!.height / 2), -600)
    group.scale.setScalar(town.layout.zoom)
  })

  return (
    <group ref={world} rotation-x={RAD}>
      <Campus layout={town.layout} motion walks={town.walks} />
      <group position={town.hub}>
        <Island />
      </group>
      {town.spots.map((spot, i) => (
        <Station key={i} {...props} index={i} spot={spot} />
      ))}
    </group>
  )
}
