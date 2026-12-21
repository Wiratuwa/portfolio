import { useEffect, useRef, type ReactNode, type RefObject } from "react"
import { Outlines } from "@react-three/drei"
import { useFrame, useThree, type ThreeElements, type ThreeEvent } from "@react-three/fiber"
import { animate } from "animejs"
import { Vector3, type Group, type Mesh } from "three"

import { ObjectState, useObjectState } from "./object-state"
import { EMBER, SAND, STEEL } from "./palette"
import type { SceneEntry } from "./types"

/** A matte, shadowed mesh that gets the orange outline when its object is active. */
export function Part({ color = SAND, children, ...props }: ThreeElements["mesh"] & { color?: string }) {
  const { active } = useObjectState()
  return (
    <mesh castShadow receiveShadow {...props}>
      {children}
      <meshLambertMaterial color={color} />
      {active && <Outlines color={EMBER} thickness={3} />}
    </mesh>
  )
}

export const Box = ({ size, ...props }: ThreeElements["mesh"] & { size: [number, number, number]; color?: string }) => (
  <Part {...props}>
    <boxGeometry args={size} />
  </Part>
)

export const Cylinder = ({
  radius, height, sides = 8, ...props
}: ThreeElements["mesh"] & { radius: number; height: number; sides?: number; color?: string }) => (
  <Part {...props}>
    <cylinderGeometry args={[radius, radius, height, sides]} />
  </Part>
)

/** Tells the orange cursor dot, and the native cursor, that this is clickable. */
function setCursor(over: boolean) {
  document.body.style.cursor = over ? "pointer" : ""
  window.dispatchEvent(new CustomEvent("cursor:over", { detail: over }))
}

/** The platform every object stands on, with its ground at y = 0. */
export const Island = () => <Cylinder radius={1.75} height={0.4} position={[0, -0.2, 0]} color={STEEL} />

/** The size of an object: its ring, its (generous) hit area and where its label goes. */
export type Footprint = { ringY: number; ringRadius: number; hit: [number, number, number]; label: number }

type ClickableProps = {
  footprint: Footprint
  entry: SceneEntry
  position: [number, number, number]
  index: number
  hovered: boolean
  selected: boolean
  play: number
  motion: boolean
  onSelect: (id: string) => void
  onHover: (id: string | null) => void
  /** The page element that names the hovered object. */
  labelRef: RefObject<HTMLDivElement | null>
  children: ReactNode
}

const anchor = new Vector3()

/** An object that floats, lifts on hover and opens its entry on click or tap. */
export function ClickableObject({
  entry, position, index, hovered, selected, play, motion, onSelect, onHover, labelRef, footprint, children,
}: ClickableProps) {
  const liftRef = useRef<Group>(null)
  const floatRef = useRef<Group>(null)
  const ringRef = useRef<Mesh>(null)
  const clock = useRef(0)
  const invalidate = useThree((state) => state.invalidate)
  const active = hovered || selected

  useEffect(() => {
    const lift = liftRef.current!
    const y = hovered && !selected ? 0.28 : 0
    if (!motion) {
      lift.position.y = y
      invalidate()
      return
    }
    const animation = animate(lift.position, { y, duration: 350, ease: "outBack" })
    return () => {
      animation.cancel()
    }
  }, [hovered, selected, motion, invalidate])

  useFrame(({ camera, size }, delta) => {
    const float = floatRef.current!
    const ring = ringRef.current!
    // Counted here, so a paused scene carries on where it stopped instead of jumping.
    clock.current += Math.min(delta, 0.05)
    const time = clock.current
    float.position.y = 0.08 + (motion ? Math.sin(time * 1.3 + index * 2.1) * 0.07 : 0)
    const phase = motion ? (time * 0.55 + index * 0.33) % 1 : 0
    ring.scale.setScalar(1 + phase * 0.1)
    ;(ring.material as { opacity: number }).opacity = 0.85 - phase * 0.65

    // Keep the label above this object while it is the hovered one.
    const label = labelRef.current
    if (!hovered || selected || !label) return
    float.localToWorld(anchor.set(0, footprint.label, 0)).project(camera)
    const x = ((anchor.x + 1) / 2) * size.width
    const y = ((1 - anchor.y) / 2) * size.height
    // Stay inside the stage, which now ends just above the tallest object.
    const half = label.offsetHeight / 2 + 4
    label.style.transform = `translate(${x}px, ${Math.max(y, half)}px) translate(-50%, -50%)`
  })

  const point = (over: boolean) => {
    setCursor(over)
    onHover(over ? entry.id : null)
  }

  // Leaving the canvas view or switching to the list must not strand the cursor.
  useEffect(() => () => setCursor(false), [])

  return (
    <group position={position}>
      <mesh ref={ringRef} position-y={footprint.ringY} rotation-x={-Math.PI / 2} raycast={() => null}>
        <ringGeometry args={[footprint.ringRadius - 0.05, footprint.ringRadius + 0.05, 48]} />
        <meshBasicMaterial color={EMBER} transparent depthWrite={false} />
      </mesh>
      <group
        onPointerOver={(e: ThreeEvent<PointerEvent>) => {
          e.stopPropagation()
          if (e.pointerType === "mouse") point(true)
        }}
        onPointerOut={() => point(false)}
        onClick={(e) => {
          e.stopPropagation()
          if (e.delta < 10) onSelect(entry.id)
        }}
      >
        {/* A hit area larger than the model. */}
        <mesh position-y={footprint.hit[1] / 2 - 0.4} visible={false}>
          <boxGeometry args={footprint.hit} />
        </mesh>
        <group ref={liftRef}>
          <group ref={floatRef}>
            <ObjectState value={{ active, play, motion }}>{children}</ObjectState>
          </group>
        </group>
      </group>
    </group>
  )
}
