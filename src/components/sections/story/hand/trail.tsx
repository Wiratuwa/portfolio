// A short orange streak behind a fingertip. It only shows while the tip moves fast.
import { useMemo, useRef, type RefObject } from "react"
import { useFrame } from "@react-three/fiber"
import { AdditiveBlending, BufferAttribute, BufferGeometry, Color, DoubleSide, Vector3, type Object3D } from "three"

import { EMBER } from "../../experience/palette"

const LENGTH = 14

export default function Trail({ tipsRef, digit, width }: { tipsRef: RefObject<(Object3D | null)[]>; digit: number; width: number }) {
  const history = useRef<Vector3[]>([])
  const geometry = useMemo(() => {
    const built = new BufferGeometry()
    built.setAttribute("position", new BufferAttribute(new Float32Array(LENGTH * 6), 3))
    built.setAttribute("color", new BufferAttribute(new Float32Array(LENGTH * 6), 3))
    built.setIndex(Array.from({ length: LENGTH - 1 }, (_, i) => [i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2]).flat())
    return built
  }, [])
  const shape = useRef<BufferGeometry>(null)

  useFrame(() => {
    const tip = tipsRef.current[digit]
    if (!tip || !shape.current) return
    const list = history.current
    list.unshift(tip.getWorldPosition(new Vector3()))
    list.length = Math.min(list.length, LENGTH)
    const position = shape.current.getAttribute("position") as BufferAttribute
    const color = shape.current.getAttribute("color") as BufferAttribute
    const ember = new Color(EMBER)
    for (let i = 0; i < LENGTH; i++) {
      const at = list[Math.min(i, list.length - 1)]
      const ahead = list[Math.max(0, Math.min(i, list.length - 1) - 1)]
      const dx = ahead.x - at.x
      const dy = ahead.y - at.y
      const length = Math.hypot(dx, dy)
      // Faster means brighter; a resting hand leaves nothing.
      const strength = Math.min(1, Math.max(0, length / width - 0.25)) * (1 - i / LENGTH)
      const half = (width / 2) * (1 - i / LENGTH)
      const nx = length ? (-dy / length) * half : 0
      const ny = length ? (dx / length) * half : 0
      position.setXYZ(i * 2, at.x + nx, at.y + ny, at.z)
      position.setXYZ(i * 2 + 1, at.x - nx, at.y - ny, at.z)
      color.setXYZ(i * 2, ember.r * strength, ember.g * strength, ember.b * strength)
      color.setXYZ(i * 2 + 1, ember.r * strength, ember.g * strength, ember.b * strength)
    }
    position.needsUpdate = true
    color.needsUpdate = true
  })

  return (
    <mesh frustumCulled={false}>
      <primitive object={geometry} ref={shape} attach="geometry" />
      <meshBasicMaterial vertexColors transparent depthWrite={false} blending={AdditiveBlending} side={DoubleSide} />
    </mesh>
  )
}
