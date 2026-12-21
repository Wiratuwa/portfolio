// Loads the canvas only when the story is nearly on screen, and hides it when it is not.
import { Component, lazy, Suspense, useEffect, useState, type ReactNode } from "react"

import { setStory, useStory } from "./store"

const StoryCanvas = lazy(() => import("./story-canvas"))

/** If the 3D layer breaks, the page falls back to its plain layout. */
class Boundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false }
  static getDerivedStateFromError() {
    return { failed: true }
  }
  componentDidCatch() {
    setStory({ failed: true })
  }
  render() {
    return this.state.failed ? null : this.props.children
  }
}

export default function HandStory() {
  const { animated } = useStory()
  const [near, setNear] = useState(false)
  const [shown, setShown] = useState(false)

  useEffect(() => {
    if (!animated) return
    const targets = ["ai", "contact"].flatMap((id) => document.getElementById(id) ?? [])
    const watch = (set: (value: boolean) => void, rootMargin: string) => {
      const inside = new Set<Element>()
      const observer = new IntersectionObserver(
        (items) => {
          items.forEach((item) => (item.isIntersecting ? inside.add(item.target) : inside.delete(item.target)))
          set(inside.size > 0)
        },
        { rootMargin },
      )
      targets.forEach((target) => observer.observe(target))
      return observer
    }
    const loader = watch((value) => value && setNear(true), "600px")
    const watcher = watch(setShown, "0px")
    return () => {
      loader.disconnect()
      watcher.disconnect()
    }
  }, [animated])

  if (!animated || !near) return null
  return (
    <Boundary>
      <Suspense fallback={null}>
        <StoryCanvas shown={shown} />
      </Suspense>
    </Boundary>
  )
}
