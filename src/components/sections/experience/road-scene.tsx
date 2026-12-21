import { useEffect, useMemo, useRef } from "react"
import { useThree } from "@react-three/fiber"
import { animate } from "animejs"
import { AdditiveBlending, CatmullRomCurve3, Vector3, type Mesh } from "three"

import { GROUND, LANE, type SceneLayout } from "./layout"
import { usePick } from "./object-state"
import { EMBER, SAND } from "./palette"
import RoadModel from "./road-models"
import SceneCanvas from "./scene-canvas"
import { Town } from "./scenery"
import { ClickableObject, type Footprint } from "./scene-kit"
import type { SceneProps } from "./types"

const ISLAND: Footprint = { ringY: GROUND, ringRadius: 1.97, hit: [4.2, 2.8, 4.2], label: 2.9 }
const LANE_Y = -0.5
const GLOW = [{ width: 0.075, opacity: 1 }, { width: 0.18, opacity: 0.22 }, { width: 0.36, opacity: 0.09 }]

/** A smooth curve that passes beside every island, in order. */
function roadCurve({ spots, vertical }: SceneLayout) {
  const beside = spots.map(([x, , z]) => (vertical ? new Vector3(x + LANE, 0, z) : new Vector3(x, 0, z + LANE)))
  const lead = vertical ? new Vector3(0, 0, 2.6) : new Vector3(2.6, 0, 0.3)
  const first = beside[0].clone().sub(lead)
  const last = beside[beside.length - 1].clone().add(lead)
  return new CatmullRomCurve3([first, ...beside, last])
}

/** The glowing path, a stub to each island and the marker that travels along it. */
function Road({ curve, layout, at, motion }: { curve: CatmullRomCurve3; layout: SceneLayout; at: number; motion: boolean }) {
  const markerRef = useRef<Mesh>(null)
  const trip = useRef({ t: 0, curve: null as CatmullRomCurve3 | null })
  const invalidate = useThree((state) => state.invalidate)
  const { spots, vertical } = layout
  const reach = LANE - 1.75

  useEffect(() => {
    // The curve runs through its control points at even steps of t.
    const t = (at + 1) / (spots.length + 1)
    const place = () => {
      markerRef.current!.position.copy(curve.getPoint(trip.current.t)).setY(LANE_Y + 0.32)
      invalidate()
    }
    const redrawn = trip.current.curve !== curve
    trip.current.curve = curve
    if (!motion || redrawn) {
      trip.current.t = t
      place()
      return
    }
    const travel = animate(trip.current, { t, duration: 800, ease: "inOutQuad", onUpdate: place })
    return () => {
      travel.cancel()
    }
  }, [at, curve, spots.length, motion, invalidate])

  return (
    <group>
      {GLOW.map(({ width, opacity }) => (
        <mesh key={width} position-y={LANE_Y} scale-y={0.25} raycast={() => null}>
          <tubeGeometry args={[curve, 120, width, 8]} />
          <meshBasicMaterial
            color={EMBER}
            transparent={opacity < 1}
            opacity={opacity}
            depthWrite={opacity === 1}
            blending={opacity < 1 ? AdditiveBlending : undefined}
          />
        </mesh>
      ))}
      {spots.map(([x, , z], index) => (
        <mesh
          key={index}
          position={vertical ? [x + 1.75 + reach / 2, LANE_Y, z] : [x, LANE_Y, z + 1.75 + reach / 2]}
          raycast={() => null}
        >
          <boxGeometry args={vertical ? [reach, 0.04, 0.1] : [0.1, 0.04, reach]} />
          <meshBasicMaterial color={EMBER} />
        </mesh>
      ))}
      <mesh ref={markerRef} raycast={() => null}>
        <octahedronGeometry args={[0.24]} />
        <meshBasicMaterial color={SAND} />
      </mesh>
    </group>
  )
}

export default function RoadScene({ entries, selected, hovered, motion, layout, active, onSelect, onHover, labelRef, tagsRef }: SceneProps) {
  const index = entries.findIndex((entry) => entry.id === selected)
  const pick = usePick(selected, index)

  const { spots, vertical } = layout
  const curve = useMemo(() => roadCurve(layout), [layout])
  const [x, , z] = spots[index] ?? [0, 0, 0]

  return (
    <SceneCanvas
      motion={motion}
      active={active}
      layout={layout}
      tagsRef={tagsRef}
      focus={index < 0 ? null : [x, vertical ? 0.8 : 0.4, z]}
      onMiss={() => selected && onSelect(null)}
    >
      <Road curve={curve} layout={layout} at={pick.at} motion={motion} />
      <Town layout={layout} curve={curve} motion={motion} />
      {entries.map((entry, i) => {
        return (
          <ClickableObject
            key={entry.id}
            entry={entry}
            index={i}
            position={spots[i]}
            hovered={hovered === entry.id}
            selected={selected === entry.id}
            play={selected === entry.id ? pick.play : 0}
            motion={motion}
            onSelect={onSelect}
            onHover={onHover}
            labelRef={labelRef}
            footprint={ISLAND}
          >
            <RoadModel object={entry.object} />
          </ClickableObject>
        )
      })}
    </SceneCanvas>
  )
}
