import { useEffect, useRef } from "react"
import { waapi } from "animejs"

import { skills } from "./content"
import { useMotion } from "./motion"
import PixelPlus from "./pixel-plus"

const ITEMS = skills.flatMap((group) => group.items.split(", "))
const PIXELS_PER_SECOND = 90

function Row({ copy }: { copy?: boolean }) {
  return (
    <ul aria-hidden={copy || undefined} className="flex shrink-0 items-center">
      {ITEMS.map((item) => (
        <li key={item} className="flex items-center">
          <span className="whitespace-nowrap">{item}</span>
          <PixelPlus className="mx-[0.45em] size-[0.4em] text-ember" />
        </li>
      ))}
    </ul>
  )
}

export default function MarqueeStrip() {
  const trackRef = useRef<HTMLDivElement>(null)
  const motion = useMotion()

  // Anime's WAAPI mode runs on the compositor, so a strip this wide never
  // costs main-thread time per frame.
  useEffect(() => {
    const track = trackRef.current
    if (!track || !motion) return
    const width = track.scrollWidth / 2
    const loop = waapi.animate(track, {
      transform: ["translateX(0px)", `translateX(-${width}px)`],
      duration: (width / PIXELS_PER_SECOND) * 1000,
      ease: "linear",
      loop: true,
    })
    // The negative margin matters: below a full-height hero the strip touches
    // the viewport edge, which would otherwise count as visible.
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) loop.resume()
        else loop.pause()
      },
      { rootMargin: "-2px 0px" },
    )
    observer.observe(track.parentElement!)
    return () => {
      observer.disconnect()
      loop.revert()
    }
  }, [motion])

  return (
    <div
      role="region"
      aria-label="Skills and tools"
      tabIndex={motion ? undefined : 0}
      className={`border-y border-sand/15 bg-ink py-4 text-[clamp(2.5rem,6.5vw,5.5rem)] leading-none font-bold tracking-tighter text-sand sm:py-5 ${motion ? "overflow-hidden" : "overflow-x-auto"}`}
    >
      <div ref={trackRef} className={`flex w-max ${motion ? "will-change-transform" : ""}`}>
        <Row />
        {motion && <Row copy />}
      </div>
    </div>
  )
}
