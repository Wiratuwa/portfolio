import { createContext, useContext, useEffect, useRef, useState, type RefObject } from "react"
import type { animate } from "animejs"
import type { Group, Mesh } from "three"

/** What a model needs to know about the object it is part of. */
export const ObjectState = createContext({ active: false, play: 0, motion: true })
export const useObjectState = () => useContext(ObjectState)

/** Runs a short animation each time the object is picked. */
export function useAction(ref: RefObject<Group | Mesh | null>, run: (target: Group | Mesh) => ReturnType<typeof animate>) {
  const { play, motion } = useObjectState()
  const latest = useRef(run)
  useEffect(() => {
    latest.current = run
  })
  useEffect(() => {
    if (!play || !motion || !ref.current) return
    const animation = latest.current(ref.current)
    return () => {
      animation.revert()
    }
  }, [play, motion, ref])
}

/** Counts picks so each one replays the object's animation, and remembers the last. */
export function usePick(selected: string | null, index: number) {
  const [pick, setPick] = useState({ id: selected, play: selected ? 1 : 0, at: Math.max(index, 0) })
  if (pick.id !== selected) {
    setPick({ id: selected, play: pick.play + (selected ? 1 : 0), at: selected ? index : pick.at })
  }
  return pick
}
