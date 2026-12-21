import { useEffect, useLayoutEffect, useRef } from "react"
import { animate, createScope, stagger, type Scope } from "animejs"
import { Dialog } from "radix-ui"

import type { Project } from "./content"
import { bindPress, motionAllowed } from "./motion"

interface SpreadProps {
  project: Project
  /** Where the cover the book grows out of sits, in viewport coordinates. */
  getOrigin: () => DOMRect | undefined
  closing: boolean
  onRequestClose: () => void
  onClosed: () => void
  onDiscuss: (hash: string) => void
}

function BookSpread({ project, getOrigin, closing, onRequestClose, onClosed, onDiscuss }: SpreadProps) {
  const rootRef = useRef<HTMLDivElement>(null)
  const scopeRef = useRef<Scope | null>(null)
  const originRef = useRef(getOrigin)
  const closedRef = useRef(onClosed)

  useEffect(() => {
    originRef.current = getOrigin
    closedRef.current = onClosed
  })

  // Layout effect: the book has to start on the shelf before the first paint.
  useLayoutEffect(() => {
    const root = rootRef.current
    if (!root) return

    scopeRef.current = createScope({
      root,
      mediaQueries: { stacked: "(max-width: 640px)" },
    }).add((self) => {
      if (!motionAllowed()) {
        self!.add("close", () => closedRef.current())
        return
      }

      const find = (selector: string) => root.querySelector<HTMLElement>(selector)!
      const backdrop = find("[data-backdrop]")
      const spread = find("[data-spread]")
      const leftPage = find("[data-left]")
      const cover = find("[data-cover]")
      const lines = root.querySelectorAll<HTMLElement>("[data-rise]")

      // Transform that lays the closed cover (right half on wide screens)
      // over the book on the shelf. offset* values ignore transforms.
      const toShelf = () => {
        const book = originRef.current()
        if (!book) return { x: 0, y: 0, sx: 0.9, sy: 0.9 }
        const width = spread.offsetWidth
        const stacked = self!.matches.stacked
        const sx = book.width / (stacked ? width : width / 2)
        const sy = book.height / spread.offsetHeight
        const centerX = spread.offsetLeft + width / 2 + (stacked ? 0 : (sx * width) / 4)
        const centerY = spread.offsetTop + spread.offsetHeight / 2
        return {
          x: book.left + book.width / 2 - centerX,
          y: book.top + book.height / 2 - centerY,
          sx,
          sy,
        }
      }

      const from = toShelf()
      animate(backdrop, { opacity: [0, 1], duration: 400, ease: "outQuad" })
      animate(spread, {
        x: [from.x, 0],
        y: [from.y, 0],
        scaleX: [from.sx, 1],
        scaleY: [from.sy, 1],
        duration: 700,
        ease: "outExpo",
      })
      animate(cover, { rotateY: [0, -180], duration: 900, delay: 60, ease: "outExpo" })
      animate(cover, { opacity: [1, 0], duration: 400, delay: 400, ease: "linear" })
      animate(leftPage, { opacity: [0, 1], duration: 400, delay: 150, ease: "outQuad" })
      animate(lines, {
        opacity: [0, 1],
        y: [16, 0],
        duration: 500,
        delay: stagger(60, { start: 200 }),
        ease: "outExpo",
      })

      self!.add("close", () => {
        const to = toShelf()
        animate(lines, { opacity: 0, duration: 400, ease: "outExpo" })
        animate(leftPage, { opacity: 0, duration: 400, ease: "outExpo" })
        animate(cover, { rotateY: 0, opacity: 1, duration: 400, ease: "outExpo" })
        animate(backdrop, { opacity: 0, duration: 500, ease: "outQuad" })
        animate(spread, { opacity: 0, duration: 400, delay: 150, ease: "linear" })
        animate(spread, {
          x: to.x,
          y: to.y,
          scaleX: to.sx,
          scaleY: to.sy,
          duration: 550,
          ease: "outExpo",
          onComplete: () => closedRef.current(),
        })
      })

      return bindPress(root)
    })

    return () => {
      scopeRef.current?.revert()
      scopeRef.current = null
    }
  }, [])

  useEffect(() => {
    if (!closing) return
    scopeRef.current?.methods.close()
    // A stalled animation (hidden tab, dropped callback) must not trap the reader.
    const fallback = window.setTimeout(() => closedRef.current(), 900)
    return () => window.clearTimeout(fallback)
  }, [closing])

  return (
    <div ref={rootRef} className="absolute inset-0 grid place-items-center p-4 [perspective:1400px] sm:p-10">
      <div data-backdrop className="absolute inset-0 bg-ink/85" onClick={onRequestClose} />

      <Dialog.Close
        data-press="2"
        className="fixed top-4 left-4 z-20 min-h-11 cursor-pointer rounded-full bg-ember px-5 text-sm font-semibold text-ink"
      >
        Close
      </Dialog.Close>

      <div
        data-spread
        className="relative z-10 grid w-full max-w-[760px] grid-cols-1 [transform-style:preserve-3d] max-sm:mt-12 max-sm:max-h-[78svh] max-sm:overflow-y-auto sm:grid-cols-2"
      >
        <div
          data-left
          className="relative flex flex-col justify-between gap-5 rounded-t-lg border-b border-sand/20 bg-ink p-6 text-sand sm:min-h-[460px] sm:rounded-l-lg sm:rounded-tr-none sm:border sm:border-r-0 sm:p-8"
        >
          <div className="flex flex-col gap-3.5">
            <span data-rise className="text-sm text-ember tabular-nums">{project.year}</span>
            <Dialog.Title asChild>
              <h3 data-rise className="text-3xl leading-tight font-semibold tracking-tight">{project.title}</h3>
            </Dialog.Title>
            <Dialog.Description asChild>
              <p data-rise className="leading-relaxed">{project.summary}</p>
            </Dialog.Description>
            <ul data-rise className="flex flex-wrap gap-1.5">
              {project.stack.map((item) => (
                <li key={item} className="rounded border border-sand/50 px-2 py-0.5 text-[13px]">{item}</li>
              ))}
            </ul>
          </div>
          <div data-rise className="self-start">
            <a
              href={project.link}
              data-press="3"
              onClick={(e) => {
                e.preventDefault()
                onDiscuss(project.link)
              }}
              className="inline-flex min-h-11 items-center rounded-full bg-ember px-5 text-sm font-semibold text-ink"
            >
              Discuss project
            </a>
          </div>
        </div>

        <div className="flex items-center justify-center rounded-b-lg bg-steel p-5 sm:rounded-r-lg sm:rounded-bl-none sm:p-8">
          <img
            src={project.cover}
            alt={`${project.title} book cover`}
            className="aspect-2/3 w-36 rounded-sm border-2 border-ink bg-sand object-cover shadow-xl shadow-ink/50 sm:w-full sm:max-w-[250px]"
          />
        </div>

        {/* Hinged front cover, turning about the spine. */}
        <div
          data-cover
          aria-hidden="true"
          className="pointer-events-none absolute top-0 left-1/2 h-full w-1/2 origin-left [transform-style:preserve-3d] in-data-[motion=off]:hidden max-sm:hidden"
        >
          <img src={project.cover} alt="" className="absolute inset-0 size-full rounded-r-lg object-cover [backface-visibility:hidden]" />
          <div className="absolute inset-0 rounded-l-lg bg-ink [backface-visibility:hidden] [transform:rotateY(180deg)]" />
        </div>
      </div>
    </div>
  )
}

export default function BookDialog({
  project,
  onCloseAutoFocus,
  ...spread
}: Omit<SpreadProps, "project"> & {
  project: Project | null
  onCloseAutoFocus: (e: Event) => void
}) {
  return (
    <Dialog.Root
      open={project !== null}
      onOpenChange={(open) => {
        if (!open) spread.onRequestClose()
      }}
    >
      <Dialog.Portal>
        {/* The overlay only provides the scroll lock; the backdrop is animated inside. */}
        <Dialog.Overlay className="fixed inset-0 z-50" />
        <Dialog.Content className="fixed inset-0 z-50 outline-none" onCloseAutoFocus={onCloseAutoFocus}>
          {project && <BookSpread project={project} {...spread} />}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  )
}
