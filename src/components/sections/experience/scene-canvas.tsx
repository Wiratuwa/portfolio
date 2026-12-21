import { useEffect, useRef, type ReactNode, type RefObject } from "react"
import { Canvas, useFrame, useThree } from "@react-three/fiber"
import { animate } from "animejs"
import { Vector3, type OrthographicCamera } from "three"

import { GROUND, TOP, type SceneLayout, type Vec3 } from "./layout"

type Layout = {
  layout: SceneLayout
  /** Centre of the selected object. */
  focus: Vec3 | null
}

const PANEL = 352
const DISTANCE = 30

/** Orthographic camera that eases between the overview and one object. */
function CameraRig({ layout, focus, motion }: Layout & { motion: boolean }) {
  const { width, height } = useThree((state) => state.size)
  const invalidate = useThree((state) => state.invalidate)
  const { vertical, tilt, closeness } = layout
  const elevation = (tilt * Math.PI) / 180
  const rig = useRef({ x: 0, y: 0, z: 0, zoom: 0 })
  const drift = useRef({ x: 0, y: 0 })
  const lastSize = useRef("")

  let zoom = layout.zoom
  let [x, y, z] = focus ?? layout.target
  if (focus && vertical) {
    zoom = layout.zoom * 1.15
    // The sheet covers the lower half: keep the object near the top.
    const shift = Math.max(0, height / 2 - 170) / zoom
    y -= Math.cos(elevation) * shift
    z += Math.sin(elevation) * shift
  } else if (focus) {
    // Closer, but the whole object and its label stay inside the stage.
    const sin = Math.sin(elevation)
    const cos = Math.cos(elevation)
    const depth = layout.anchors[0][2] - layout.spots[0][2]
    const high = TOP * cos
    const low = GROUND * cos - depth * sin
    zoom = Math.max(layout.zoom, Math.min(layout.zoom * closeness, (height - 120) / (high - low)))
    z -= ((high + low) / 2 - 32 / zoom) / sin
    x += PANEL / 2 / zoom
  }

  // Only numbers in the dependencies: a re-render (hover, say) must not restart
  // or cut short a camera move that is already under way.
  useEffect(() => {
    const next = { x, y, z, zoom }
    const size = `${width}x${height}@${layout.zoom}`
    const resized = size !== lastSize.current
    lastSize.current = size
    // A resize just refits. Everything else is a camera move.
    if (!motion || resized || !rig.current.zoom) {
      Object.assign(rig.current, next)
      invalidate()
      return
    }
    const flight = animate(rig.current, { ...next, duration: 800, ease: "inOutQuad", onUpdate: () => invalidate() })
    return () => {
      flight.cancel()
    }
  }, [x, y, z, zoom, width, height, layout.zoom, motion, invalidate])

  useFrame((state) => {
    const { pointer } = state
    const camera = state.camera as OrthographicCamera
    const at = rig.current
    if (!at.zoom) return
    const ease = drift.current
    ease.x += ((motion ? pointer.x : 0) - ease.x) * 0.05
    ease.y += ((motion ? pointer.y : 0) - ease.y) * 0.05
    const tx = at.x + ease.x * 0.25
    const ty = at.y + ease.y * 0.15
    camera.position.set(tx, ty + Math.sin(elevation) * DISTANCE, at.z + Math.cos(elevation) * DISTANCE)
    camera.rotation.set(-elevation, 0, 0)
    camera.zoom = at.zoom
    camera.updateProjectionMatrix()
    // The labels are projected before the frame is drawn.
    camera.updateMatrixWorld()
  })

  return null
}

const point = new Vector3()

/** Keeps each page label under its platform as the camera moves. */
function Tags({ anchors, tagsRef }: { anchors: Vec3[]; tagsRef: RefObject<(HTMLDivElement | null)[]> }) {
  useFrame(({ camera, size }) => {
    anchors.forEach((anchor, i) => {
      const tag = tagsRef.current[i]
      if (!tag) return
      point.set(...anchor).project(camera)
      const x = ((point.x + 1) / 2) * size.width
      const y = ((1 - point.y) / 2) * size.height
      tag.style.transform = `translate(${x}px, ${y}px) translate(-50%, 0)`
      tag.style.visibility = "visible"
    })
  })
  return null
}

type Props = Layout & {
  motion: boolean
  active: boolean
  tagsRef: RefObject<(HTMLDivElement | null)[]>
  onMiss: () => void
  children: ReactNode
}

export default function SceneCanvas({ motion, active, onMiss, children, tagsRef, ...view }: Props) {
  return (
    <Canvas
      orthographic
      flat
      shadows="percentage"
      dpr={[1, 1.5]}
      camera={{ position: [0, 16, 26], near: 0.1, far: 200, zoom: 50 }}
      // Only the leading scene animates; the other keeps its last frame.
      frameloop={active && motion ? "always" : "demand"}
      onPointerMissed={onMiss}
      // Vertical swipes always scroll the page.
      style={{ touchAction: "pan-y" }}
    >
      <ambientLight intensity={1.5} />
      <directionalLight
        castShadow
        color="#f5e6cf"
        intensity={2}
        position={[6, 10, 7]}
        shadow-mapSize={[1024, 1024]}
        shadow-radius={5}
        shadow-camera-left={-16}
        shadow-camera-right={16}
        shadow-camera-top={16}
        shadow-camera-bottom={-16}
        shadow-bias={-0.0005}
      />
      <directionalLight color="#b2c0c4" intensity={0.85} position={[-8, 4, 2]} />
      <CameraRig {...view} motion={motion} />
      <Tags anchors={view.layout.anchors} tagsRef={tagsRef} />
      {children}
    </Canvas>
  )
}
