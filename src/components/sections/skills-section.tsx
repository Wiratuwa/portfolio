import { useRef, type CSSProperties, type MouseEvent } from "react"

import { projects, skills } from "./content"
import { motionAllowed, useSectionMotion } from "./motion"
import PixelPlus from "./pixel-plus"
import SectionTitle from "./section-title"
import { TONES } from "./tones"

// Where a skill is written differently in a project's stack.
const IN_STACK: Record<string, string> = {
  "C++ (embedded)": "C++",
  "K-means clustering": "K-means",
  "MQTT telemetry": "MQTT",
  "satellite imagery pipelines": "Satellite data",
}

const usedIn = (item: string) =>
  projects.filter((project) => project.stack.includes(IN_STACK[item] ?? item)).map((project) => project.title)

const CARDS = skills.map(({ group, items }, i) => {
  const list = items.split(", ").map((name) => ({ name, projects: usedIn(name) }))
  return {
    group,
    list,
    projects: projects.filter((project) => list.some((skill) => skill.projects.includes(project.title))),
    tone: TONES[i % TONES.length],
  }
})

const pad = (n: number) => String(n).padStart(2, "0")

/** Scrolls so that the clicked card sits on top of the stack again. */
function bringForward(event: MouseEvent<HTMLButtonElement>) {
  const card = event.currentTarget.closest("li")!
  const list = card.parentElement!
  if (getComputedStyle(card).position !== "sticky") return
  // A stuck card reports where it is stuck, so add up where it would be.
  let top = list.getBoundingClientRect().top + scrollY
  for (let el = list.firstElementChild as HTMLElement; el !== card; el = el.nextElementSibling as HTMLElement) {
    top += el.offsetHeight + parseFloat(getComputedStyle(el).marginBottom)
  }
  scrollTo({ top: top - parseFloat(getComputedStyle(card).top), behavior: motionAllowed() ? "smooth" : "auto" })
}

export default function SkillsSection() {
  const rootRef = useRef<HTMLElement>(null)
  useSectionMotion(rootRef)

  return (
    <section
      id="skills"
      ref={rootRef}
      aria-labelledby="skills-title"
      className="bg-ink px-5 pt-14 pb-2 text-sand sm:px-8 lg:px-12 lg:pt-20"
    >
      <div className="flex flex-wrap items-end justify-between gap-4">
        <SectionTitle id="skills-title">Skills</SectionTitle>
        <p data-reveal className="text-sm text-sand/70">Filled tags were used in the projects above</p>
      </div>

      {/*
        Cards stick one below the other, leaving each heading showing. Their
        heights shrink by one heading each, so they all let go together.
      */}
      <ol className="mt-8 -mb-6 flow-root [--card:22rem] [--tab:3rem] sm:[--card:18.5rem] sm:[--tab:3.25rem]">
        {CARDS.map(({ group, list, projects: used, tone }, i) => (
          <li
            key={group}
            className={`pixel-corners mb-6 flex flex-col overflow-hidden [--px:8px] tall:sticky tall:top-[calc(3.5rem+var(--i)*var(--tab))] tall:h-[calc(var(--card)+(var(--n)-var(--i))*var(--tab))] ${tone.card}`}
            style={{ "--i": i, "--n": CARDS.length - 1 } as CSSProperties}
          >
            <h3 className="shrink-0">
              <button
                type="button"
                onClick={bringForward}
                className="flex h-(--tab) w-full cursor-pointer items-center gap-3 px-4 text-left -outline-offset-4 transition-opacity duration-200 hover:opacity-85 [outline-color:currentColor] sm:gap-6 sm:px-8"
              >
                <span className="text-sm font-semibold tabular-nums">{pad(i + 1)}</span>
                <span className="text-2xl font-bold tracking-tight sm:text-3xl">{group}</span>
                {used.length > 0 && (
                  <span className="ml-auto truncate text-sm font-medium max-md:hidden">
                    {used.map((project) => project.title).join(" · ")}
                  </span>
                )}
              </button>
            </h3>

            <ul data-reveal-group className="flex flex-wrap content-start gap-2 border-t border-current/25 p-4 sm:gap-3 sm:p-8">
              {list.map((skill) => (
                <li key={skill.name} data-reveal-item>
                  <span
                    className={`flex flex-col justify-center border-2 px-4 py-1.5 sm:min-h-20 sm:px-6 sm:py-3 ${skill.projects.length ? `border-transparent shadow-[5px_5px_0_rgb(26_26_26/0.35)] ${tone.tag}` : "border-current"}`}
                  >
                    <span className="text-base font-bold tracking-tight sm:text-2xl lg:text-3xl">{skill.name}</span>
                    {skill.projects.length > 0 && (
                      <span className="flex items-center gap-1.5 text-xs font-medium">
                        <PixelPlus className="size-2 shrink-0" />
                        {skill.projects.length > 1 ? `${skill.projects.length} projects` : skill.projects[0]}
                      </span>
                    )}
                  </span>
                </li>
              ))}
            </ul>

            {/* Fills the rest of the card: covers of the projects above, and its number. */}
            <div aria-hidden="true" className="halftone hidden min-h-0 flex-1 items-end gap-5 px-4 pt-3 pb-4 tall:flex sm:px-8 sm:pb-8">
              {used.map((project) => (
                <img
                  key={project.id}
                  src={project.cover}
                  alt=""
                  loading="lazy"
                  className="aspect-2/3 h-full max-h-60 min-h-0 -rotate-2 border-2 border-ink bg-sand object-cover shadow-[5px_5px_0_rgb(26_26_26/0.38)] even:rotate-2 max-sm:max-h-28"
                />
              ))}
              <span className="-mb-4 ml-auto text-[7rem] leading-[0.8] font-bold tracking-tighter opacity-15 select-none max-sm:hidden sm:-mb-8 sm:text-[11rem]">
                {pad(i + 1)}
              </span>
            </div>
          </li>
        ))}
      </ol>
    </section>
  )
}
