// Every timing and feel value for the hand story lives here.

export const SPRING = {
  /** Stiffness and damping ratio. Below 1 the joint overshoots, then settles. */
  hand: { stiffness: 120, damping: 0.55 },
  knuckle: { stiffness: 190, damping: 0.5 },
  /** Outer joints are softer, so they trail behind the knuckle (follow-through). */
  middle: { stiffness: 150, damping: 0.46 },
  tip: { stiffness: 115, damping: 0.42 },
}

export const POSE = {
  /** Seconds between one finger starting to move and the next. */
  stagger: 0.045,
  /** Size of the wind-up in the opposite direction, per radian of travel. */
  anticipation: 2.4,
  /** Kick given to the squash spring on each new pose. */
  squash: 1.5,
}

export const IDLE = {
  /** Radians of slow finger movement while resting. */
  breathe: 0.035,
  /** Taps per second, and how far the index finger lifts. */
  tapRate: 2.2,
  tapLift: 0.75,
}

export const SNAP = {
  /** Seconds the fingers press together before they let go. */
  hold: 0.42,
}

/** Scroll choreography. Spans are fractions of the screen height or of a phase. */
export const SCROLL = {
  /** The summon runs while the top of the section travels from `from` to `to` of the screen height. */
  summon: { from: 0.9, to: 0.25 },
  /** Then the hand glides to the middle over this much more scrolling. */
  join: 0.45,
  portalOpen: [0, 0.16],
  /** The hand drops out of the portal, finger first. */
  emerge: [0.12, 0.55],
  portalClose: [0.6, 0.74],
  /** It turns upright. */
  flip: [0.64, 0.9],
  /** Share of the pinned scroll for each assistant, then for the finale. */
  turns: [1.3, 1.3, 1.3, 1, 1, 1, 1, 1],
  finale: 1.6,
  /** Gemini presses its fingers together before this point of its turn, then snaps. */
  snapAt: 0.35,
  /** The flight to Contact, by where the landing spot is on screen. */
  travel: { from: 1.25, to: 0.7 },
}

/** Seconds, once the hand has landed in Contact. */
export const CONTACT = {
  /** Holding the point at the email. */
  point: 2.8,
  /** On each button while it cannot decide. */
  each: 0.9,
  shrug: 1.5,
  rounds: 2,
  /** Thumbs up or pinch after a click. */
  react: 1.7,
  /** Pop-in after jumping here from the nav. */
  entrance: 0.7,
}
