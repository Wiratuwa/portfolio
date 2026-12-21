import { useEffect, type RefObject } from "react"

/** Share of the hero's height scrolled before the name has landed. */
const DISTANCE = 0.7

/**
 * Scrolling away from the hero shrinks the giant name into the top bar: each
 * [data-name-part] flies to the matching [data-dock] in the nav. The motion follows
 * the scroll position exactly, and the page itself scrolls as usual.
 */
export function useNameDock(
  heroRef: RefObject<HTMLElement | null>,
  nameRef: RefObject<HTMLElement | null>,
  motion: boolean,
) {
  useEffect(() => {
    const hero = heroRef.current
    const name = nameRef.current
    const nav = document.querySelector<HTMLElement>("nav[aria-label='Primary']")
    if (!hero || !name || !nav || !motion) return

    const words = [...name.querySelectorAll<HTMLElement>("[data-name-part]")]
    const targets = [...nav.querySelectorAll<HTMLElement>("[data-dock]")]
    const extra = name.querySelector<HTMLElement>("[data-spin]")
    let flights: { x: number; y: number; scale: number }[] = []
    let frame = 0

    const apply = () => {
      frame = 0
      const progress = Math.min(1, Math.max(0, scrollY / (hero.offsetHeight * DISTANCE)))
      const eased = 1 - (1 - progress) ** 2
      flights.forEach(({ x, y, scale }, i) => {
        words[i].style.transform = `translate(${x * eased}px, ${y * eased}px) scale(${1 + (scale - 1) * eased})`
      })
      if (extra) extra.style.opacity = String(Math.max(0, 1 - progress * 4))
      // Landed: hand over to the crisp text in the nav.
      const landed = progress >= 1
      name.style.opacity = landed ? "0" : ""
      document.documentElement.dataset.name = landed ? "docked" : "flying"
    }

    const measure = () => {
      // Fixed, but resting exactly where it sat at the bottom of the hero.
      name.style.position = "fixed"
      name.style.bottom = `calc(${innerHeight - hero.offsetHeight}px - 0.1em)`
      const navTop = parseFloat(getComputedStyle(nav).top)
      flights = words.map((word, i) => {
        word.style.transform = ""
        word.style.transformOrigin = "0 0"
        const from = word.getBoundingClientRect()
        // Offsets ignore the nav's own slide-in transform.
        const target = targets[i]
        const scale = target.offsetWidth / word.offsetWidth
        return {
          x: target.offsetLeft - from.left,
          y: navTop + target.offsetTop + target.offsetHeight / 2 - from.top - (from.height * scale) / 2,
          scale,
        }
      })
      apply()
    }

    const schedule = () => {
      frame ||= requestAnimationFrame(apply)
    }
    measure()
    document.fonts.ready.then(() => {
      if (name.style.position === "fixed") measure()
    })
    addEventListener("scroll", schedule, { passive: true })
    addEventListener("resize", measure)

    return () => {
      removeEventListener("scroll", schedule)
      removeEventListener("resize", measure)
      cancelAnimationFrame(frame)
      name.style.position = name.style.bottom = name.style.opacity = ""
      if (extra) extra.style.opacity = ""
      words.forEach((word) => (word.style.transform = word.style.transformOrigin = ""))
      delete document.documentElement.dataset.name
    }
  }, [heroRef, nameRef, motion])
}
