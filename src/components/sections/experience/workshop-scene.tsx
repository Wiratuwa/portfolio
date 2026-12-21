import { GROUND } from "./layout"
import { usePick } from "./object-state"
import SceneCanvas from "./scene-canvas"
import { ClickableObject, Island, type Footprint } from "./scene-kit"
import { Campus } from "./scenery"
import type { SceneProps } from "./types"
import WorkshopModel from "./workshop-models"

const PLATFORM: Footprint = { ringY: GROUND, ringRadius: 1.97, hit: [4.2, 2.8, 4.2], label: 3.1 }

export default function WorkshopScene({ entries, selected, hovered, motion, layout, active, onSelect, onHover, labelRef, tagsRef }: SceneProps) {
  const index = entries.findIndex((entry) => entry.id === selected)
  const pick = usePick(selected, index)
  const { spots } = layout
  const [x, , z] = spots[index] ?? [0, 0, 0]

  return (
    <SceneCanvas
      motion={motion}
      active={active}
      layout={layout}
      tagsRef={tagsRef}
      focus={index < 0 ? null : [x, 0.8, z]}
      onMiss={() => selected && onSelect(null)}
    >
      <Campus layout={layout} motion={motion} />
      {entries.map((entry, i) => (
        <ClickableObject
          key={entry.id}
          entry={entry}
          index={i}
          position={spots[i]}
          footprint={PLATFORM}
          hovered={hovered === entry.id}
          selected={selected === entry.id}
          play={selected === entry.id ? pick.play : 0}
          motion={motion}
          onSelect={onSelect}
          onHover={onHover}
          labelRef={labelRef}
        >
          <Island />
          <WorkshopModel object={entry.object} status={entry.status} />
        </ClickableObject>
      ))}
    </SceneCanvas>
  )
}
