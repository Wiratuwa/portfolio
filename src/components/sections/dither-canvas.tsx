import { useEffect, useRef } from "react"
import { animate } from "animejs"

import { useMotion } from "./motion"

// Darkest to lightest: bistre, seal brown, cadet gray, satin sheen gold, dun.
const PALETTE = [
  [68, 44, 27],
  [107, 39, 23],
  [139, 158, 165],
  [204, 158, 76],
  [224, 208, 182],
]
const BAYER = [
  [0, 8, 2, 10],
  [12, 4, 14, 6],
  [3, 11, 1, 9],
  [15, 7, 13, 5],
]
const BASE_CELLS = 160
// Cells across for each step of the coarse-to-fine intro.
const STEPS = [20, 28, 40, 56, 80, 112, BASE_CELLS]
/** Radius of the finer patch around the cursor, in base cells. */
const LENS = 15

/** The image placed on a black field (it dithers to ink) the shape of the hero. */
function compose(image: HTMLImageElement, width: number, height: number) {
  const canvas = document.createElement("canvas")
  canvas.width = width
  canvas.height = height
  const ctx = canvas.getContext("2d")!
  ctx.fillStyle = "#000"
  ctx.fillRect(0, 0, width, height)

  const landscape = width > height
  // Landscape: whole painting, right of centre. Portrait: fill the height.
  const size = landscape ? height * 1.08 : height * 0.86
  const x = landscape ? width * 0.68 - size * 0.48 : width / 2 - size * 0.48
  const y = landscape ? -height * 0.06 : height * 0.06
  ctx.drawImage(image, x, y, size, size)

  // Feather the painting's side edges into the field.
  const fade = size * 0.22
  for (const [from, to] of [[x, x + fade], [x + size, x + size - fade]]) {
    const gradient = ctx.createLinearGradient(from, 0, to, 0)
    gradient.addColorStop(0, "rgba(0,0,0,1)")
    gradient.addColorStop(1, "rgba(0,0,0,0)")
    ctx.fillStyle = gradient
    ctx.fillRect(Math.min(from, to) - 1, 0, fade + 2, height)
  }
  return canvas
}

/** Downscales to `cols` x `rows`, then quantises with ordered Bayer 4x4 dither. */
function dither(source: HTMLCanvasElement, cols: number, rows: number) {
  const canvas = document.createElement("canvas")
  canvas.width = cols
  canvas.height = rows
  const ctx = canvas.getContext("2d", { willReadFrequently: true })!
  ctx.drawImage(source, 0, 0, cols, rows)
  const frame = ctx.getImageData(0, 0, cols, rows)
  const { data } = frame

  for (let y = 0; y < rows; y++) {
    for (let x = 0; x < cols; x++) {
      const i = (y * cols + x) * 4
      const luma = (0.2126 * data[i] + 0.7152 * data[i + 1] + 0.0722 * data[i + 2]) / 255
      // The painting is very dark, so stretch its range before quantising.
      const level = Math.min(1, Math.max(0, (luma - 0.035) / 0.7)) ** 0.9
      const tone = Math.min(3, Math.floor(level * 3 + (BAYER[y % 4][x % 4] + 0.5) / 16))
      const [r, g, b] = PALETTE[tone]
      data[i] = r
      data[i + 1] = g
      data[i + 2] = b
    }
  }
  ctx.putImageData(frame, 0, 0)
  return canvas
}

export default function DitherCanvas({ src }: { src: string }) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const introPlayed = useRef(false)
  const motion = useMotion()

  useEffect(() => {
    const canvas = canvasRef.current
    const host = canvas?.parentElement
    if (!canvas || !host) return
    const ctx = canvas.getContext("2d")!
    const abort = new AbortController()
    const image = new Image()

    let layers: HTMLCanvasElement[] = []
    let fine: HTMLCanvasElement | null = null
    let step = motion && !introPlayed.current ? 0 : STEPS.length - 1
    let pointer: { x: number; y: number } | null = null
    let frame = 0
    let intro: ReturnType<typeof animate> | null = null
    let size = ""

    const draw = () => {
      frame = 0
      if (!fine) return
      ctx.imageSmoothingEnabled = false
      ctx.drawImage(layers[step], 0, 0, canvas.width, canvas.height)
      if (!pointer || step !== STEPS.length - 1) return

      // Swap the base cells near the cursor for cells half their size.
      const cx = Math.floor(pointer.x / 2)
      const cy = Math.floor(pointer.y / 2)
      for (let dy = -LENS; dy <= LENS; dy++) {
        for (let dx = -LENS; dx <= LENS; dx++) {
          if (dx * dx + dy * dy > LENS * LENS) continue
          const x = (cx + dx) * 2
          const y = (cy + dy) * 2
          ctx.drawImage(fine, x, y, 2, 2, x, y, 2, 2)
        }
      }
    }
    const schedule = () => {
      frame ||= requestAnimationFrame(draw)
    }

    const build = () => {
      const { width, height } = host.getBoundingClientRect()
      if (!width || !height || !image.complete || !image.naturalWidth) return
      const next = `${Math.round(width)}x${Math.round(height)}`
      if (next === size) return
      size = next

      const ratio = height / width
      const source = compose(image, Math.round(width), Math.round(height))
      canvas.width = BASE_CELLS * 2
      canvas.height = Math.round(BASE_CELLS * ratio) * 2
      layers = STEPS.map((cols) => dither(source, cols, Math.max(1, Math.round(cols * ratio))))
      fine = dither(source, canvas.width, canvas.height)
      draw()
    }

    image.onload = () => {
      if (abort.signal.aborted) return
      build()
      if (!motion || introPlayed.current) return
      const state = { step: 0 }
      intro = animate(state, {
        step: STEPS.length - 1,
        duration: 900,
        delay: 150,
        ease: "linear",
        onUpdate: () => {
          step = Math.round(state.step)
          schedule()
        },
        onComplete: () => {
          introPlayed.current = true
        },
      })
    }
    image.src = src

    const observer = new ResizeObserver(build)
    observer.observe(host)

    if (motion) {
      const section = host.closest("header") ?? host
      section.addEventListener("pointermove", (e) => {
        const event = e as PointerEvent
        const box = canvas.getBoundingClientRect()
        pointer = {
          x: ((event.clientX - box.left) / box.width) * canvas.width,
          y: ((event.clientY - box.top) / box.height) * canvas.height,
        }
        schedule()
      }, { signal: abort.signal })
      section.addEventListener("pointerleave", () => {
        pointer = null
        schedule()
      }, { signal: abort.signal })
    }

    return () => {
      abort.abort()
      observer.disconnect()
      intro?.cancel()
      cancelAnimationFrame(frame)
    }
  }, [src, motion])

  return <canvas ref={canvasRef} aria-hidden="true" className="absolute inset-0 size-full [image-rendering:pixelated]" />
}
