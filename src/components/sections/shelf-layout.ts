import { projects, skills } from "./content"

type Colour = "sand" | "steel" | "ember" | "ink"

const mix = (a: Colour, percent: number, b: Colour) =>
  `color-mix(in srgb, var(--color-${a}) ${percent}%, var(--color-${b}))`

export interface Tone {
  bg: string
  fg: string
}

const SAND = "var(--color-sand)"
const INK = "var(--color-ink)"

// Tints and shades of the four Iceland Volcanic palette colours for the filler books.
const FILLER_TONES: Tone[] = [
  { bg: "var(--color-steel)", fg: INK },
  { bg: mix("steel", 60, "ink"), fg: SAND },
  { bg: mix("ember", 55, "ink"), fg: SAND },
  { bg: mix("sand", 62, "steel"), fg: INK },
  { bg: mix("steel", 65, "sand"), fg: INK },
  { bg: mix("ember", 72, "steel"), fg: INK },
  { bg: mix("ink", 60, "steel"), fg: SAND },
  { bg: mix("sand", 74, "ember"), fg: INK },
]

const PROJECT_TONES: Tone[] = [
  { bg: "var(--color-ember)", fg: INK },
  { bg: "var(--color-steel)", fg: INK },
  { bg: "var(--color-ember)", fg: INK },
  { bg: SAND, fg: INK },
]

// Filler spines borrow real skill names, so no titles are made up.
const FILLER_TITLES = skills.flatMap((g) => g.items.split(", ")).filter((item) => item.length <= 14)

export interface Book {
  key: string
  /** Index into `projects`; absent on decorative filler. */
  project?: number
  width: number
  height: number
  /** Degrees of tilt, only on books at the ends of a row. */
  lean: number
  marginLeft: number
  marginRight: number
  tone: Tone
  title?: string
  sticker: boolean
  bands: number
}

/** Small seeded generator, so the shelf looks the same on every visit. */
function seeded(seed: number) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

// Per row: leaning books at each end, and how the filler splits around the two projects.
const ROWS = [
  { left: [5], right: [-4], split: [0.2, 0.52, 0.28] },
  { left: [4, 4], right: [-6], split: [0.44, 0.34, 0.22] },
]
const PADDING = 12

export function layoutShelf(width: number) {
  const narrow = width < 560
  // On wide screens, size the rows so both shelves fit the window.
  const rowHeight = narrow ? 176 : width >= 1024 ? Math.round(Math.min(280, Math.max(220, window.innerHeight * 0.3))) : 240
  const maxWidth = narrow ? 38 : 64
  const random = seeded(7)
  let count = 0

  const filler = (w: number, height: number, lean = 0): Book => {
    const n = count++
    return {
      key: `filler-${n}`,
      width: w,
      height: Math.round(rowHeight * height),
      lean,
      marginLeft: 0,
      marginRight: 0,
      tone: FILLER_TONES[(n * 3 + Math.floor(random() * 2)) % FILLER_TONES.length],
      title: w >= 24 && n % 3 !== 2 ? FILLER_TITLES[(n * 5) % FILLER_TITLES.length] : undefined,
      sticker: n % 5 === 1,
      bands: n % 3,
    }
  }

  const project = (index: number): Book => ({
    key: `project-${projects[index].id}`,
    project: index,
    width: narrow ? 44 : 60,
    height: rowHeight,
    lean: 0,
    marginLeft: 1,
    marginRight: 1,
    tone: PROJECT_TONES[index],
    title: projects[index].title,
    sticker: false,
    bands: 1,
  })

  const rows = ROWS.map((row, r) => {
    const lean = (angle: number) => {
      const book = filler(narrow ? 22 : 28, 0.79 + random() * 0.03, angle)
      return { ...book, title: undefined }
    }
    // A tilted book needs room at its base for its top to rest on the next one.
    const left = (narrow ? row.left.slice(0, 1) : row.left).map(lean)
    const right = row.right.map(lean)
    const reach = (book: Book) => Math.ceil(book.height * Math.sin((Math.abs(book.lean) * Math.PI) / 180))
    left[left.length - 1].marginRight = reach(left[left.length - 1])
    right[0].marginLeft = reach(right[0])

    const pair = [project(r * 2), project(r * 2 + 1)]
    const used = [...left, ...right, ...pair].reduce((sum, b) => sum + b.width + b.marginLeft + b.marginRight, 0)
    const free = Math.max(0, width - PADDING * 2 - used)

    const segments = row.split.map((share) => {
      const books: Book[] = []
      let remaining = Math.floor(free * share)
      while (remaining >= 22) {
        let w = Math.min(maxWidth, 22 + Math.floor(random() * (maxWidth - 21)))
        if (remaining - w < 22) w = remaining <= maxWidth ? remaining : remaining - 22
        const gap = Math.floor(random() * 3)
        const book = filler(w - gap, 0.78 + random() * 0.16)
        book.marginLeft = gap
        books.push(book)
        remaining -= w
      }
      return books
    })

    const upright = [...segments[0], pair[0], ...segments[1], pair[1], ...segments[2]]
    // The books holding up the leaning ones must be the taller of the two.
    for (const book of [upright[0], upright[upright.length - 1]]) {
      if (book.project === undefined) book.height = Math.max(book.height, Math.round(rowHeight * 0.9))
    }
    return [...left, ...upright, ...right]
  })

  return { rows, rowHeight }
}
