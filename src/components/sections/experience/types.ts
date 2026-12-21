import type { RefObject } from "react"

import type { SceneLayout } from "./layout"

/** One education step or competition, in the shape the scene and the list share. */
export type SceneEntry = {
  id: string
  object: string
  when: string
  dateTime?: string
  title: string
  /** Shorter name for the label under the object. */
  short: string
  role: string
  line: string
  status?: string
}

export type SceneProps = {
  labelRef: RefObject<HTMLDivElement | null>
  entries: SceneEntry[]
  selected: string | null
  hovered: string | null
  motion: boolean
  layout: SceneLayout
  /** The always-visible page element under each object. */
  tagsRef: RefObject<(HTMLDivElement | null)[]>
  active: boolean
  onSelect: (id: string | null) => void
  onHover: (id: string | null) => void
}
