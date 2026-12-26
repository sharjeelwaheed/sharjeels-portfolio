import { useCallback, useState } from 'react'
import LoadingScreen from '@/components/ui/LoadingScreen'
import Navbar from '@/components/layout/Navbar'
import Footer from '@/components/layout/Footer'
import HeroSection from '@/components/sections/HeroSection'
import AboutSection from '@/components/sections/AboutSection'
import ServicesSection from '@/components/sections/ServicesSection'
import WorkSection from '@/components/sections/WorkSection'
import SkillsSection from '@/components/sections/SkillsSection'
import ContactSection from '@/components/sections/ContactSection'
import AgentDock from '@/components/ui/AgentDock'
import AgentCursor from '@/components/ui/AgentCursor'

export default function HomePage() {
  /* The loader plays once per visit, and not at all for people who asked for less motion */
  const [skip] = useState(() => !!sessionStorage.getItem('visited') || window.matchMedia('(prefers-reduced-motion: reduce)').matches)
  const [ready, setReady] = useState(skip)
  const onLoaded = useCallback(() => setReady(true), [])

  return (
    <div className="site">
      {!skip && <LoadingScreen onComplete={onLoaded} />}
      <a href="#about" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[10000] focus:rounded-full focus:bg-white focus:px-5 focus:py-3 focus:text-ink">Skip to content</a>
      <Navbar />
      <main className="relative z-10">
        <HeroSection ready={ready} />
        <AboutSection />
        <ServicesSection />
        <WorkSection />
        <SkillsSection />
        <ContactSection />
      </main>
      <Footer />
      <AgentCursor />
      <AgentDock />
    </div>
  )
}
