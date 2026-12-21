// A pose is a set of joint angles in radians. Add one here and it blends with the rest.

export type Finger = {
  /** Bend at the knuckle, middle and end joints. Positive closes the hand. */
  curl: [number, number, number]
  /** Sideways fan. Positive leans towards the thumb. */
  spread: number
}

export type Thumb = {
  /** Out to the side, forwards from the palm, and roll about its own length. */
  splay: number
  lift: number
  twist: number
  /** Bend at its two outer joints. */
  bend: [number, number]
}

export type Pose = {
  /** Index, middle, ring, pinky. */
  fingers: [Finger, Finger, Finger, Finger]
  thumb: Thumb
  /** Turn of the whole hand: x tips it, y shows its side, z rolls it. */
  turn: [number, number, number]
}

const finger = (a: number, b: number, c: number, spread = 0): Finger => ({ curl: [a, b, c], spread })

const CURLED = finger(1.45, 1.6, 1.05)
const OVER_FIST: Thumb = { splay: 0.15, lift: 0.85, twist: 1.25, bend: [0.55, 0.75] }
const OPEN_THUMB: Thumb = { splay: 0.85, lift: 0.1, twist: 0.6, bend: [0.08, 0.1] }

const open: Pose = {
  fingers: [finger(0.02, 0.06, 0.04, 0.17), finger(0, 0.04, 0.03, 0.04), finger(0.02, 0.06, 0.04, -0.09), finger(0.05, 0.08, 0.06, -0.24)],
  thumb: OPEN_THUMB,
  turn: [0, 0, 0],
}

export const POSES = {
  open,
  fist: { fingers: [CURLED, CURLED, CURLED, CURLED], thumb: OVER_FIST, turn: [0.1, -0.25, 0] },
  point: {
    fingers: [finger(-0.04, 0.02, 0, 0.03), CURLED, CURLED, finger(1.5, 1.55, 1, -0.05)],
    thumb: OVER_FIST,
    turn: [0.15, -0.35, 0],
  },
  pinch: {
    fingers: [finger(0.85, 0.85, 0.5, 0.1), finger(0.35, 0.45, 0.3, 0), finger(0.5, 0.6, 0.35, -0.1), finger(0.65, 0.7, 0.4, -0.24)],
    thumb: { splay: 0.5, lift: 0.75, twist: 1, bend: [0.25, 0.35] },
    turn: [0.1, -0.95, 0],
  },
  shrug: {
    fingers: [finger(0.2, 0.3, 0.2, 0.22), finger(0.25, 0.35, 0.25, 0.05), finger(0.35, 0.45, 0.3, -0.12), finger(0.45, 0.55, 0.35, -0.32)],
    thumb: { splay: 1.15, lift: 0.1, twist: 0.4, bend: [-0.1, -0.1] },
    turn: [-0.75, 0, -1.15],
  },
  thumbsUp: {
    fingers: [CURLED, CURLED, CURLED, CURLED],
    thumb: { splay: 1.42, lift: 0, twist: 0.2, bend: [-0.12, -0.15] },
    turn: [0.1, -0.35, -1.45],
  },
  /** Fingers resting; the tapping itself is added on top (see motion.ts). */
  tap: {
    fingers: [finger(0.5, 0.55, 0.35, 0.1), finger(0.75, 0.8, 0.5, 0.02), finger(0.95, 1, 0.65, -0.06), finger(1.1, 1.15, 0.75, -0.16)],
    thumb: { splay: 0.6, lift: 0.35, twist: 0.8, bend: [0.2, 0.25] },
    turn: [0.75, -0.25, 0],
  },
  snapReady: {
    fingers: [finger(0.2, 0.3, 0.2, 0.12), finger(0.75, 0.65, 0.35, 0.02), CURLED, finger(1.5, 1.5, 1, -0.08)],
    thumb: { splay: 0.35, lift: 0.8, twist: 1.05, bend: [0.2, 0.2] },
    turn: [0, -0.45, 0.12],
  },
  snap: {
    fingers: [finger(0.85, 0.75, 0.5, 0.15), finger(1.6, 1.4, 0.8, 0.02), CURLED, finger(1.5, 1.5, 1, -0.08)],
    thumb: { splay: 0.5, lift: 0.4, twist: 0.9, bend: [-0.15, -0.2] },
    turn: [0, -0.35, -0.25],
  },
} satisfies Record<string, Pose>

export type PoseName = keyof typeof POSES
