import {
  Component, Suspense, useCallback, useEffect, useId, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore,
  type ComponentType, type KeyboardEvent, type ReactNode, type RefObject,
} from "react"

import { useMotion } from "../motion"
import DetailPanel from "./detail-panel"
import EntryList from "./entry-list"
import type { Plan } from "./layout"
import type { SceneEntry, SceneProps } from "./types"
import { useSceneActivity } from "./use-scene-activity"
import { hasWebGL } from "./webgl"

// Zoomed in, the scene runs past the stage: fade it out instead of cutting it off.
const ZOOMED_EDGES =
  "[mask-image:linear-gradient(to_right,transparent,#000_7%,#000_93%,transparent),linear-gradient(transparent,#000_9%,#000_91%,transparent)] [mask-composite:intersect]"

const PHONE = "(max-width: 719px)"
const phone = typeof window === "undefined" ? null : window.matchMedia(PHONE)

function useVertical() {
  return useSyncExternalStore(
    (changed) => {
      phone?.addEventListener("change", changed)
      return () => phone?.removeEventListener("change", changed)
    },
    () => phone?.matches ?? false,
  )
}

/** The stage's width, and the most height a wide window can give it. */
function useStageSize(ref: RefObject<HTMLDivElement | null>, shown: boolean) {
  const [size, setSize] = useState({ width: 0, maxHeight: 0 })

  useLayoutEffect(() => {
    const stage = ref.current
    if (!stage || !shown) return
    const measure = () => {
      const next = { width: stage.clientWidth, maxHeight: Math.max(380, Math.min(540, innerHeight - 180)) }
      setSize((last) => (last.width === next.width && last.maxHeight === next.maxHeight ? last : next))
    }
    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(stage)
    addEventListener("resize", measure)
    return () => {
      observer.disconnect()
      removeEventListener("resize", measure)
    }
  }, [ref, shown])

  return size
}

class SceneBoundary extends Component<{ onFail: () => void; children: ReactNode }, { failed: boolean }> {
  state = { failed: false }
  static getDerivedStateFromError() {
    return { failed: true }
  }
  componentDidCatch() {
    this.props.onFail()
  }
  render() {
    return this.state.failed ? null : this.props.children
  }
}

type Props = {
  /** The section's own heading element. */
  heading: ReactNode
  label: string
  entries: SceneEntry[]
  Scene: ComponentType<SceneProps>
  /** Places the objects and sizes the stage for a given width. */
  plan: Plan
}

/** A 3D scene, its keyboard buttons, the detail panel and the list view. */
export default function Diorama({ heading, label, entries, Scene, plan }: Props) {
  const stageRef = useRef<HTMLDivElement>(null)
  const buttonsRef = useRef<HTMLUListElement>(null)
  const labelRef = useRef<HTMLDivElement>(null)
  const tagsRef = useRef<(HTMLDivElement | null)[]>([])
  const openerRef = useRef<HTMLElement | null>(null)
  const [wantsList, setWantsList] = useState(false)
  const [failed, setFailed] = useState(() => !hasWebGL())
  const [selected, setSelected] = useState<string | null>(null)
  const [hovered, setHovered] = useState<string | null>(null)
  const motion = useMotion()
  const vertical = useVertical()
  const listView = wantsList || failed
  const { near, active } = useSceneActivity(useId(), stageRef, !listView)
  const { width, maxHeight } = useStageSize(stageRef, !listView)
  const layout = useMemo(
    () => (width ? plan(entries.length, width, vertical, maxHeight) : null),
    [plan, entries.length, width, vertical, maxHeight],
  )
  const entry = entries.find((item) => item.id === selected)
  const named = selected ? undefined : entries.find((item) => item.id === hovered)

  const close = useCallback(() => {
    const index = entries.findIndex((item) => item.id === selected)
    if (index < 0) return
    const opener = openerRef.current
    const target = opener?.isConnected ? opener : buttonsRef.current?.querySelectorAll("button")[index]
    setSelected(null)
    target?.focus({ preventScroll: true })
  }, [entries, selected])

  const select = (id: string | null) => {
    if (!id) return close()
    if (!selected) {
      const focused = document.activeElement
      openerRef.current = focused instanceof HTMLElement && buttonsRef.current?.contains(focused) ? focused : null
    }
    setSelected(id)
    setHovered(null)
  }

  // On phones the sheet covers the lower half, so bring the scene up to the top.
  // On wide screens, only scroll if the nav is hiding part of the scene.
  useEffect(() => {
    const stage = stageRef.current
    if (!selected || !stage) return
    const { top } = stage.getBoundingClientRect()
    if (vertical || top < 80) scrollTo({ top: top + scrollY - 80, behavior: motion ? "smooth" : "instant" })
  }, [selected, vertical, motion])

  const step = (direction: 1 | -1) => {
    const index = entries.findIndex((item) => item.id === selected)
    select(entries[(index + direction + entries.length) % entries.length].id)
  }

  const arrows = (e: KeyboardEvent) => {
    const direction = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0
    if (!direction || e.altKey || e.ctrlKey || e.metaKey) return
    e.preventDefault()
    if (selected) return step(direction)
    const buttons = [...(buttonsRef.current?.querySelectorAll("button") ?? [])]
    const index = buttons.indexOf(document.activeElement as HTMLButtonElement)
    buttons[(index + direction + buttons.length) % buttons.length]?.focus()
  }

  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-4">
        {heading}
        {!failed && (
          <button
            type="button"
            aria-pressed={wantsList}
            onClick={() => {
              setSelected(null)
              setHovered(null)
              setWantsList((value) => !value)
            }}
            className="min-h-10 cursor-pointer border border-sand/30 px-4 text-sm font-semibold text-sand/90 transition-colors duration-200 hover:border-ember hover:text-ember focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ember aria-pressed:border-ember aria-pressed:bg-ember aria-pressed:text-ink"
          >
            View as list
          </button>
        )}
      </div>

      {listView ? (
        <EntryList entries={entries} label={label} />
      ) : (
        <div onKeyDown={arrows}>
          <div className="relative mt-5">
            <div ref={stageRef} aria-hidden="true" className={`relative overflow-hidden ${selected ? ZOOMED_EDGES : ""}`} style={{ height: layout?.height ?? 420 }}>
              {near && layout && (
                <SceneBoundary onFail={() => setFailed(true)}>
                  <Suspense fallback={<p className="grid h-full place-items-center">Loading the scene</p>}>
                    <Scene
                      entries={entries}
                      selected={selected}
                      hovered={hovered}
                      motion={motion}
                      layout={layout}
                      tagsRef={tagsRef}
                      active={active}
                      onSelect={select}
                      onHover={setHovered}
                      labelRef={labelRef}
                    />
                  </Suspense>
                </SceneBoundary>
              )}
              {entries.map(({ id, when, short }, i) => (
                <div
                  key={id}
                  ref={(tag) => {
                    tagsRef.current[i] = tag
                  }}
                  className="pointer-events-none invisible absolute top-0 left-0 z-10 w-max max-w-44 border border-sand/12 bg-ink/88 px-2.5 py-1 text-center text-sm leading-snug backdrop-blur-xs"
                >
                  <span className="block font-semibold text-ember tabular-nums">{when}</span>
                  <span className="block font-medium">{short}</span>
                </div>
              ))}
              <div
                ref={labelRef}
                className={`pointer-events-none absolute top-0 left-0 z-20 border border-ember bg-ink px-3 py-1.5 text-center text-sm whitespace-nowrap ${named ? "" : "invisible"}`}
              >
                <span className="block font-semibold">{named?.title}</span>
                <span className="block tabular-nums">{named?.when}</span>
              </div>
            </div>
            {/* One real button per object, for keyboards and screen readers. Not drawn:
                focusing one outlines and names its object. */}
            <div className="absolute top-1/2 left-0">
              <ul ref={buttonsRef} aria-label={label} className="sr-only">
                {entries.map(({ id, when, title }) => (
                  <li key={id}>
                    <button
                      type="button"
                      aria-haspopup="dialog"
                      aria-expanded={selected === id}
                      onClick={() => select(id)}
                      onFocus={(e) => e.currentTarget.matches(":focus-visible") && setHovered(id)}
                      onBlur={() => setHovered(null)}
                    >
                      {title}, {when}
                    </button>
                  </li>
                ))}
              </ul>
            </div>
            {entry && (
              <DetailPanel
                entry={entry}
                position={`${entries.indexOf(entry) + 1} of ${entries.length}`}
                vertical={vertical}
                onClose={close}
                onStep={step}
              />
            )}
          </div>
        </div>
      )}
    </div>
  )
}
