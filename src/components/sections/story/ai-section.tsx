import { useRef } from "react"

import { aiTools } from "../content"
import { useSectionMotion } from "../motion"
import AiIcon from "./ai-icon"
import { setStory, useStory } from "./store"

/** The grid has the hand's column in the middle: five columns wide, three on a phone. */
export default function AiSection() {
  const rootRef = useRef<HTMLElement>(null)
  const { able, animated, list } = useStory()
  useSectionMotion(rootRef)

  const header = (
    <div className="flex flex-wrap items-end justify-between gap-4 px-2 sm:px-0">
      <div>
        <h2 id="ai-title" className="text-3xl leading-[1.2] font-semibold tracking-tight sm:text-5xl">
          How I use AI
        </h2>
        <p className="mt-1 sm:mt-3 sm:text-lg">A different assistant for each kind of work.</p>
      </div>
      {able && (
        <button
          type="button"
          aria-pressed={list}
          onClick={() => {
            setStory({ list: !list })
            // The page changes height, so come back to the heading.
            requestAnimationFrame(() => document.getElementById("ai-title")?.scrollIntoView({ block: "center" }))
          }}
          className="min-h-11 cursor-pointer border-2 border-sand/40 px-4 font-semibold hover:border-ember focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ember aria-pressed:border-ember aria-pressed:bg-ember aria-pressed:text-ink"
        >
          View as list
        </button>
      )}
    </div>
  )

  return (
    <section id="ai" ref={rootRef} aria-labelledby="ai-title" className="bg-ink text-sand">
      {animated ? (
        <>
          {/* Room for the portal and the hand's arrival, right under the Skills cards. */}
          <div data-hand="top" className="h-[70svh]" />
          <div data-hand="runway" className="h-[calc(100svh-4.75rem)] sm:h-[calc(100svh-4rem)]">
            <div
              data-hand="scene"
              className="sticky top-[4.75rem] flex h-[calc(100svh-4.75rem)] flex-col px-3 pt-3 pb-2 sm:top-16 sm:h-[calc(100svh-4rem)] sm:px-8 lg:px-12"
            >
              {header}
              <ul data-hand="grid" className="mt-2 grid min-h-0 flex-1 grid-flow-row-dense grid-cols-3 grid-rows-4 md:grid-cols-[1fr_1fr_1.2fr_1fr_1fr] md:grid-rows-2 md:pb-5">
                <li data-hand="core" aria-hidden="true" className="col-start-2 row-span-4 row-start-1 md:col-start-3 md:row-span-2" />
                {aiTools.map(({ id, name, use }, i) => (
                  <li key={id} className={`min-h-0 ${i % 4 === 1 || i % 4 === 2 ? "md:translate-y-5" : ""}`}>
                    <button
                      type="button"
                      data-hand="station"
                      data-ai={id}
                      className="group flex h-full w-full cursor-pointer flex-col items-center focus-visible:outline-2 focus-visible:outline-ember"
                    >
                      <span data-hand="pad" className="block min-h-0 w-full flex-1" />
                      <span data-hand="label" className="relative z-10 block text-center leading-tight">
                        <span className="flex items-center justify-center gap-1.5 text-sm font-bold group-data-lit:text-ember sm:text-lg">
                          <AiIcon id={id} size={20} />
                          {name}
                        </span>
                        <span className="block text-xs font-medium sm:text-sm">{use}</span>
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </>
      ) : (
        <div className="px-3 pt-16 pb-20 sm:px-8 lg:px-12 lg:pb-28">
          {header}
          <ul className="mt-10 grid grid-cols-2 gap-x-4 gap-y-8 px-2 sm:px-0 lg:grid-cols-4">
            {aiTools.map(({ id, name, use }) => (
              <li key={id} className="border-t-2 border-sand/20 pt-4">
                <p className="flex items-center gap-2 text-2xl font-bold tracking-tight">
                  <AiIcon id={id} size={28} />
                  {name}
                </p>
                <p className="mt-1">{use}</p>
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  )
}
