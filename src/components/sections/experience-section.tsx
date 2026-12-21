import { lazy, useRef } from "react"

import { competitions, education } from "./content"
import Diorama from "./experience/diorama"
import { planRoad, planWorkshop } from "./experience/layout"
import { useSectionMotion } from "./motion"
import SectionTitle from "./section-title"

// three.js only loads when the section is nearly on screen.
const RoadScene = lazy(() => import("./experience/road-scene"))
const WorkshopScene = lazy(() => import("./experience/workshop-scene"))

const steps = education.map(({ detail, ...step }) => ({ ...step, role: detail }))

export default function ExperienceSection() {
  const rootRef = useRef<HTMLElement>(null)
  useSectionMotion(rootRef)

  return (
    <section
      id="experience"
      ref={rootRef}
      aria-labelledby="experience-title"
      className="bg-ink px-5 py-14 text-sand sm:px-8 lg:px-12 lg:py-20"
    >
      <div>
        <Diorama
          heading={<SectionTitle id="experience-title">Education and experience</SectionTitle>}
          label="Education and experience"
          entries={steps}
          Scene={RoadScene}
          plan={planRoad}
        />

        <div className="mt-12">
          <Diorama
            heading={
              <h3 className="text-3xl leading-[1.2] font-semibold tracking-tight sm:text-4xl">
                Competitions and programs
              </h3>
            }
            label="Competitions and programs"
            entries={competitions}
            Scene={WorkshopScene}
            plan={planWorkshop}
          />
        </div>
      </div>
    </section>
  )
}
