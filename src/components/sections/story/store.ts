// What the hand story's three parts (AI section, canvas, Contact) agree on.
import { useSyncExternalStore } from "react"

import { hasWebGL } from "../experience/webgl"
import { useMotion } from "../motion"

let state = { list: false, failed: false }
const listeners = new Set<() => void>()

export function setStory(patch: Partial<typeof state>) {
  state = { ...state, ...patch }
  listeners.forEach((listener) => listener())
}

const subscribe = (listener: () => void) => {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

/** `able`: this visitor can have the hand. `animated`: and has not asked for the list. */
export function useStory() {
  const { list, failed } = useSyncExternalStore(subscribe, () => state)
  const motion = useMotion()
  const able = motion && !failed && hasWebGL()
  return { list, able, animated: able && !list }
}
