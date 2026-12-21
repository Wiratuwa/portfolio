// Where everything stands and how big the stage must be. No three.js here, so the
// page can size a stage before the 3D code has loaded.

export type Vec3 = [number, number, number]

export type SceneLayout = {
  vertical: boolean
  /** Platform centres, in entry order. */
  spots: Vec3[]
  /** Where each label hangs, in entry order. */
  anchors: Vec3[]
  /** Pixels per world unit. */
  zoom: number
  /** Stage size in pixels. */
  width: number
  height: number
  /** What the camera looks at in the overview. */
  target: Vec3
  /** Camera tilt in degrees. */
  tilt: number
  /** How much closer than the overview a selection is, on wide screens. */
  closeness: number
}

export type Plan = (count: number, width: number, vertical: boolean, maxHeight: number) => SceneLayout

/** Radius of a platform with its pulsing ring. */
export const REACH = 2.1
export const GROUND = -0.52
/** Distance from an island centre to the road. */
export const LANE = 2.45

/** Height of the tallest model. */
export const TOP = 2.7
const LABEL_ROOM = 56
const PAD = 12

type Recipe = {
  vertical: boolean
  spots: Vec3[]
  /** How far in front of the centre the label hangs. */
  labelDepth: number
  /** Extra width to the right of the platforms, for the phone road. */
  extraRight?: number
  tilt: number
}

function frame({ vertical, spots, labelDepth, extraRight = 0, tilt }: Recipe, width: number, maxHeight: number): SceneLayout {
  const angle = (tilt * Math.PI) / 180
  const sin = Math.sin(angle)
  const cos = Math.cos(angle)
  // Screen height of a point, in world units, measured upwards.
  const up = (y: number, z: number) => y * cos - z * sin

  const xs = spots.map(([x]) => x)
  const minX = Math.min(...xs) - REACH
  const maxX = Math.max(...xs) + REACH + extraRight
  const top = Math.max(...spots.map(([, , z]) => Math.max(up(TOP, z), up(GROUND, z - REACH))))
  const bottom = Math.min(...spots.map(([, , z]) => up(GROUND, z + labelDepth)))

  // Fill most of the width; phones have no room to spare for margins.
  const fill = vertical ? 0.93 : 0.85
  let zoom = (fill * width) / (maxX - minX)
  let placed = spots

  // Very wide windows: rather than outgrow the screen, spread the platforms apart.
  const tallest = (maxHeight - PAD - LABEL_ROOM) / (top - bottom)
  if (!vertical && zoom > tallest) {
    zoom = tallest
    const span = Math.max(...xs) - Math.min(...xs)
    const spread = ((fill * width) / zoom - 2 * REACH) / span
    placed = spots.map(([x, y, z]) => [x * spread, y, z])
  }

  const content = (top - bottom) * zoom + PAD + LABEL_ROOM
  const height = Math.round(vertical ? content : Math.max(content, 340))
  const spare = (height - content) / 2
  const middle = top - (height / 2 - PAD - spare) / zoom
  const centre = (Math.min(...placed.map(([x]) => x)) + Math.max(...placed.map(([x]) => x)) + extraRight) / 2

  return {
    vertical,
    spots: placed,
    anchors: placed.map(([x, , z]) => [x, GROUND, z + labelDepth]),
    zoom,
    width,
    height,
    target: [centre, 0, -middle / sin],
    tilt,
    closeness: 1.35,
  }
}

/** Three islands beside the road, at slightly different depths. */
export const planRoad: Plan = (count, width, vertical, maxHeight) => {
  const spots: Vec3[] = Array.from({ length: count }, (_, i) => {
    const along = i - (count - 1) / 2
    return vertical ? [[-0.35, 0.2][i % 2], 0, along * 6.2] : [along * 5.4, 0, [0.6, -1.5, 0.9][i % 3]]
  })
  return frame(
    vertical
      ? { vertical, spots, labelDepth: 2.1, extraRight: LANE - REACH + 0.4, tilt: 50 }
      : { vertical, spots, labelDepth: 2.75, tilt: 32 },
    width,
    maxHeight,
  )
}

/** A zigzag of platforms: two rows across a wide screen, one column on a phone. */
export const planWorkshop: Plan = (count, width, vertical, maxHeight) => {
  const spots: Vec3[] = Array.from({ length: count }, (_, i) => {
    const along = i - (count - 1) / 2
    return vertical ? [i % 2 ? 0.55 : -0.55, 0, along * 6.2] : [along * 3, 0, i % 2 ? 2.4 : -2.4]
  })
  return frame({ vertical, spots, labelDepth: 2.15, tilt: vertical ? 50 : 40 }, width, maxHeight)
}
