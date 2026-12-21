import { useEffect, useRef } from "react"
import { animate } from "animejs"
import { X } from "lucide-react"

import { motionAllowed } from "../motion"
import type { SceneEntry } from "./types"

type Props = {
  entry: SceneEntry
  position: string
  vertical: boolean
  onClose: () => void
  onStep: (direction: 1 | -1) => void
}

const button =
  "min-h-11 cursor-pointer rounded-sm font-semibold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ember"

/** Side panel on wide screens, bottom sheet on phones. */
export default function DetailPanel({ entry, position, vertical, onClose, onStep }: Props) {
  const ref = useRef<HTMLDivElement>(null)
  const textRef = useRef<HTMLDivElement>(null)
  const { id, when, title, role, line, status } = entry
  const fields = [["Field or role", role], ["Details", line], ...(status ? [["Status", status]] : [])]

  useEffect(() => {
    const panel = ref.current!
    panel.focus({ preventScroll: true })
    if (!motionAllowed()) return
    const entrance = matchMedia("(max-width: 719px)").matches
      ? animate(panel, { y: ["100%", "0%"], duration: 450, ease: "outExpo" })
      : animate(panel, { x: [32, 0], opacity: [0, 1], duration: 450, ease: "outExpo" })
    return () => {
      entrance.cancel()
    }
  }, [])

  // Moving between entries fades the new text in instead of swapping it at once.
  useEffect(() => {
    if (!motionAllowed()) return
    const fade = animate(textRef.current!, { opacity: [0, 1], y: [10, 0], duration: 350, ease: "outQuad" })
    return () => {
      fade.cancel()
    }
  }, [id])

  useEffect(() => {
    const close = (e: KeyboardEvent) => e.key === "Escape" && onClose()
    document.addEventListener("keydown", close)
    return () => document.removeEventListener("keydown", close)
  }, [onClose])

  return (
    <div
      ref={ref}
      role="dialog"
      aria-labelledby="entry-title"
      tabIndex={-1}
      className={`flex flex-col gap-3 bg-ink p-5 outline-none ${
        vertical
          ? "fixed inset-x-0 bottom-0 z-50 max-h-[52svh] border-t-2 border-ember pt-3 pb-2"
          : "absolute inset-y-0 right-0 z-30 w-[22rem] border-l border-sand/20"
      }`}
    >
      <div>
        <div className="flex items-start justify-between gap-4">
          <p className="pt-2 font-semibold text-ember tabular-nums">{when}</p>
          <button type="button" onClick={onClose} aria-label="Close" className={`${button} grid size-11 shrink-0 place-items-center`}>
            <X aria-hidden="true" className="size-5" />
          </button>
        </div>
      </div>
      {/* Only the text scrolls, so Previous and Next never leave the screen. */}
      <div ref={textRef} aria-live="polite" className="min-h-0 flex-1 overflow-y-auto">
        <h3 id="entry-title" className="text-xl min-[720px]:text-2xl leading-tight font-semibold text-balance">{title}</h3>
        <dl className="mt-3 space-y-2 min-[720px]:mt-4 min-[720px]:space-y-3">
          {fields.map(([name, value]) => (
            <div key={name}>
              <dt className="text-sm text-sand/70">{name}</dt>
              <dd className={name === "Status" ? "font-semibold text-ember" : ""}>{value}</dd>
            </div>
          ))}
        </dl>
      </div>
      <div className="flex shrink-0 items-center justify-between border-t border-sand/20 pt-2">
        <button type="button" onClick={() => onStep(-1)} className={`${button} pr-4`}>Previous</button>
        <span className="text-sm tabular-nums">{position}</span>
        <button type="button" onClick={() => onStep(1)} className={`${button} pl-4`}>Next</button>
      </div>
    </div>
  )
}
