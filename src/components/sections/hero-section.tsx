import { useEffect, useRef } from "react"
import { animate, createScope, splitText, stagger, waapi } from "animejs"

import { profile } from "./content"
import DitherCanvas from "./dither-canvas"
import { bindPress, setMotion, useMotion, useReducedBySystem } from "./motion"
import { useNameDock } from "./name-dock"
import PixelPlus from "./pixel-plus"

export default function HeroSection() {
  const rootRef = useRef<HTMLElement>(null)
  const motion = useMotion()
  const reducedBySystem = useReducedBySystem()
  const nameRef = useRef<HTMLHeadingElement>(null)

  useEffect(() => {
    const root = rootRef.current
    if (!root || !motion) return
    let unbind = () => {}
    const scope = createScope({ root }).add(() => {
      const letters = [...root.querySelectorAll<HTMLElement>("[data-name-part]")].flatMap(
        (word) => splitText(word, { chars: true }).chars,
      )
      animate(letters, { opacity: [0, 1], y: ["40%", "0%"], duration: 900, delay: stagger(35, { start: 200 }), ease: "outExpo" })
      animate("[data-line]", { opacity: [0, 1], y: [12, 0], duration: 900, delay: stagger(90, { start: 100 }), ease: "outExpo" })
      animate("[data-actions]", { opacity: [0, 1], y: [12, 0], duration: 900, delay: 450, ease: "outExpo" })
      // WAAPI keeps the endless spin on the compositor.
      waapi.animate("[data-spin]", { transform: ["rotate(0deg)", "rotate(360deg)"], duration: 6000, ease: "linear", loop: true })
      unbind = bindPress(root)
    })
    return () => {
      unbind()
      scope.revert()
    }
  }, [motion])

  useNameDock(rootRef, nameRef, motion)

  return (
    <header id="top" ref={rootRef} className="relative h-svh min-h-[560px] overflow-hidden bg-ink text-sand">
      <div className="absolute inset-0">
        <DitherCanvas src="/tile-1.png" />
      </div>
      {/* Ink scrims keep sand text readable over the light pixels. */}
      <div aria-hidden="true" className="absolute inset-x-0 top-0 h-1/5 bg-linear-to-b from-ink/90 to-transparent" />
      <div aria-hidden="true" className="absolute inset-x-0 bottom-0 h-3/5 bg-linear-to-t from-ink/95 via-ink/50 to-transparent" />

      <div className="absolute inset-x-0 top-0 flex flex-col gap-4 p-5 sm:flex-row sm:items-start sm:justify-between sm:p-8">
        <p className="text-base leading-snug font-medium sm:text-xl">
          {profile.intro.map((line) => (
            <span key={line} data-line className="block">{line}</span>
          ))}
        </p>
        <p data-line className="text-[11px] font-semibold tracking-[0.25em] text-sand/85 uppercase">
          {profile.role} · {profile.year}
        </p>
      </div>

      <div data-actions className="absolute inset-x-0 top-[40%] z-10 portrait:top-[60%] flex flex-col items-center gap-3">
        <a
          href="#projects"
          data-press="3"
          className="inline-flex min-h-14 items-center rounded-full border border-sand/30 bg-ink/45 px-10 text-lg font-semibold backdrop-blur-md transition-[border-color,background-color,color,transform] duration-200 hover:border-ember hover:bg-ember hover:text-ink"
        >
          Enter
        </a>
        <button
          type="button"
          aria-pressed={motion}
          disabled={reducedBySystem}
          onClick={() => setMotion(!motion)}
          className="min-h-8 cursor-pointer rounded-full border border-sand/15 bg-ink/70 px-3.5 text-xs font-medium text-sand/80 transition-colors duration-200 hover:border-sand/40 hover:text-sand disabled:cursor-default disabled:hover:border-sand/15 disabled:hover:text-sand/80"
        >
          Motion {motion ? "on" : "off"}
          {reducedBySystem && " (system setting)"}
        </button>
      </div>

      <h1
        ref={nameRef}
        aria-label={profile.name}
        className="pointer-events-none z-50 absolute -bottom-[0.1em] left-3 text-[min(22vw,29svh)] leading-[0.82] font-bold tracking-[-0.065em] whitespace-nowrap sm:left-6"
      >
        <span aria-hidden="true" className="flex items-center gap-[0.1em]">
          <span data-name-part className="block">{profile.firstName}</span>
          <span data-spin className="block size-[0.34em] text-ember will-change-transform">
            <PixelPlus className="size-full" />
          </span>
        </span>
        <span aria-hidden="true" data-name-part className="block w-fit">{profile.lastName}</span>
      </h1>
    </header>
  )
}
