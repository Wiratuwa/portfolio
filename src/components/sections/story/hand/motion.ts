// Springs between poses. Pure numbers: no three.js and no React.
import { IDLE, POSE, SNAP, SPRING } from "../timing"
import { POSES, type PoseName } from "./poses"

type Feel = { stiffness: number; damping: number }

class Spring {
  value: number
  target: number
  speed = 0
  private wait = 0
  private next: number
  private feel: Feel

  constructor(value: number, feel: Feel) {
    this.value = this.target = this.next = value
    this.feel = feel
  }

  aim(target: number, delay: number) {
    this.next = target
    this.wait = delay
    if (delay <= 0) this.release()
  }

  private release() {
    // Wind up the other way first (anticipation).
    this.speed -= (this.next - this.target) * POSE.anticipation
    this.target = this.next
  }

  step(dt: number) {
    if (this.wait > 0) {
      this.wait -= dt
      if (this.wait <= 0) this.release()
    }
    const { stiffness, damping } = this.feel
    this.speed += ((this.target - this.value) * stiffness - this.speed * 2 * damping * Math.sqrt(stiffness)) * dt
    this.value += this.speed * dt
    return this.value
  }

  snapTo(target: number) {
    this.value = this.target = this.next = target
    this.speed = this.wait = 0
  }
}

const JOINTS = [SPRING.knuckle, SPRING.middle, SPRING.tip]

export type Frame = {
  /** Per finger: three curls and the spread. */
  fingers: number[][]
  /** Splay, lift, twist, two bends. */
  thumb: number[]
  turn: number[]
  /** 0 at rest; positive is squashed. */
  squash: number
}

const values = (name: PoseName) => {
  const { fingers, thumb, turn } = POSES[name]
  return {
    fingers: fingers.map((f) => [...f.curl, f.spread]),
    thumb: [thumb.splay, thumb.lift, thumb.twist, ...thumb.bend],
    turn: [...turn],
  }
}

export class HandMotion {
  private fingers: Spring[][]
  private thumb: Spring[]
  private turn: Spring[]
  private squash = new Spring(0, SPRING.hand)
  private pose: PoseName
  private time = 0
  private since = 0

  constructor(initial: PoseName) {
    this.pose = initial
    const start = values(initial)
    this.fingers = start.fingers.map((f) => f.map((v, i) => new Spring(v, JOINTS[i] ?? SPRING.knuckle)))
    this.thumb = start.thumb.map((v, i) => new Spring(v, JOINTS[Math.max(0, i - 2)]))
    this.turn = start.turn.map((v) => new Spring(v, SPRING.hand))
  }

  /** `snap` plays the press first, then lets go. */
  set(name: PoseName) {
    if (name === this.pose) return
    this.pose = name
    this.since = 0
    this.aim(name === "snap" ? "snapReady" : name, POSE.stagger)
    this.squash.speed += POSE.squash
  }

  private aim(name: PoseName, stagger: number) {
    const next = values(name)
    // The ripple runs from the little finger to the thumb.
    this.fingers.forEach((f, i) => f.forEach((spring, j) => spring.aim(next.fingers[i][j], (3 - i) * stagger)))
    this.thumb.forEach((spring, i) => spring.aim(next.thumb[i], 4 * stagger))
    this.turn.forEach((spring, i) => spring.aim(next.turn[i], 0))
  }

  /** Skips straight to a pose, for reduced motion. */
  jump(name: PoseName) {
    this.pose = name
    const next = values(name)
    this.fingers.forEach((f, i) => f.forEach((spring, j) => spring.snapTo(next.fingers[i][j])))
    this.thumb.forEach((spring, i) => spring.snapTo(next.thumb[i]))
    this.turn.forEach((spring, i) => spring.snapTo(next.turn[i]))
    this.squash.snapTo(0)
  }

  step(delta: number): Frame {
    // Long gaps (a hidden tab) must not blow up the springs.
    const total = Math.min(delta, 0.1)
    const steps = Math.ceil(total / (1 / 120)) || 1
    const dt = total / steps
    const before = this.since
    this.time += total
    this.since += total
    if (this.pose === "snap" && before < SNAP.hold && this.since >= SNAP.hold) {
      this.aim("snap", 0)
      this.squash.speed += POSE.squash * 2
    }

    let squash = 0
    for (let n = 0; n < steps; n++) {
      this.fingers.forEach((f) => f.forEach((spring) => spring.step(dt)))
      this.thumb.forEach((spring) => spring.step(dt))
      this.turn.forEach((spring) => spring.step(dt))
      squash = this.squash.step(dt)
    }

    const tapping = this.pose === "tap"
    const fingers = this.fingers.map((f, i) => {
      // Each finger on its own beat, never in unison.
      const breathe = Math.sin(this.time * (1.3 + i * 0.17) + i * 1.6) * IDLE.breathe
      let lift = 0
      if (tapping) {
        const beat = (this.time * IDLE.tapRate - i * 0.16) % 1
        // Slow lift, fast strike.
        const raise = beat < 0.7 ? Math.sin((beat / 0.7) * (Math.PI / 2)) : 1 - (beat - 0.7) / 0.12
        lift = Math.max(0, raise) * IDLE.tapLift * (i === 0 ? 1 : 0.35)
      }
      return [f[0].value + breathe - lift, f[1].value + breathe - lift * 0.4, f[2].value + breathe, f[3].value]
    })
    return { fingers, thumb: this.thumb.map((s) => s.value), turn: this.turn.map((s) => s.value), squash }
  }
}
