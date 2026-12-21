// Shared pieces for the effects.
import { useRef, type ReactNode, type RefObject } from "react"
import { useFrame } from "@react-three/fiber"
import type { Group } from "three"

import { EMBER, INK, SAND, STEEL } from "../../experience/palette"
import type { Stage } from "../stage"

export { EMBER, INK, SAND, STEEL }

export const Mat = ({ color, opacity = 1 }: { color: string; opacity?: number }) => (
  <meshLambertMaterial color={color} transparent={opacity < 1} opacity={opacity} />
)

export const Glow = ({ color = EMBER, opacity = 1 }: { color?: string; opacity?: number }) => (
  <meshBasicMaterial color={color} transparent={opacity < 1} opacity={opacity} depthWrite={opacity === 1} />
)

type Props = {
  stageRef: RefObject<Stage>
  /** Which assistant. */
  index: number
  /** Where it belongs, in hand units from the middle of the palm. */
  at: [number, number]
  size?: number
  children: ReactNode
}

/** Puts its children beside the hand while its power plays. */
export function Cluster({ stageRef, index, at, size = 1, children }: Props) {
  const ref = useRef<Group>(null)
  useFrame(({ size: screen }) => {
    const stage = stageRef.current
    const power = stage.powers[index]
    const group = ref.current!
    group.visible = power.show > 0.001
    if (!group.visible) return
    // Around the hand, whose place is given in screen pixels.
    group.position.set(
      stage.x - screen.width / 2 + at[0] * stage.size,
      screen.height / 2 - stage.y + at[1] * stage.size,
      stage.size * 1.2,
    )
    group.scale.setScalar(stage.size * size * power.show)
  })
  return <group ref={ref}>{children}</group>
}
