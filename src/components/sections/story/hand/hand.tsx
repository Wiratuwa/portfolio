// The smooth right hand, built in code. Palm faces the camera, fingers up, thumb on the left.
// One unit is about a third of the hand's height; the pivot is the middle of the palm.
import { useLayoutEffect, useMemo, useRef, type RefObject } from "react"
import { useFrame } from "@react-three/fiber"
import { Vector2, type Group, type Object3D } from "three"

import { buildHand } from "./mesh"
import { HandMotion, type Frame } from "./motion"
import type { PoseName } from "./poses"
import { SUB, skinMaterial } from "./skin"

/** The cuff's rounded cross-section, spun round the wrist. */
const BAND = [
  [0, -0.22], [0.4, -0.22], [0.47, -0.2], [0.505, -0.14], [0.5, -0.06], [0.45, 0.14], [0.42, 0.2], [0.36, 0.22], [0, 0.22],
].map(([x, y]) => new Vector2(x, y))

/** The floating cuff below the wrist, with two loose rings. */
function Cuff({ motion }: { motion: boolean }) {
  const root = useRef<Group>(null)
  const upper = useRef<Group>(null)
  const lower = useRef<Group>(null)
  const material = useMemo(() => skinMaterial(), [])
  useFrame(({ clock }) => {
    if (!motion) return
    const t = clock.elapsedTime
    root.current!.position.y = Math.sin(t * 1.5) * 0.05
    upper.current!.rotation.set(Math.sin(t * 1.1) * 0.16, t * 0.8, Math.cos(t * 0.9) * 0.14)
    upper.current!.position.y = -0.26 + Math.sin(t * 2) * 0.025
    lower.current!.rotation.set(Math.cos(t * 0.8) * 0.18, -t * 0.6, Math.sin(t * 1.3) * 0.12)
  })
  return (
    <group ref={root}>
      <group ref={upper} position-y={-0.26}>
        <mesh rotation-x={Math.PI / 2}>
          <torusGeometry args={[0.43, 0.032, 12, 64]} />
          <meshBasicMaterial color={SUB} />
        </mesh>
      </group>
      <mesh position-y={-0.62} scale={[1, 1, 0.68]} material={material}>
        <latheGeometry args={[BAND, 48]} />
      </mesh>
      <group ref={lower} position-y={-0.98}>
        <mesh rotation-x={Math.PI / 2}>
          <torusGeometry args={[0.52, 0.022, 12, 64]} />
          <meshBasicMaterial color={SUB} />
        </mesh>
      </group>
    </group>
  )
}

type Props = {
  pose: PoseName
  /** False: no springs, wobble or floating. */
  motion?: boolean
  /** Filled with the five fingertips, thumb first. */
  tipsRef?: RefObject<(Object3D | null)[]>
}

export default function Hand({ pose, motion = true, tipsRef }: Props) {
  const controller = useMemo(() => new HandMotion("open"), [])
  const body = useRef<Group>(null)
  const turn = useRef<Group>(null)
  // 0 is the thumb, then index to pinky; three joints each.
  const joints = useRef<Object3D[][]>([])

  // Declared first, so the joints are found before the first pose is applied.
  useLayoutEffect(() => {
    const find = (name: string) => turn.current!.getObjectByName(name)!
    const digits = [0, 1, 2, 3, 4]
    joints.current = digits.map((d) => [0, 1, 2].map((i) => find(`joint-${d}-${i}`)))
    if (tipsRef) tipsRef.current = digits.map((d) => find(`tip-${d}`))
  }, [tipsRef])

  useLayoutEffect(() => {
    if (motion) controller.set(pose)
    else controller.jump(pose === "snap" ? "snapReady" : pose)
  }, [controller, pose, motion])

  const apply = (frame: Frame) => {
    const [splay, lift, twist, middle, end] = frame.thumb
    const thumb = joints.current[0]
    thumb[0].rotation.set(lift, twist, splay, "ZXY")
    thumb[1].rotation.set(middle, 0, -middle * 0.15)
    thumb[2].rotation.set(end, 0, 0)
    frame.fingers.forEach(([a, b, c, spread], i) => {
      const finger = joints.current[i + 1]
      finger[0].rotation.set(a, 0, spread, "ZXY")
      finger[1].rotation.x = b
      finger[2].rotation.x = c
    })
    turn.current!.rotation.set(frame.turn[0], frame.turn[1], frame.turn[2])
    // Squash keeps the volume: shorter means wider.
    const s = Math.max(-0.12, Math.min(0.12, frame.squash))
    body.current!.scale.set(1 + s, 1 - s, 1 + s)
  }

  useFrame((_, delta) => apply(controller.step(motion ? delta : 0)))

  const rig = useMemo(() => buildHand(), [])

  return (
    <group ref={turn}>
      <group ref={body}>
        <group position-y={-0.7}>
          <primitive object={rig.root} />
          <Cuff motion={motion} />
        </group>
      </group>
    </group>
  )
}
