import { useEffect, useSyncExternalStore, type RefObject } from "react"
import { animate, createAnimatable, createScope, onScroll, splitText, spring, stagger } from "animejs"

const REDUCED_QUERY = "(prefers-reduced-motion: reduce)"
const STORAGE_KEY = "motion"

const reducedMedia = window.matchMedia(REDUCED_QUERY)
const listeners = new Set<() => void>()

function readStored() {
  try {
    return localStorage.getItem(STORAGE_KEY) !== "off"
  } catch {
    return true
  }
}

let wanted = readStored()

/** True when animation may run: the toggle is on and the system allows it. */
export const motionAllowed = () => wanted && !reducedMedia.matches
const reducedBySystem = () => reducedMedia.matches

// CSS transitions and smooth scrolling key off this attribute (index.css).
function publish() {
  document.documentElement.dataset.motion = motionAllowed() ? "on" : "off"
  listeners.forEach((listener) => listener())
}
publish()
reducedMedia.addEventListener("change", publish)

export function setMotion(on: boolean) {
  wanted = on
  try {
    localStorage.setItem(STORAGE_KEY, on ? "on" : "off")
  } catch {
    // Private mode: the choice just lasts for this visit.
  }
  publish()
}

function subscribe(listener: () => void) {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

export const useMotion = () => useSyncExternalStore(subscribe, motionAllowed)
export const useReducedBySystem = () => useSyncExternalStore(subscribe, reducedBySystem)

/** A spring that settles in `ms`. Make a new one per use: springs hold state. */
export const springFor = (ms = 600, bounce = 0.35) => spring({ bounce }).stretch(ms)

/** Plays the linked animation once, when `target` scrolls into view. */
export const playOnEnter = (target: HTMLElement) =>
  onScroll({ target, enter: "bottom-=24 top", sync: "play", repeat: false })

/**
 * Hover and press feedback for every [data-press] element under `root`.
 * The attribute value is the hover lift in px. Call inside a scope.
 */
export function bindPress(root: HTMLElement) {
  const abort = new AbortController()
  const { signal } = abort

  root.querySelectorAll<HTMLElement>("[data-press]").forEach((el) => {
    const lift = Number(el.dataset.press) || 0
    const motion = createAnimatable(el, { y: {}, scale: {}, ease: springFor() })
    let hovered = false

    const rest = () => {
      motion.y(hovered ? -lift : 0)
      motion.scale(hovered ? 1.03 : 1)
    }
    const press = () => motion.scale(0.95)
    const isActivation = (e: KeyboardEvent) => e.key === "Enter" || e.key === " "

    el.addEventListener("pointerenter", (e) => {
      if (e.pointerType !== "mouse") return
      hovered = true
      rest()
    }, { signal })
    el.addEventListener("pointerleave", () => {
      hovered = false
      rest()
    }, { signal })
    el.addEventListener("pointerdown", press, { signal })
    el.addEventListener("pointerup", rest, { signal })
    el.addEventListener("pointercancel", rest, { signal })
    el.addEventListener("keydown", (e) => { if (isActivation(e)) press() }, { signal })
    el.addEventListener("keyup", (e) => { if (isActivation(e)) rest() }, { signal })
    el.addEventListener("blur", rest, { signal })
  })

  return () => abort.abort()
}

/**
 * Shared section motion, driven by data attributes:
 *   data-split          headline split into words
 *   data-underline      underline drawn in step with scroll
 *   data-reveal         single element rising into view
 *   data-reveal-group   staggers its [data-reveal-item] children
 *   data-press          hover and press feedback
 * Nothing is hidden until this runs, and nothing runs with motion off.
 */
export function useSectionMotion(rootRef: RefObject<HTMLElement | null>) {
  const motion = useMotion()

  useEffect(() => {
    const root = rootRef.current
    if (!root || !motion) return

    let unbind = () => {}
    const scope = createScope({ root }).add(() => {
      root.querySelectorAll<HTMLElement>("[data-split]").forEach((title) => {
        const { words } = splitText(title, { words: { wrap: "clip" } })
        animate(words, {
          y: ["110%", "0%"],
          duration: 800,
          delay: stagger(70),
          ease: "outExpo",
          autoplay: playOnEnter(title),
        })
      })

      root.querySelectorAll<HTMLElement>("[data-underline]").forEach((line) => {
        animate(line, {
          scaleX: [0, 1],
          duration: 600,
          ease: "linear",
          autoplay: onScroll({ target: line, enter: "bottom top", leave: "bottom-=160 bottom", sync: 0.5 }),
        })
      })

      root.querySelectorAll<HTMLElement>("[data-reveal]").forEach((el) => {
        animate(el, { opacity: [0, 1], y: [32, 0], duration: 700, ease: "outExpo", autoplay: playOnEnter(el) })
      })

      root.querySelectorAll<HTMLElement>("[data-reveal-group]").forEach((group) => {
        animate(group.querySelectorAll<HTMLElement>("[data-reveal-item]"), {
          opacity: [0, 1],
          y: [40, 0],
          duration: 700,
          delay: stagger(80),
          ease: "outExpo",
          autoplay: playOnEnter(group),
        })
      })

      unbind = bindPress(root)
    })

    return () => {
      unbind()
      scope.revert()
    }
  }, [rootRef, motion])
}
