import type { SVGProps } from "react"

/** A plus drawn from square pixels. Inherits the current text colour. */
export default function PixelPlus(props: SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 7 7" aria-hidden="true" fill="currentColor" shapeRendering="crispEdges" {...props}>
      <path d="M3 0h1v3h3v1H4v3H3V4H0V3h3z M2 2h1v1H2z M4 2h1v1H4z M2 4h1v1H2z M4 4h1v1H4z" />
    </svg>
  )
}
