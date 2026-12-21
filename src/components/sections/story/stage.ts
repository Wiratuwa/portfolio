// Everything the story shows at one moment, worked out from the scroll position alone,
// so scrolling back cannot get stuck. Hover and the Contact behaviour are added on top.
import type { PoseName } from "./hand/poses"
import { SCROLL } from "./timing"

export type Stage = {
  /** Hand pivot on screen, in pixels from the top left. */
  x: number
  y: number
  /** Pixels per hand unit. */
  size: number
  scale: number
  /** Turn about the upright axis. */
  spin: number
  /** Turn in the plane of the screen; 0 is fingers up. */
  angle: number
  /** Point the index finger at this element, when set. */
  aim: Element | null
  portal: { open: number; x: number; y: number }
  /** Screen height above which the hand is still inside the portal. */
  clip: number | null
  pose: PoseName
  jab: number
  /** Which assistant is playing, or -1. */
  lit: number
  powers: { show: number; t: number }[]
  /** The five fingertips, thumb first. */
  glow: number[]
  flare: number
  /** Platforms popping in as the scene arrives. */
  appear: number
  /** Tokens pulled into the fist. */
  gather: number
  /** 0 away from Contact, 1 landed. */
  arrive: number
}

export const createStage = (): Stage => ({
  x: 0, y: -1000, size: 60, scale: 0, spin: 0, angle: 0, aim: null,
  portal: { open: 0, x: 0, y: 0 },
  clip: null, pose: "open", jab: 0, lit: -1,
  powers: Array.from({ length: 8 }, () => ({ show: 0, t: 0 })),
  glow: [0, 0, 0, 0, 0], flare: 0, appear: 0, gather: 0, arrive: 0,
})

const clamp = (v: number) => Math.min(1, Math.max(0, v))
/** 0 before `from`, 1 after `to`, eased between. */
export const ramp = (v: number, [from, to]: number[]) => {
  const t = clamp((v - from) / (to - from))
  return t * t * (3 - 2 * t)
}
const mix = (a: number, b: number, t: number) => a + (b - a) * t
/** Past the target and back. */
const overshoot = (t: number) => 1 + 2.7 * (t - 1) ** 3 + 1.7 * (t - 1) ** 2

export type Anchors = {
  top: HTMLElement
  runway: HTMLElement
  scene: HTMLElement
  core: HTMLElement
  stations: HTMLElement[]
  landing: HTMLElement | null
}

const one = (name: string) => document.querySelector<HTMLElement>(`[data-hand="${name}"]`)

export function findAnchors(): Anchors | null {
  const top = one("top")
  const runway = one("runway")
  const scene = one("scene")
  const core = one("core")
  if (!top || !runway || !scene || !core) return null
  const stations = [...scene.querySelectorAll<HTMLElement>('[data-hand="station"]')]
  return { top, runway, scene, core, stations, landing: one("landing") }
}

export const handSize = (core: { width: number; height: number }) =>
  Math.max(32, Math.min(90, core.width / 3.3, core.height / 8.6))

export function computeStage(a: Anchors, stage: Stage, vh: number) {
  const top = a.top.getBoundingClientRect().top
  const runway = a.runway.getBoundingClientRect()
  const scene = a.scene.getBoundingClientRect()
  const core = a.core.getBoundingClientRect()
  const stickTop = parseFloat(getComputedStyle(a.scene).top) || 0
  let size = handSize(core)

  // The middle of the pinned scene: where the hand lives while it works.
  const x = core.left + core.width / 2
  const middle = stickTop + (core.top - scene.top) + core.height / 2 + size * 0.3

  stage.x = x
  stage.y = middle
  stage.pose = "open"
  stage.spin = stage.angle = stage.jab = stage.flare = stage.gather = 0
  stage.aim = null
  stage.clip = null
  stage.lit = -1
  stage.portal.open = 0
  stage.powers.forEach((p) => (p.show = p.t = 0))
  stage.glow.fill(0)
  stage.appear = ramp((vh - scene.top) / (vh - stickTop), [0.1, 1])

  const { summon } = SCROLL
  const s = clamp((summon.from * vh - top) / ((summon.from - summon.to) * vh))
  stage.scale = s > 0 ? 1 : 0

  // The portal opens just under the last Skills card.
  const floor = top + size * 0.55 + 4
  stage.portal.x = x
  stage.portal.y = floor
  stage.portal.open = s > 0 ? ramp(s, SCROLL.portalOpen) * (1 - ramp(s, SCROLL.portalClose)) : 0
  const exit = floor + size * 2.3
  if (s < 1) {
    stage.y = mix(floor - size * 2.4, exit, overshoot(ramp(s, SCROLL.emerge)))
    const flip = ramp(s, SCROLL.flip)
    stage.angle = Math.PI * (1 - flip)
    stage.spin = flip * Math.PI * 2
    stage.pose = s < SCROLL.flip[0] ? "point" : s < 0.97 ? "fist" : "open"
    if (s < SCROLL.portalClose[0]) stage.clip = floor
  } else {
    const join = ramp((summon.to * vh - top) / (SCROLL.join * vh), [0, 1])
    stage.y = mix(exit, middle, join)
  }

  // The pinned scene: one assistant after another, then the finale.
  const p = (stickTop - runway.top) / (runway.height - scene.height)
  const total = SCROLL.turns.reduce((sum, n) => sum + n, SCROLL.finale)
  let u = p * total
  if (p > 0) {
    const i = SCROLL.turns.findIndex((n) => (u < n ? true : ((u -= n), false)))
    if (i >= 0) {
      const t = u / SCROLL.turns[i]
      stage.lit = i
      const power = stage.powers[i]
      power.show = ramp(t, [0, 0.2]) * (1 - ramp(t, [0.88, 1]))
      power.t = ramp(t, [0.08, 0.75])
      if (i === 1) {
        stage.pose = t < SCROLL.snapAt ? "snapReady" : "snap"
        power.t = ramp(t, [SCROLL.snapAt, 0.8])
      } else if (i !== 2) {
        stage.pose = "point"
        stage.aim = a.stations[i] ?? null
        stage.jab = i === 0 ? 1 : 0
      }
    } else {
      const f = clamp(u / SCROLL.finale)
      stage.gather = ramp(f, [0.5, 0.9])
      stage.glow = stage.glow.map((_, k) => ramp(f, [k * 0.07, k * 0.07 + 0.12]) * (1 - stage.gather))
      stage.flare = Math.sin(Math.PI * clamp((f - 0.35) / 0.55))
      if (f > 0.65) stage.pose = "fist"
    }
  }

  // The flight down to Contact.
  stage.arrive = 0
  if (a.landing) {
    const spot = a.landing.getBoundingClientRect()
    const at = spot.top + spot.height / 2
    const { travel } = SCROLL
    const k = clamp((travel.from * vh - at) / ((travel.from - travel.to) * vh))
    if (k > 0) {
      stage.arrive = k
      const eased = ramp(k, [0, 1])
      const landed = Math.max(32, Math.min(76, spot.height / 5, spot.width / 8))
      size = mix(size, landed, eased)
      stage.x = mix(x, spot.left + spot.width / 2, eased)
      stage.y = mix(middle, at, eased)
      stage.scale = 1
      stage.spin = eased * Math.PI * 2
      stage.angle = 0
      stage.pose = k < 0.85 ? "fist" : "open"
      stage.aim = null
      stage.lit = -1
      stage.powers.forEach((power) => (power.show = 0))
      stage.glow.fill(0)
      stage.flare = 0
    }
  }

  stage.size = size
  return stage
}
