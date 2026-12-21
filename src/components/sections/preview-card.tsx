import type { Ref } from "react"

import { projects } from "./content"
import PixelPlus from "./pixel-plus"

interface Props {
  ref: Ref<HTMLDivElement>
  /** Which project the card is showing; null before the first selection. */
  shown: number | null
  coverRef: (index: number, el: HTMLImageElement | null) => void
  onOpen: () => void
  onPointerEnter: () => void
  onPointerLeave: () => void
}

const pad = (n: number) => String(n).padStart(2, "0")

/**
 * A library catalogue card. All four projects are stacked in one cell, so
 * switching is only a crossfade. The shadow sits on the outer element, because
 * the pixel corners would clip it.
 */
export default function PreviewCard({ ref, shown, coverRef, onOpen, onPointerEnter, onPointerLeave }: Props) {
  return (
    <div
      ref={ref}
      inert={shown === null}
      onPointerEnter={(e) => {
        if (e.pointerType === "mouse") onPointerEnter()
      }}
      onPointerLeave={(e) => {
        if (e.pointerType === "mouse") onPointerLeave()
      }}
      className="absolute top-0 left-0 z-30 w-[min(29rem,calc(100%-1.5rem))] text-ink opacity-0 drop-shadow-[8px_8px_0_var(--color-ember)] inert:pointer-events-none"
    >
      <div className="pixel-corners grid bg-sand">
        {projects.map((project, i) => (
          <article
            key={project.id}
            data-layer
            inert={i !== shown}
            className="flex flex-col [grid-area:1/1]"
          >
            <div className="flex items-center justify-between gap-3 bg-ink px-4 py-2.5 text-xs font-semibold tracking-[0.2em] text-sand uppercase tabular-nums">
              <span className="flex items-center gap-2">
                <PixelPlus className="size-2.5 text-ember" />
                No. {pad(i + 1)} / {pad(projects.length)}
              </span>
              <span>{project.year}</span>
            </div>

            <div className="flex flex-1">
              <div className="halftone flex w-28 shrink-0 items-center justify-center bg-steel p-3 text-ink sm:w-40 sm:p-4">
                <img
                  ref={(el) => coverRef(i, el)}
                  src={project.cover}
                  alt={`${project.title} book cover`}
                  className="aspect-2/3 w-full -rotate-3 border-2 border-ink bg-sand object-cover shadow-[5px_5px_0_var(--color-ink)]"
                />
              </div>

              <div className="flex min-w-0 flex-1 flex-col items-start gap-3 p-4">
                <h3 className="text-xl leading-[1.1] font-bold tracking-tight sm:text-2xl">{project.title}</h3>
                <p className="line-clamp-4 text-sm leading-snug">{project.summary}</p>
                <ul className="flex flex-wrap gap-1.5">
                  {project.stack.map((item) => (
                    <li key={item} className="border-2 border-ink px-1.5 text-xs font-semibold">{item}</li>
                  ))}
                </ul>
                <button
                  type="button"
                  data-press="2"
                  onClick={onOpen}
                  className="pixel-corners mt-auto min-h-11 w-full cursor-pointer bg-ember px-5 text-sm font-bold tracking-[0.2em] text-ink uppercase transition-[filter,transform] duration-200 -outline-offset-6 [--px:3px] [outline-color:var(--color-ink)] hover:brightness-110 active:translate-y-px"
                >
                  Open
                </button>
              </div>
            </div>
          </article>
        ))}
      </div>
    </div>
  )
}
