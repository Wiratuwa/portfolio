// Where the platforms go. No React here: it only reads the page's grid.
import type { SceneLayout, Vec3 } from "../experience/layout"

export const TILT = 40
export const RAD = (TILT * Math.PI) / 180
export const SIN = Math.sin(RAD)
export const COS = Math.cos(RAD)

export type Town = {
  layout: SceneLayout
  /** Stations in order, without the hand's own platform. */
  spots: Vec3[]
  hub: Vec3
  /** Walkways, as pairs of places. The hand's platform is the one after the last station. */
  walks: [number, number][]
}

/** Reads the page's grid and turns it into places in the 3D world. Scrolling does not change it. */
export function measureTown(scene: HTMLElement, hand: number): Town | null {
  const frame = scene.getBoundingClientRect()
  const pads = [...scene.querySelectorAll('[data-hand="pad"]')].map((el) => el.getBoundingClientRect())
  const labels = [...scene.querySelectorAll('[data-hand="label"]')].map((el) => el.getBoundingClientRect())
  const core = scene.querySelector('[data-hand="core"]')?.getBoundingClientRect()
  if (!pads.length || !core || !pads[0].width) return null
  const zoom = Math.max(8, Math.min(...pads.map((pad) => Math.min(pad.width / 4.1, pad.height / 3.6))))

  // A point on screen, as a place on the floor.
  const floor = (x: number, y: number): Vec3 => [
    (x - frame.left - frame.width / 2) / zoom,
    0,
    (y - frame.top - frame.height / 2) / (zoom * SIN),
  ]
  const spots = pads.map((pad) => floor(pad.left + pad.width / 2, pad.bottom - 1.6 * zoom))
  const hub = floor(core.left + core.width / 2, core.top + core.height / 2 + hand * 2.6)
  // Kept clear of scenery: the powers play here, above the hand.
  const stagecraft = floor(core.left + core.width / 2, core.top + core.height / 2 - hand * 2.4)

  // Level walkways only: a sloping one would run through a name.
  const HUB = spots.length
  const wide = frame.width >= 720
  const walks: [number, number][] = wide
    ? [[0, 1], [2, 3], [4, 5], [6, 7], [5, HUB], [HUB, 6]]
    : [[6, HUB], [HUB, 7]]
  return {
    walks,
    spots,
    hub,
    layout: {
      vertical: frame.width < 720,
      spots: [...spots, hub, stagecraft],
      anchors: labels.map((label) => floor(label.left + label.width / 2, label.top)),
      zoom,
      width: frame.width,
      height: frame.height,
      target: [0, 0, 0],
      tilt: TILT,
      closeness: 1,
    },
  }
}
