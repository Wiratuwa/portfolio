import AboutSection from "@/components/sections/about-section"
import ContactSection from "@/components/sections/contact-section"
import ExperienceSection from "@/components/sections/experience-section"
import HeroSection from "@/components/sections/hero-section"
import MarqueeStrip from "@/components/sections/marquee-strip"
import ProjectsSection from "@/components/sections/projects-section"
import SiteChrome from "@/components/sections/site-chrome"
import SkillsSection from "@/components/sections/skills-section"
import AiSection from "@/components/sections/story/ai-section"
import HandStory from "@/components/sections/story/hand-story"

export default function App() {
  return (
    <>
      <SiteChrome />
      <HeroSection />
      <MarqueeStrip />
      <main>
        <ProjectsSection />
        <AboutSection />
        <ExperienceSection />
        <SkillsSection />
        <AiSection />
      </main>
      <ContactSection />
      <HandStory />
    </>
  )
}
