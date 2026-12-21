import { useEffect, useRef, useState } from "react"
import { animate } from "animejs"

import { contactLinks, gmailHref, mailtoHref, profile } from "./content"
import { motionAllowed, useSectionMotion } from "./motion"
import SectionTitle from "./section-title"
import { useStory } from "./story/store"

const [mailbox, domain] = profile.email.split("@")

const COPY_LABELS = { idle: "Copy address", done: "Address copied", failed: "Copy failed, select it above" }

export default function ContactSection() {
  const rootRef = useRef<HTMLElement>(null)
  const copyRef = useRef<HTMLButtonElement>(null)
  const [copy, setCopy] = useState<keyof typeof COPY_LABELS>("idle")
  // With the hand, the section is centred and leaves it room in the middle.
  const { animated } = useStory()
  useSectionMotion(rootRef)

  useEffect(() => {
    if (copy === "idle") return
    const timer = setTimeout(() => setCopy("idle"), 2500)
    return () => clearTimeout(timer)
  }, [copy])

  const copyEmail = async () => {
    try {
      await navigator.clipboard.writeText(profile.email)
      setCopy("done")
      dispatchEvent(new Event("contact:copied"))
      // A short pulse confirms the copy.
      if (motionAllowed()) animate(copyRef.current!, { scale: [1, 1.06, 1], duration: 260, ease: "outQuad" })
    } catch {
      setCopy("failed")
    }
  }

  return (
    <footer
      id="contact"
      ref={rootRef}
      aria-labelledby="contact-title"
      className="overflow-hidden bg-ink px-5 pt-14 pb-6 text-sand sm:px-8 lg:px-12 lg:pt-20"
    >
      <div className="mx-auto max-w-6xl">
        <div className={animated ? "flex flex-col items-center gap-6 text-center" : "grid items-end gap-6 md:grid-cols-2"}>
          <SectionTitle id="contact-title">Contact</SectionTitle>
          <p className={`max-w-[44ch] text-base leading-relaxed text-sand/75 sm:text-lg ${animated ? "" : "md:justify-self-end"}`}>
            Open to internships, research collaborations, and backend or ML/IoT engineering projects.
          </p>
        </div>

        <p className={`mt-8 border-y border-sand/15 py-6 ${animated ? "text-center" : ""}`}>
          <a
            href={mailtoHref}
            data-hand="email"
            className="inline-block bg-[linear-gradient(var(--color-ember),var(--color-ember))] bg-[length:0%_0.08em] bg-left-bottom bg-no-repeat transition-[background-size] duration-700 data-pointed:bg-[length:100%_0.08em] text-[clamp(1.5rem,5.8vw,4.75rem)] leading-tight font-bold tracking-tighter wrap-anywhere decoration-ember decoration-[0.08em] underline-offset-[0.14em] hover:underline focus-visible:underline"
          >
            {mailbox}
            <wbr />@{domain}
          </a>
        </p>

        {animated && <div data-hand="landing" aria-hidden="true" className="h-52 sm:h-60" />}

        <div className={`flex flex-wrap items-center gap-x-8 gap-y-4 ${animated ? "justify-center" : "mt-8"}`}>
          <a
            href={gmailHref}
            target="_blank"
            rel="noopener noreferrer"
            data-press="3"
            data-hand="button"
            className="pixel-corners inline-flex min-h-13 items-center bg-ember px-8 text-base font-bold text-ink transition-[filter,transform] duration-200 [--px:3px] hover:brightness-110 active:translate-y-px focus-visible:-outline-offset-4 focus-visible:outline-ink sm:text-lg"
          >
            Write in Gmail
          </a>
          <button
            ref={copyRef}
            data-hand="button"
            data-react="copy"
            type="button"
            onClick={copyEmail}
            className="min-h-12 cursor-pointer font-semibold text-sand/90 underline decoration-ember decoration-2 underline-offset-8 transition-colors duration-200 hover:text-sand"
          >
            <span aria-live="polite">{COPY_LABELS[copy]}</span>
          </button>
          <ul className={`flex gap-8 ${animated ? "" : "md:ml-auto"}`}>
            {contactLinks.map(({ label, href }) => (
              <li key={label}>
                <a
                  href={href}
                  data-hand="button"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-12 items-center font-semibold text-sand/85 underline decoration-sand/35 decoration-2 underline-offset-8 transition-colors duration-200 hover:text-sand hover:decoration-ember"
                >
                  {label}
                </a>
              </li>
            ))}
          </ul>
        </div>

        <p className={`mt-10 text-sm text-sand/60 ${animated ? "text-center" : ""}`}>
          © {profile.year} {profile.name}.
        </p>
      </div>

      <p aria-hidden="true" className="mt-6 text-center text-[18vw] leading-[0.84] font-bold tracking-[-0.065em] text-sand/90 select-none">
        <span className="block">{profile.firstName}</span>
        <span className="block">{profile.lastName}</span>
      </p>
    </footer>
  )
}
