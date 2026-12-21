import { Fragment, useEffect, useRef, useState, type CSSProperties } from "react"
import { animate, createScope, onScroll, stagger } from "animejs"

import { profile, skills, tiles } from "./content"
import { playOnEnter, useMotion, useSectionMotion } from "./motion"
import PixelPlus from "./pixel-plus"
import SectionTitle from "./section-title"

const items = (group: string) => skills.find((s) => s.group === group)!.items

// One entry per painting: the placard text (a list becomes tags), and the point
// of interest that stays visible while the panel is closed.
const PANELS = [
  { tags: [profile.role, ...profile.stackLine.split(" · ")], x: 0.46, y: 0.38 },
  { tags: items("Languages").split(", "), x: 0.65, y: 0.32 },
  { tags: items("Data & ML").split(", "), x: 0.4, y: 0.4 },
  { tags: items("IoT").split(", "), x: 0.48, y: 0.55 },
  { tags: items("Backend").split(", "), x: 0.4, y: 0.32 },
  { note: "Open to internships, research collaborations, and backend or ML/IoT engineering projects.", x: 0.34, y: 0.34 },
]

// The statement, word by word. *Stars* mark the ember phrases. Punctuation
// stays inside its word, so a comma can never start a line.
let accent = false
const WORDS = "Student developer building *backend APIs*, *machine learning pipelines*, and connected *IoT systems*."
  .split(" ")
  .map((word) =>
    word.split("*").map((text, i) => {
      if (i > 0) accent = !accent
      return { text, accent }
    }),
  )

const pad = (n: number) => String(n).padStart(2, "0")

/** Below this width the panels stack and open downwards. */
const WIDE = 720
const CLOSED_HEIGHT = 68

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value))

/**
 * Every panel is as large as the open one and later panels sit on top of
 * earlier ones, so opening a panel only ever slides things: no resizing.
 */
function layout(width: number, active: number) {
  const wide = width >= WIDE
  const height = wide ? clamp(Math.round(window.innerHeight * 0.62), 380, 540) : clamp(width, 280, 380)
  const open = wide ? Math.min(height, Math.round(width * 0.55)) : height
  const closed = wide ? (width - open) / (PANELS.length - 1) : CLOSED_HEIGHT
  const panel = wide ? { width: open, height } : { width, height }
  const art = Math.max(panel.width, panel.height)

  return {
    wide,
    closed,
    panel,
    art,
    size: wide ? height : closed * (PANELS.length - 1) + open,
    place(i: number) {
      const along = i <= active ? i * closed : (i - 1) * closed + open
      const focus = PANELS[i]
      const centred = (box: number) => (box - art) / 2
      const aimed = (point: number) => clamp(closed / 2 - point * art, closed - art, 0)
      const x = wide && i !== active ? aimed(focus.x) : centred(panel.width)
      const y = !wide && i !== active ? aimed(focus.y) : centred(panel.height)
      return {
        panel: { transform: wide ? `translateX(${along}px)` : `translateY(${along}px)` },
        art: { transform: `translate(${x}px, ${y}px)` },
      }
    },
  }
}

const SLIDE = "transition-transform duration-700 ease-[cubic-bezier(0.16,1,0.3,1)]"

function Gallery() {
  const ref = useRef<HTMLUListElement>(null)
  const [width, setWidth] = useState(0)
  const [active, setActive] = useState(0)
  const motion = useMotion()
  const ready = width > 0

  useEffect(() => {
    const list = ref.current!
    const observer = new ResizeObserver(([entry]) => setWidth(Math.floor(entry.contentRect.width)))
    observer.observe(list)
    return () => observer.disconnect()
  }, [])

  // The paintings rise one after another.
  useEffect(() => {
    const list = ref.current!
    if (!motion || !ready) return
    const scope = createScope({ root: list }).add(() => {
      animate("[data-rise]", {
        opacity: [0, 1],
        y: [64, 0],
        duration: 800,
        delay: stagger(90),
        ease: "outExpo",
        autoplay: playOnEnter(list),
      })
    })
    return () => {
      scope.revert()
    }
  }, [motion, ready])

  const view = layout(width, active)

  return (
    <ul
      ref={ref}
      aria-label="Paintings"
      className="relative mt-8 overflow-hidden"
      style={{ height: ready ? view.size : 420 }}
    >
      {ready &&
        PANELS.map(({ tags, note }, i) => {
          const { src, label } = tiles[i]
          const open = i === active
          const place = view.place(i)
          const closedSize: CSSProperties = view.wide ? { width: view.closed } : { height: view.closed }
          return (
            <li
              key={src}
              className={`absolute top-0 left-0 ${SLIDE}`}
              style={{ ...view.panel, ...place.panel, zIndex: i }}
            >
              <div data-rise className="size-full">
                <button
                  type="button"
                  aria-expanded={open}
                  aria-label={`${label}: ${note ?? tags.join(", ")}`}
                  onPointerMove={(e) => {
                    if (e.pointerType === "mouse") setActive(i)
                  }}
                  onFocus={() => setActive(i)}
                  onClick={() => setActive(i)}
                  className="relative block size-full cursor-pointer overflow-hidden bg-ink text-left -outline-offset-4"
                >
                  <img
                    src={src}
                    alt=""
                    className={`absolute top-0 left-0 max-w-none ${SLIDE}`}
                    style={{ width: view.art, height: view.art, ...place.art }}
                  />
                  <span
                    className={`absolute inset-0 bg-ink transition-opacity duration-500 ${open ? "opacity-0" : "opacity-45"}`}
                  />
                  {/* Seam between neighbouring panels. */}
                  <span className={`absolute bg-ember/70 ${view.wide ? "inset-y-0 left-0 w-0.5" : "inset-x-0 top-0 h-0.5"}`} />

                  {/* Name of a closed panel. */}
                  <span
                    className={`absolute flex transition-opacity duration-400 ${view.wide ? "bottom-0 left-0 justify-center bg-linear-to-t from-ink to-transparent pt-16 pb-5" : "top-0 left-0 w-full items-center bg-linear-to-r from-ink via-ink/60 to-transparent px-5"} ${open ? "opacity-0" : "opacity-100"}`}
                    style={closedSize}
                  >
                    <span className={`text-lg font-semibold tracking-tight whitespace-nowrap ${view.wide ? "rotate-180 [writing-mode:vertical-rl]" : ""}`}>
                      {label}
                    </span>
                  </span>

                  {/* Placard of the open panel: a pixel-cut museum label. The
                      shadow sits on the wrapper, because clipping would cut it. */}
                  <span
                    className={`absolute right-5 bottom-5 left-3 block drop-shadow-[6px_6px_0_var(--color-ember)] transition-[translate,opacity] duration-500 sm:right-auto sm:left-4 sm:w-[min(30rem,calc(100%-2.5rem))] ${open ? "delay-200" : "translate-y-4 opacity-0"}`}
                  >
                    <span className="pixel-corners block bg-sand text-ink">
                      <span className="flex items-center justify-between gap-3 bg-ink px-4 py-2 text-xs font-semibold tracking-[0.2em] text-sand uppercase">
                        <span className="flex items-center gap-2">
                          <PixelPlus className="size-2.5 text-ember" />
                          Plate
                        </span>
                        <span className="tabular-nums">
                          {pad(i + 1)} / {pad(PANELS.length)}
                        </span>
                      </span>
                      <span className="block px-4 pt-3 pb-4">
                        <span className="block text-2xl leading-none font-bold tracking-tight sm:text-4xl">{label}</span>
                        {tags ? (
                          <span className="mt-3 flex flex-wrap gap-1.5">
                            {tags.map((tag) => (
                              <span key={tag} className="border-2 border-ink px-2 py-0.5 text-xs font-semibold sm:text-sm">
                                {tag}
                              </span>
                            ))}
                          </span>
                        ) : (
                          <span className="mt-3 block text-sm leading-snug font-medium sm:text-base">{note}</span>
                        )}
                      </span>
                    </span>
                  </span>
                </button>
              </div>
            </li>
          )
        })}
    </ul>
  )
}

export default function AboutSection() {
  const rootRef = useRef<HTMLElement>(null)
  const statementRef = useRef<HTMLParagraphElement>(null)
  const motion = useMotion()

  useSectionMotion(rootRef)

  // The statement lights up word by word, in step with the scroll.
  useEffect(() => {
    const statement = statementRef.current
    if (!statement || !motion) return
    const scope = createScope({ root: statement }).add(() => {
      animate("[data-word-item]", {
        opacity: [0.16, 1],
        duration: 300,
        delay: stagger(120),
        ease: "linear",
        autoplay: onScroll({ target: statement, enter: "bottom-=60 top", leave: "center bottom", sync: true }),
      })
    })
    return () => {
      scope.revert()
    }
  }, [motion])

  return (
    <section id="about" ref={rootRef} aria-labelledby="about-title" className="bg-ink py-14 text-sand lg:py-20">
      <div className="px-5 sm:px-8 lg:px-12">
        <SectionTitle id="about-title">Six tiles, one person.</SectionTitle>

        <p
          ref={statementRef}
          className="mt-8 max-w-[20em] text-[clamp(1.75rem,3.8vw,3.5rem)] leading-[1.18] font-medium tracking-[-0.025em] text-pretty [&_em]:font-semibold [&_em]:text-ember [&_em]:not-italic"
        >
          {WORDS.map((parts, i) => (
            <Fragment key={i}>
              {i > 0 && " "}
              <span data-word-item>
                {parts.map((part, j) => (part.accent ? <em key={j}>{part.text}</em> : part.text))}
              </span>
            </Fragment>
          ))}
        </p>

        <div data-reveal className="mt-8 flex flex-wrap items-center justify-between gap-x-6 gap-y-3 border-t border-sand/15 pt-4">
          <ul className="flex flex-wrap items-center gap-x-4 gap-y-2 text-sm font-semibold tracking-[0.18em] uppercase">
            {[...profile.stackLine.split(" · "), String(profile.year)].map((item, i) => (
              <li key={item} className="flex items-center gap-4 tabular-nums">
                {i > 0 && <PixelPlus className="size-2 text-ember" />}
                {item}
              </li>
            ))}
          </ul>
          <p className="text-sm text-sand/70">Hover or tap a painting</p>
        </div>
      </div>

      <Gallery />
    </section>
  )
}
