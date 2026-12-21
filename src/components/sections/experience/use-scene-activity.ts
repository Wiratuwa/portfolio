import { useEffect, useState, type RefObject } from "react"

// Visible height of every mounted scene. Only the largest one renders.
const visible = new Map<string, number>()
const listeners = new Set<() => void>()

function leader() {
  let best: string | null = null
  let height = 0
  for (const [id, value] of visible) if (value > height) [best, height] = [id, value]
  return best
}

/** `near`: close enough to load the 3D code. `active`: this scene should draw. */
export function useSceneActivity(id: string, ref: RefObject<HTMLElement | null>, enabled: boolean) {
  const [near, setNear] = useState(false)
  const [active, setActive] = useState(false)

  useEffect(() => {
    const el = ref.current
    if (!el || !enabled) return

    const update = () => setActive(leader() === id)
    listeners.add(update)

    const loader = new IntersectionObserver(
      ([item]) => item.isIntersecting && setNear(true),
      { rootMargin: "400px" },
    )
    const watcher = new IntersectionObserver(
      ([item]) => {
        // At least 1: a scene just touching the screen still counts.
        visible.set(id, item.isIntersecting ? Math.max(1, item.intersectionRect.height) : 0)
        listeners.forEach((listener) => listener())
      },
      // Fine steps, so a very tall target still reports as it scrolls.
      { threshold: Array.from({ length: 101 }, (_, i) => i / 100) },
    )
    loader.observe(el)
    watcher.observe(el)

    return () => {
      loader.disconnect()
      watcher.disconnect()
      listeners.delete(update)
      visible.delete(id)
      listeners.forEach((listener) => listener())
    }
  }, [id, ref, enabled])

  return { near, active }
}
