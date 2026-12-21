// Finds spots for scenery that stay clear of the platforms, labels and road.
import { REACH, type SceneLayout } from "./layout"

export const FLOOR = -0.55

export type Item = {
  x: number
  y: number
  z: number
  turn: number
  size: number
  /** Extra length along x, for paths. */
  stretch?: number
}

export type Wish = { name: string; count: number; radius: number; tall: number; floats?: number }

/** What the overview shows, in world units. "Up" is the screen's vertical. */
export function viewOf({ spots, target, zoom, width, height, tilt }: SceneLayout) {
  const angle = (tilt * Math.PI) / 180
  const sin = Math.sin(angle)
  const cos = Math.cos(angle)
  const middle = -target[2] * sin
  return {
    sin,
    cos,
    up: (y: number, z: number) => y * cos - z * sin,
    left: target[0] - width / zoom / 2,
    right: target[0] + width / zoom / 2,
    bottom: middle - height / zoom / 2,
    top: middle + height / zoom / 2,
    backZ: Math.min(...spots.map((s) => s[2])),
    frontZ: Math.max(...spots.map((s) => s[2])),
    middleZ: spots.reduce((sum, s) => sum + s[2], 0) / spots.length,
  }
}

/** The same "random" numbers on every visit. */
function dice(seed: number) {
  return () => {
    seed = (seed * 16807) % 2147483647
    return seed / 2147483647
  }
}

export function place(layout: SceneLayout, wishes: Wish[], road: [number, number][], seed: number) {
  const view = viewOf(layout)
  const roll = dice(seed)
  const taken: { x: number; z: number; r: number }[] = []
  const found: Record<string, Item[]> = {}
  const labelHalf = 80 / layout.zoom
  const labelTall = 52 / layout.zoom
  const { left, right, bottom, top, sin, cos, up } = view

  for (const { name, count, radius: r, tall, floats } of wishes) {
    // Phones have half the room, so they get half the scenery.
    const wanted = layout.vertical ? Math.ceil(count / 2) : count
    const list: Item[] = []
    found[name] = list

    for (let attempt = 0; attempt < 1200 && list.length < wanted; attempt++) {
      const size = 0.85 + roll() * 0.3
      const x = left + r + roll() * (right - left - 2 * r)
      const z = view.backZ - 6 + roll() * (view.frontZ - view.backZ + 10)
      const y = FLOOR + (floats ?? 0)
      const low = up(y - (floats ? r : 0), z + r)
      const high = up(y + tall * size, z)
      if (low < bottom + 0.05 || high > top - 0.05) continue

      // Mostly the back and the sides.
      const edge = Math.min(x - left, right - x) < (right - left) * 0.14
      if (z > view.middleZ && !edge && roll() < 0.7) continue

      const crowds = layout.spots.some(([px, , pz]) => {
        if (Math.hypot(x - px, z - pz) < REACH + r + 0.15) return true
        // Standing in front, it would hide part of the platform.
        return Math.abs(x - px) < 1.8 + r && z > pz && z - pz < REACH + r + (tall * cos) / sin
      })
      const underLabel = layout.anchors.some(([ax, ay, az]) => {
        const at = up(ay, az)
        return Math.abs(x - ax) < labelHalf + r && high > at - labelTall && low < at
      })
      const onRoad = road.some(([rx, rz]) => Math.hypot(x - rx, z - rz) < 0.35 + r)
      const onOther = !floats && taken.some((o) => Math.hypot(x - o.x, z - o.z) < r + o.r + 0.08)
      if (crowds || underLabel || onRoad || onOther) continue

      if (!floats) taken.push({ x, z, r })
      list.push({ x, y, z, turn: (roll() - 0.5) * 1.2, size })
    }
  }
  return found
}

