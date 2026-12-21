import PixelPlus from "./pixel-plus"
import type { Book } from "./shelf-layout"

// Light down the middle and shade at both edges makes a flat box look rounded.
const SHEEN = [
  "linear-gradient(90deg",
  "color-mix(in srgb, var(--color-ink) 48%, transparent)",
  "transparent 26%",
  "color-mix(in srgb, var(--color-sand) 22%, transparent) 46%",
  "transparent 66%",
  "color-mix(in srgb, var(--color-ink) 55%, transparent))",
].join(",")

export default function Spine({ book }: { book: Book }) {
  const real = book.project !== undefined
  return (
    <span
      className="relative block size-full overflow-hidden rounded-t-[3px]"
      style={{ backgroundColor: book.tone.bg, backgroundImage: SHEEN, color: book.tone.fg }}
    >
      <span className="absolute inset-x-0 top-2.5 h-[3px] bg-current opacity-45" />
      {book.bands > 0 && <span className="absolute inset-x-0 top-[18px] h-px bg-current opacity-45" />}
      <span className="absolute inset-x-0 bottom-2.5 h-[3px] bg-current opacity-45" />
      {book.bands > 1 && <span className="absolute inset-x-0 bottom-[18px] h-px bg-current opacity-45" />}

      {book.title && (
        <span className="absolute inset-x-0 top-6 bottom-9 flex items-center justify-center overflow-hidden">
          <span
            className={`whitespace-nowrap [writing-mode:vertical-rl] ${real ? "text-sm font-bold tracking-wide sm:text-base" : "text-[11px] font-medium opacity-80"}`}
          >
            {book.title}
          </span>
        </span>
      )}

      {real && <PixelPlus className="absolute bottom-[18px] left-1/2 size-3 -translate-x-1/2" />}
      {book.sticker && (
        <span className="absolute bottom-6 left-1/2 flex h-2.5 w-4 -translate-x-1/2 flex-col justify-center gap-px bg-sand px-0.5">
          <span className="h-px bg-ink" />
          <span className="h-px w-2/3 bg-ink" />
        </span>
      )}
    </span>
  )
}
