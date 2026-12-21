// What the hand does once it has landed in Contact: point at the email, dither over the
// buttons, give up and tap. Hovering or focusing a button settles it at once.
import type { PoseName } from "./hand/poses"
import { CONTACT } from "./timing"

export type Mood = {
  pose: PoseName
  aim: Element | null
  /** Little taps towards the target. */
  tap: boolean
  /** Whether to show question marks. */
  puzzled: boolean
}

type Step = { for: number; pose: PoseName; button: number | null; tap?: boolean; puzzled?: boolean }

/** A new order every round, with one change of mind, ending in a shrug. */
function round(count: number): Step[] {
  const order = Array.from({ length: count }, (_, i) => i)
  for (let i = order.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[order[i], order[j]] = [order[j], order[i]]
  }
  const [a, b, c, d] = order
  const visit = (button: number, extra?: Partial<Step>): Step => ({ for: CONTACT.each, pose: "point", button, ...extra })
  return [
    visit(a),
    visit(b, { puzzled: true }),
    visit(c),
    visit(b),
    visit(d, { tap: true }),
    { for: CONTACT.shrug, pose: "shrug", button: null, puzzled: true },
  ]
}

export class ContactBrain {
  private time = 0
  private plan: Step[] = []
  private rounds = 0
  private reaction: { pose: PoseName; left: number } | null = null

  reset() {
    this.time = 0
    this.plan = []
    this.rounds = 0
    this.reaction = null
  }

  react(pose: PoseName) {
    this.reaction = { pose, left: CONTACT.react }
  }

  step(dt: number, buttons: Element[], held: Element | null, email: Element | null): Mood {
    this.time += dt
    if (this.reaction) {
      this.reaction.left -= dt
      const { pose, left } = this.reaction
      if (left <= 0) this.reaction = null
      return { pose, aim: null, tap: false, puzzled: false }
    }
    if (held) {
      // Decided: no more wandering afterwards either.
      this.rounds = CONTACT.rounds
      this.plan = []
      this.time = CONTACT.point
      return { pose: "point", aim: held, tap: false, puzzled: false }
    }
    if (this.time < CONTACT.point) return { pose: "point", aim: email, tap: false, puzzled: false }

    let at = this.time - CONTACT.point
    for (const step of this.plan) {
      if (at < step.for) {
        const aim = step.button === null ? null : (buttons[step.button] ?? null)
        return { pose: step.pose, aim, tap: Boolean(step.tap), puzzled: Boolean(step.puzzled) }
      }
      at -= step.for
    }
    if (this.rounds < CONTACT.rounds && buttons.length >= 4) {
      this.rounds += 1
      this.plan = round(buttons.length)
      this.time = CONTACT.point
      return this.step(0, buttons, held, email)
    }
    return { pose: "tap", aim: null, tap: false, puzzled: false }
  }
}
