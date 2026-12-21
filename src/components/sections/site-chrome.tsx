import { useEffect, useRef, useState } from "react"

import { profile, sections } from "./content"

const FINE_POINTER = "(hover: hover) and (pointer: fine)"
const INTERACTIVE = "a, button, [role='button']"
// Progress bars start empty; the scroll handler then writes `transform`.
const EMPTY = { transform: "scaleX(0)" }

// Static film grain: one small noise tile, repeated.
const GRAIN = `url("data:image/svg+xml,${encodeURIComponent(
  "<svg xmlns='http://www.w3.org/2000/svg' width='160' height='160'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='.85' numOctaves='3' stitchTiles='stitch'/><feColorMatrix type='saturate' values='0'/></filter><rect width='100%' height='100%' filter='url(#n)'/></svg>",
)}")`

function Nav() {
  const barRef = useRef<HTMLDivElement>(null)
  const sectionBarRef = useRef<HTMLSpanElement>(null)
  const [current, setCurrent] = useState(-1)
  const [leftHero, setLeftHero] = useState(false)

  useEffect(() => {
    let frame = 0
    const update = () => {
      frame = 0
      const max = document.documentElement.scrollHeight - innerHeight
      barRef.current!.style.transform = `scaleX(${max > 0 ? scrollY / max : 0})`

      // The current section is the last one whose top passed the reading line.
      const line = innerHeight * 0.4
      let index = -1
      let progress = 0
      sections.forEach(({ id }, i) => {
        const box = document.getElementById(id)?.getBoundingClientRect()
        if (box && box.top <= line) {
          index = i
          progress = Math.min(1, (line - box.top) / box.height)
        }
      })
      // A short last section may never reach the line.
      if (max > 0 && scrollY >= max - 2) {
        index = sections.length - 1
        progress = 1
      }
      sectionBarRef.current!.style.transform = `scaleX(${progress})`
      setCurrent(index)
      // The bar arrives while the hero name is still on its way up to it.
      setLeftHero(scrollY > (document.getElementById("top")?.offsetHeight ?? innerHeight) * 0.3)
    }
    const schedule = () => {
      frame ||= requestAnimationFrame(update)
    }
    schedule()
    addEventListener("scroll", schedule, { passive: true })
    addEventListener("resize", schedule)
    return () => {
      removeEventListener("scroll", schedule)
      removeEventListener("resize", schedule)
      cancelAnimationFrame(frame)
    }
  }, [])

  // Hidden over the hero, which has its own corners filled.
  const shown = leftHero || current >= 0

  return (
    <>
      <div aria-hidden="true" className="fixed inset-x-0 top-0 z-45 h-0.5">
        <div ref={barRef} className="h-full origin-left bg-ember" style={EMPTY} />
      </div>
      <nav
        aria-label="Primary"
        inert={!shown}
        className={`fixed inset-x-0 top-0.5 z-40 flex flex-wrap items-center justify-between gap-x-4 border-b border-sand/12 bg-ink/88 px-5 py-2 text-sand backdrop-blur-md transition-[translate,opacity] duration-500 sm:px-8 lg:px-12 ${shown ? "" : "-translate-y-full opacity-0"}`}
      >
        <a href="#top" className="text-sm font-bold tracking-[-0.03em] whitespace-nowrap">
          <span data-dock className="inline-block">{profile.firstName}</span>{" "}
          <span data-dock className="inline-block">{profile.lastName}</span>
        </a>
        <ul className="flex gap-1 max-md:w-full max-md:justify-between sm:gap-3">
          {sections.map(({ id, label }, i) => (
            <li key={id}>
              <a
                href={`#${id}`}
                aria-current={i === current ? "location" : undefined}
                className="group flex min-h-9 items-center gap-1.5 px-1.5 text-sm font-medium text-sand/75 transition-colors duration-200 hover:text-sand aria-[current]:font-semibold aria-[current]:text-sand"
              >
                <span className="decoration-ember decoration-2 underline-offset-8 group-aria-[current]:underline">
                  {label}
                </span>
              </a>
            </li>
          ))}
        </ul>
        <p className="max-md:hidden">
          <span aria-hidden="true" className="block h-1 w-10 overflow-hidden rounded-full bg-steel">
            <span ref={sectionBarRef} className="block h-full origin-left bg-ember" style={EMPTY} />
          </span>
        </p>
      </nav>
    </>
  )
}

/**
 * The orange dot is the pointer on mouse devices. It sits exactly on the mouse
 * (no trailing), works with Motion off, and opens into a ring over anything
 * clickable so it does not cover the label.
 */
function CursorDot() {
  const dotRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const dot = dotRef.current
    // High-contrast users keep the pointer they have set up.
    if (!dot || !matchMedia(FINE_POINTER).matches || matchMedia("(forced-colors: active)").matches) return
    const root = document.documentElement
    const abort = new AbortController()
    const options = { signal: abort.signal, capture: true, passive: true }

    const show = (on: boolean) => {
      dot.style.visibility = on ? "visible" : "hidden"
      root.toggleAttribute("data-cursor", on)
    }
    const follow = (e: PointerEvent) => {
      // A finger or pen takes over: nothing to draw.
      if (e.pointerType !== "mouse") return show(false)
      dot.style.transform = `translate3d(${e.clientX}px, ${e.clientY}px, 0)`
      show(true)
    }
    const release = () => dot.removeAttribute("data-down")

    addEventListener("pointermove", follow, options)
    addEventListener("pointerdown", (e) => {
      follow(e)
      dot.toggleAttribute("data-down", true)
    }, options)
    addEventListener("pointerup", release, options)
    addEventListener("pointercancel", release, options)
    addEventListener("pointerover", (e) => {
      dot.toggleAttribute("data-over", Boolean((e.target as Element).closest(INTERACTIVE)))
    }, options)
    // Objects inside a 3D canvas are not elements, so the scene reports them.
    addEventListener("cursor:over", (e) => {
      dot.toggleAttribute("data-over", (e as CustomEvent<boolean>).detail)
    }, { signal: abort.signal })
    root.addEventListener("pointerleave", () => show(false), { signal: abort.signal })

    return () => {
      abort.abort()
      show(false)
    }
  }, [])

  return (
    <div ref={dotRef} aria-hidden="true" className="group pointer-events-none invisible fixed top-0 left-0 z-70 size-0">
      <span className="absolute -top-2 -left-2 block size-4 rounded-full border-2 border-ink bg-ember shadow-[0_0_0_1.5px_var(--color-sand)] transition-[scale] duration-200 group-data-down:scale-75 group-data-over:scale-50" />
      <span className="absolute -top-5.5 -left-5.5 block size-11 scale-50 rounded-full border-2 border-ember opacity-0 shadow-[0_0_0_2px_var(--color-ink),inset_0_0_0_2px_var(--color-ink)] transition-[opacity,scale] duration-200 group-data-over:scale-100 group-data-over:opacity-100 group-data-down:scale-75" />
    </div>
  )
}

export default function SiteChrome() {
  return (
    <>
      <Nav />
      <div aria-hidden="true" className="pointer-events-none fixed inset-0 z-60 opacity-[0.07]" style={{ backgroundImage: GRAIN }} />
      <CursorDot />
    </>
  )
}
