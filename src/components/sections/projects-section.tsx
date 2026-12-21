import { useEffect, useMemo, useRef, useState } from "react"
import { animate, createAnimatable, createScope, stagger } from "animejs"

import BookDialog from "./book-dialog"
import { projects } from "./content"
import { playOnEnter, springFor, useMotion, useSectionMotion } from "./motion"
import PreviewCard from "./preview-card"
import SectionTitle from "./section-title"
import { layoutShelf } from "./shelf-layout"
import Spine from "./spine"

const CARD_DELAY_MS = 160
const HOVER_INTENT_MS = 90
/** Grace period for the pointer to travel from a book to its card. */
const HIDE_DELAY_MS = 260
const CARD_GAP = 14
/** Finger travel that moves the selection by one book. */
const DRAG_STEP = 70
const FLICK_SPEED = 0.5

const clamp = (value: number, min = 0, max = projects.length - 1) => Math.min(max, Math.max(min, value))

export default function ProjectsSection() {
  const rootRef = useRef<HTMLElement>(null)
  const shelfRef = useRef<HTMLDivElement>(null)
  const stageRef = useRef<HTMLDivElement>(null)
  const hideTimer = useRef(0)
  const pointerRef = useRef("mouse")
  const cardRef = useRef<HTMLDivElement>(null)
  const bookRefs = useRef<(HTMLButtonElement | null)[]>([])
  const coverRefs = useRef<(HTMLImageElement | null)[]>([])
  const indexRef = useRef<number | null>(null)
  const shownRef = useRef<number | null>(null)
  const tiltRef = useRef(0)
  const poseRef = useRef<() => void>(() => {})
  const cardOutRef = useRef(false)
  const draggedRef = useRef(false)
  const pressedRef = useRef(false)
  const hoverTimer = useRef(0)
  const openRef = useRef(false)
  const pendingHash = useRef<string | null>(null)

  const [index, setIndex] = useState<number | null>(null)
  const [shown, setShown] = useState<number | null>(null)
  const [width, setWidth] = useState(0)
  const [openIndex, setOpenIndex] = useState<number | null>(null)
  const [closing, setClosing] = useState(false)
  const motion = useMotion()
  const ready = width > 0
  const { rows, rowHeight } = useMemo(() => layoutShelf(width), [width])

  useSectionMotion(rootRef)

  useEffect(() => {
    openRef.current = openIndex !== null
  }, [openIndex])
  useEffect(() => {
    shownRef.current = shown
  }, [shown])

  const cancelHide = () => window.clearTimeout(hideTimer.current)

  // The preview only exists while a book is hovered, focused or tapped.
  const hide = () => {
    cancelHide()
    window.clearTimeout(hoverTimer.current)
    if (openRef.current || indexRef.current === null) return
    indexRef.current = null
    setIndex(null)
    setShown(null)
    poseRef.current()
  }
  const hideSoon = () => {
    cancelHide()
    hideTimer.current = window.setTimeout(() => hideRef.current(), HIDE_DELAY_MS)
  }
  const hideRef = useRef(hide)

  const select = (next: number, { focus = false } = {}) => {
    cancelHide()
    indexRef.current = next
    setIndex(next)
    poseRef.current()
    if (!focus) return
    const book = bookRefs.current[next]
    book?.focus({ preventScroll: true })
    // Bring the whole row into view.
    book?.closest("[data-row]")?.scrollIntoView({ block: "nearest", behavior: motion ? "smooth" : "auto" })
  }
  const selectRef = useRef(select)
  useEffect(() => {
    selectRef.current = select
    hideRef.current = hide
  })

  // The shelf is laid out from its measured width.
  useEffect(() => {
    const shelf = shelfRef.current!
    const observer = new ResizeObserver(([entry]) => setWidth(Math.floor(entry.contentRect.width)))
    observer.observe(shelf)
    return () => observer.disconnect()
  }, [])

  // Book poses. One reusable animatable per book, so a new target simply
  // redirects whatever is already moving.
  useEffect(() => {
    const shelf = shelfRef.current!
    if (!width) return

    const rowEls = [...shelf.querySelectorAll<HTMLElement>("[data-row]")].map((row) =>
      [...row.querySelectorAll<HTMLElement>("[data-slot]")].map((el) => {
        const shadow = el.querySelector<HTMLElement>("[data-shadow]")
        const project = el.dataset.project === undefined ? null : Number(el.dataset.project)
        return {
          el,
          project,
          shadow,
          move: motion
            ? createAnimatable(el, { x: {}, y: {}, rotate: {}, opacity: { duration: 400, ease: "outExpo" }, ease: springFor(550, 0.35) })
            : null,
          glow: motion && shadow ? createAnimatable(shadow, { opacity: 400, ease: "outExpo" }) : null,
        }
      }),
    )

    poseRef.current = () => {
      const selected = indexRef.current
      rowEls.forEach((slots) => {
        const at = selected === null ? -1 : slots.findIndex((s) => s.project === selected)
        slots.forEach((slot, i) => {
          const chosen = i === at
          // Each side of the chosen book shifts as one block, so tightly
          // packed spines never run into each other.
          const x = at < 0 || chosen ? 0 : i < at ? -5 : 5
          const y = chosen ? -18 : 0
          const rotate = (chosen ? -2 : 0) + tiltRef.current
          // Fillers dim more than the other projects, which stay legible.
          const opacity = selected === null || chosen ? 1 : slot.project === null ? 0.68 : 0.88
          slot.el.style.zIndex = chosen ? "10" : ""
          if (slot.move) {
            slot.move.x(x)
            slot.move.y(y)
            slot.move.rotate(rotate)
            slot.move.opacity(opacity)
            slot.glow?.opacity(chosen ? 1 : 0)
          } else {
            slot.el.style.transform = `translate(${x}px, ${y}px) rotate(${rotate}deg)`
            slot.el.style.opacity = String(opacity)
            if (slot.shadow) slot.shadow.style.opacity = chosen ? "1" : "0"
          }
        })
      })
    }
    poseRef.current()

    return () => {
      poseRef.current = () => {}
      rowEls.flat().forEach((slot) => {
        slot.move?.revert()
        slot.glow?.revert()
        slot.el.style.transform = ""
        slot.el.style.opacity = ""
      })
    }
  }, [width, motion])

  // Rows rise into view.
  useEffect(() => {
    const shelf = shelfRef.current!
    if (!motion || !ready) return
    const scope = createScope({ root: shelf }).add(() => {
      animate("[data-row]", {
        opacity: [0, 1],
        y: [48, 0],
        duration: 800,
        delay: stagger(120),
        ease: "outExpo",
        autoplay: playOnEnter(shelf),
      })
    })
    return () => {
      scope.revert()
    }
  }, [motion, ready])

  // The card follows the selection after a short pause, so holding an arrow
  // key does not make it flash through every project.
  useEffect(() => {
    if (index === null) return
    const timer = window.setTimeout(() => setShown(index), CARD_DELAY_MS)
    return () => window.clearTimeout(timer)
  }, [index])

  // The card floats next to its book: it grows out of the spine the first
  // time, then glides and crossfades from book to book.
  useEffect(() => {
    const card = cardRef.current
    const stage = stageRef.current
    if (!card || !stage) return

    if (shown === null) {
      cardOutRef.current = false
      if (motion) animate(card, { opacity: 0, scale: 0.94, duration: 400, ease: "outExpo" })
      else card.style.opacity = "0"
      return
    }

    const button = bookRefs.current[shown]
    if (!button) return
    const book = button.getBoundingClientRect()
    const home = stage.getBoundingClientRect()
    const { offsetWidth: w, offsetHeight: h } = card
    const left = book.left - home.left
    const top = book.top - home.top
    let x: number
    let y: number
    if (home.width >= 720) {
      // Beside the book: to the right if it fits, otherwise to the left.
      x = left + book.width + CARD_GAP
      if (x + w > home.width - 8) x = left - CARD_GAP - w
      // Centred on the book, but kept inside the window.
      y = top + book.height / 2 - h / 2
      y = Math.max(64 - home.top, Math.min(y, innerHeight - 8 - home.top - h))
    } else {
      // Small screens: below the top shelf, above the bottom one.
      x = (home.width - w) / 2
      y = shown < 2 ? top + book.height + CARD_GAP * 3 : top - h - CARD_GAP * 2
    }

    const layers = card.querySelectorAll<HTMLElement>("[data-layer]")
    const first = !cardOutRef.current
    cardOutRef.current = true

    if (!motion) {
      layers.forEach((layer, i) => (layer.style.opacity = i === shown ? "1" : "0"))
      card.style.transform = `translate(${x}px, ${y}px)`
      card.style.opacity = "1"
      return
    }

    layers.forEach((layer, i) => {
      animate(layer, { opacity: i === shown ? 1 : 0, duration: first ? 0 : 400, ease: "outQuad" })
    })
    animate(card, {
      x: first ? [left + book.width / 2 - w / 2, x] : x,
      y: first ? [top + book.height / 2 - h / 2, y] : y,
      scale: first ? [0.25, 1] : 1,
      opacity: 1,
      duration: 600,
      ease: "outExpo",
    })
  }, [shown, motion, width])

  // A tap, click or Escape anywhere else puts the book back.
  useEffect(() => {
    const abort = new AbortController()
    const { signal } = abort
    document.addEventListener("pointerdown", (e) => {
      pointerRef.current = e.pointerType
      const target = e.target as Node
      if (!shelfRef.current!.contains(target) && !cardRef.current?.contains(target)) hideRef.current()
    }, { signal, capture: true })
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") hideRef.current()
    }, { signal })
    return () => {
      abort.abort()
      window.clearTimeout(hideTimer.current)
      window.clearTimeout(hoverTimer.current)
    }
  }, [])

  // Arrow keys work with focus in the section, or with nothing focused while
  // the shelf is on screen.
  useEffect(() => {
    const root = rootRef.current!
    let inView = false
    const observer = new IntersectionObserver(([entry]) => (inView = entry.isIntersecting), { rootMargin: "-30% 0px" })
    observer.observe(root)

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey || e.shiftKey || openRef.current) return
      const inside = root.contains(e.target as Node)
      if (!inside && !(e.target === document.body && inView)) return

      const at = indexRef.current
      const count = projects.length
      const next = {
        ArrowLeft: at === null ? count - 1 : (at - 1 + count) % count,
        ArrowRight: at === null ? 0 : (at + 1) % count,
        Home: 0,
        End: count - 1,
      }[e.key]
      if (next === undefined) return
      e.preventDefault()
      selectRef.current(next, { focus: true })
    }
    document.addEventListener("keydown", onKeyDown)

    return () => {
      observer.disconnect()
      document.removeEventListener("keydown", onKeyDown)
    }
  }, [])

  // Drag or swipe scrubs through the books; horizontal wheel steps through them.
  // Vertical scrolling is never intercepted.
  useEffect(() => {
    const shelf = shelfRef.current!
    const abort = new AbortController()
    const { signal } = abort
    let drag: { x: number; y: number; from: number; lastX: number; lastT: number; speed: number; active: boolean } | null = null

    shelf.addEventListener("pointerdown", (e) => {
      if (e.button !== 0) return
      pressedRef.current = true
      draggedRef.current = false
      window.clearTimeout(hoverTimer.current)
      drag = { x: e.clientX, y: e.clientY, from: indexRef.current ?? 0, lastX: e.clientX, lastT: e.timeStamp, speed: 0, active: false }
    }, { signal })

    window.addEventListener("pointermove", (e) => {
      if (!drag) return
      const dx = e.clientX - drag.x
      if (!drag.active) {
        if (Math.abs(dx) < 10 || Math.abs(dx) < Math.abs(e.clientY - drag.y)) return
        drag.active = true
        draggedRef.current = true
      }
      drag.speed = (e.clientX - drag.lastX) / Math.max(1, e.timeStamp - drag.lastT)
      drag.lastX = e.clientX
      drag.lastT = e.timeStamp
      tiltRef.current = motion ? clamp(drag.speed * 2, -2, 2) : 0
      const next = clamp(drag.from + Math.trunc(dx / DRAG_STEP))
      if (next !== indexRef.current) selectRef.current(next)
      else poseRef.current()
    }, { signal })

    const release = (e: PointerEvent) => {
      pressedRef.current = false
      if (!drag) return
      const { active, speed, lastT } = drag
      drag = null
      tiltRef.current = 0
      if (!active) {
        if (!(e.target as Element).closest?.("[data-project]")) hideRef.current()
        return
      }
      // A quick flick carries one book further.
      if (Math.abs(speed) > FLICK_SPEED && e.timeStamp - lastT < 80) {
        selectRef.current(clamp((indexRef.current ?? 0) + Math.sign(speed)))
      } else {
        poseRef.current()
      }
    }
    window.addEventListener("pointerup", release, { signal })
    window.addEventListener("pointercancel", release, { signal })

    let travelled = 0
    let steppedAt = 0
    shelf.addEventListener("wheel", (e) => {
      const sideways = e.shiftKey && !e.deltaX ? e.deltaY : e.deltaX
      if (!sideways || (!e.shiftKey && Math.abs(e.deltaX) <= Math.abs(e.deltaY))) return
      e.preventDefault()
      travelled += sideways
      if (Math.abs(travelled) < 40 || e.timeStamp - steppedAt < 250) return
      selectRef.current(clamp((indexRef.current ?? -1) + Math.sign(travelled)))
      travelled = 0
      steppedAt = e.timeStamp
    }, { signal, passive: false })

    return () => abort.abort()
  }, [motion])

  // The dialog flips out of the card's cover, or the spine if no card is up.
  const origin = () => {
    const i = openIndex ?? 0
    const element = shownRef.current === i ? coverRefs.current[i] : bookRefs.current[i]
    return element?.getBoundingClientRect()
  }

  const open = () => {
    if (indexRef.current === null) return
    cancelHide()
    pendingHash.current = null
    setClosing(false)
    setOpenIndex(shownRef.current ?? indexRef.current)
  }

  // Closing puts the book back; returning keyboard focus brings the card back.
  const finishClose = () => {
    openRef.current = false
    hide()
    setOpenIndex(null)
    setClosing(false)
  }

  return (
    <section
      id="projects"
      ref={rootRef}
      aria-labelledby="projects-title"
      className="overflow-x-clip bg-ink py-14 text-sand lg:py-20"
    >
      <div className="flex flex-wrap items-end justify-between gap-4 px-5 sm:px-8 lg:px-12">
        <SectionTitle id="projects-title">Projects</SectionTitle>
        <p data-reveal className="text-sm text-sand/70">Hover or tap a book</p>
      </div>

      {/* The shelf runs edge to edge; the card floats over it. */}
      <div
        ref={stageRef}
        className="relative mt-6"
        onBlur={(e) => {
          if (!e.currentTarget.contains(e.relatedTarget)) hide()
        }}
      >
          <div
            ref={shelfRef}
            role="group"
            aria-label="Project bookshelf"
            className="touch-pan-y select-none"
            onPointerLeave={(e) => {
              if (e.pointerType === "mouse") hideSoon()
            }}
          >
            {ready &&
              rows.map((books, r) => (
                <div key={r} data-row className="relative">
                  <div className="relative z-10 flex items-end justify-center" style={{ height: rowHeight + 28 }}>
                    {books.map((book) => {
                      const style = {
                        width: book.width,
                        height: book.height,
                        marginLeft: book.marginLeft,
                        marginRight: book.marginRight,
                      }
                      const i = book.project
                      if (i === undefined) {
                        return (
                          <div key={book.key} data-slot aria-hidden="true" className="relative shrink-0 origin-bottom" style={style}>
                            <div
                              className={`size-full ${book.lean > 0 ? "origin-bottom-right" : "origin-bottom-left"}`}
                              style={book.lean ? { transform: `rotate(${book.lean}deg)` } : undefined}
                            >
                              <Spine book={book} />
                            </div>
                          </div>
                        )
                      }
                      const project = projects[i]
                      return (
                        <div key={book.key} data-slot data-project={i} className="relative shrink-0 origin-bottom" style={style}>
                          <span data-shadow aria-hidden="true" className="absolute inset-0 opacity-0 shadow-[0_16px_26px_8px_rgb(0_0_0/0.6)]" />
                          <button
                            ref={(el) => {
                              bookRefs.current[i] = el
                            }}
                            type="button"
                            aria-label={`${project.title}, ${project.year}`}
                            aria-current={i === index || undefined}
                            tabIndex={i === (index ?? 0) ? 0 : -1}
                            onPointerEnter={(e) => {
                              if (e.pointerType !== "mouse" || pressedRef.current || openRef.current) return
                              cancelHide()
                              hoverTimer.current = window.setTimeout(() => selectRef.current(i), HOVER_INTENT_MS)
                            }}
                            onPointerLeave={(e) => {
                              window.clearTimeout(hoverTimer.current)
                              if (e.pointerType === "mouse") hideSoon()
                            }}
                            onFocus={(e) => {
                              if (e.currentTarget.matches(":focus-visible") && i !== indexRef.current) select(i)
                            }}
                            onClick={(e) => {
                              if (draggedRef.current) return
                              // A mouse has already previewed on hover, so it opens.
                              // A first tap previews; e.detail === 0 is Enter or Space.
                              const keyboard = e.detail === 0
                              const picked = indexRef.current === i && (keyboard || shownRef.current === i)
                              if (!keyboard && pointerRef.current === "mouse") {
                                indexRef.current = i
                                open()
                              } else if (picked) open()
                              else select(i)
                            }}
                            className="relative block size-full cursor-pointer rounded-t-[3px]"
                          >
                            <Spine book={book} />
                          </button>
                        </div>
                      )
                    })}
                  </div>
                  {/* Board: steel top face, ink front edge, soft shadow below. */}
                  <div aria-hidden="true">
                    <div className="h-2.5 bg-linear-to-b from-steel/70 to-steel [clip-path:polygon(6px_0,calc(100%-6px)_0,100%_100%,0_100%)]" />
                    <div className="h-3.5 border-b border-steel/60 bg-ink shadow-[inset_0_1px_0_rgb(233_217_202/0.18)]" />
                    <div className="h-7 bg-linear-to-b from-black/45 to-transparent" />
                  </div>
                </div>
              ))}
          </div>

          <PreviewCard
            ref={cardRef}
            shown={shown}
            coverRef={(i, el) => {
              coverRefs.current[i] = el
            }}
            onOpen={open}
            onPointerEnter={cancelHide}
            onPointerLeave={hideSoon}
          />
      </div>

      <p aria-live="polite" className="sr-only">
        {shown === null ? "" : `${projects[shown].title}, ${projects[shown].year}. ${projects[shown].summary}`}
      </p>

      <BookDialog
        project={openIndex === null ? null : projects[openIndex]}
        getOrigin={origin}
        closing={closing}
        onRequestClose={() => setClosing(true)}
        onClosed={finishClose}
        onDiscuss={(hash) => {
          pendingHash.current = hash
          finishClose()
        }}
        onCloseAutoFocus={(e) => {
          e.preventDefault()
          const hash = pendingHash.current
          pendingHash.current = null
          if (!hash) {
            bookRefs.current[indexRef.current ?? 0]?.focus({ preventScroll: true })
            return
          }
          // Wait a frame so the dialog's scroll lock is gone.
          requestAnimationFrame(() => {
            const target = document.querySelector<HTMLElement>(hash)
            history.pushState(null, "", hash)
            target?.scrollIntoView()
            target?.querySelector<HTMLElement>("a, button")?.focus({ preventScroll: true })
          })
        }}
      />
    </section>
  )
}
