import { useEffect, useRef, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { ArrowUpRight } from 'lucide-react'
import { registerTool } from '@/lib/agent'
import { SERVICE_IDS } from '@/lib/agentPlan'

/* Same order as SERVICE_IDS, which is how the agent finds a row */
const SERVICES = [
  { number: '01', title: 'Full Stack Development', tags: ['React', 'Node.js', 'MongoDB'], thumb: '/images/fullstack_cover-1200.webp', objectPosition: 'left center' },
  { number: '02', title: 'UI / UX Design', tags: ['Figma', 'Framer Motion', 'Tailwind'], thumb: '/work/uxfolio.webp', objectPosition: 'center top' },
  { number: '03', title: 'AI Integration', tags: ['Groq', 'OpenAI', 'LLM'], thumb: '/work/haqooqi-900.webp', objectPosition: 'center center' },
  { number: '04', title: 'Backend & API Engineering', tags: ['Express.js', 'JWT', 'Supabase'], thumb: '/images/backend_engineering-1200.webp', objectPosition: 'center center' },
  { number: '05', title: 'Performance & Optimization', tags: ['Vite', 'Lighthouse', 'Web Vitals'], thumb: '/images/performance_optimization-1200.webp', objectPosition: 'center center' },
]
const EASE = [0.16, 1, 0.3, 1] as const
const ACCENT = '#D42A00' // the site's orange-red, dark enough to read on white

export default function ServicesSection() {
  const [hovered, setHovered] = useState<number | null>(null)
  const [scrolled, setScrolled] = useState(0)
  const sectionRef = useRef<HTMLElement>(null)
  const rows = useRef<(HTMLLIElement | null)[]>([])
  const active = hovered ?? scrolled

  /* The row nearest the middle of the screen is lit, unless the pointer is on another one */
  useEffect(() => {
    const section = sectionRef.current
    if (!section) return
    const update = () => {
      const mid = window.innerHeight / 2
      let best = 0
      let bestDist = Infinity
      rows.current.forEach((el, i) => {
        if (!el) return
        const r = el.getBoundingClientRect()
        const d = Math.abs(r.top + r.height / 2 - mid)
        if (d < bestDist) {
          bestDist = d
          best = i
        }
      })
      setScrolled(best)
    }
    /* Only listen while the section is on screen, and have every picture ready before the first swap */
    let warmed = false
    const near = new IntersectionObserver(([e]) => {
      window.removeEventListener('scroll', update)
      if (!e.isIntersecting) return
      window.addEventListener('scroll', update, { passive: true })
      update()
      if (warmed) return
      warmed = true
      SERVICES.forEach((s) => {
        const img = new Image()
        img.src = s.thumb
        img.decode().catch(() => {})
      })
    }, { rootMargin: '50% 0px' })
    near.observe(section)
    return () => {
      near.disconnect()
      window.removeEventListener('scroll', update)
    }
  }, [])

  useEffect(
    () =>
      registerTool('show_service', async (step, ctx) => {
        const row = rows.current[SERVICE_IDS.indexOf(step.service)]
        if (!row) return
        const r = row.getBoundingClientRect()
        await ctx.scrollTo(r.top + window.scrollY - (window.innerHeight - r.height) / 2)
        await ctx.point(row.querySelector('h3'))
        await ctx.sleep(700)
      }),
    [],
  )

  return (
    <section id="services" ref={sectionRef} className="relative bg-white text-[#0a0a0a]" style={{ padding: 'clamp(5rem,10vw,8rem) 0' }}>
      <div className="max-w-7xl mx-auto px-6">
        <h2 className="font-heading font-black leading-none mb-12 md:mb-16" style={{ fontSize: 'clamp(2.8rem, 7vw, 5.5rem)', letterSpacing: '-0.03em' }}>
          SERVICES
        </h2>

        <div className="flex gap-12 items-start">
          <ul className="flex-1 min-w-0">
            {SERVICES.map((s, i) => {
              const on = active === i
              return (
                <li
                  key={s.number}
                  ref={(el) => {
                    rows.current[i] = el
                  }}
                  onPointerEnter={(e) => e.pointerType === 'mouse' && setHovered(i)}
                  onPointerLeave={() => setHovered(null)}
                  className="relative border-b border-black/10 py-7 md:py-8"
                >
                  {/* A line draws itself under the lit row */}
                  <motion.span aria-hidden className="absolute left-0 right-0 -bottom-px h-[2px] origin-left bg-gradient-accent" initial={false} animate={{ scaleX: on ? 1 : 0 }} transition={{ duration: 0.7, ease: EASE }} />
                  <div className="flex items-baseline gap-4 md:gap-6">
                    <motion.span className="shrink-0 font-subheading text-base" initial={false} animate={{ color: on ? ACCENT : 'rgba(10,10,10,0.6)' }}>
                      {s.number}
                    </motion.span>
                    <motion.h3
                      className="flex-1 font-heading"
                      style={{ fontSize: 'clamp(1.8rem, 3.2vw, 2.9rem)', fontWeight: 900, letterSpacing: '-0.02em', lineHeight: 1.02, originX: 0 }}
                      initial={false}
                      animate={{ color: on ? ACCENT : 'rgba(10,10,10,0.62)', x: on ? 8 : 0 }}
                      transition={{ duration: 0.45, ease: EASE }}
                    >
                      {s.title}
                    </motion.h3>
                    <motion.span aria-hidden className="shrink-0 self-center" style={{ color: ACCENT }} initial={false} animate={{ opacity: on ? 1 : 0, rotate: on ? 0 : -45 }} transition={{ duration: 0.3 }}>
                      <ArrowUpRight size={30} strokeWidth={2.6} />
                    </motion.span>
                  </div>
                  <p className="mt-3 pl-8 md:pl-11 font-subheading text-base text-black/65">{s.tags.join(', ')}</p>
                  {/* Phones have no room for the side panel, so each row carries its own picture */}
                  <img src={s.thumb} alt="" loading="lazy" decoding="async" className="lg:hidden mt-5 w-full aspect-[16/10] rounded-2xl object-cover" style={{ objectPosition: s.objectPosition }} />
                </li>
              )
            })}
          </ul>

          <div className="hidden lg:block shrink-0 w-[min(40vw,540px)] sticky top-[30vh]" aria-hidden>
            <div className="relative aspect-[16/10]">
              <AnimatePresence initial={false}>
                <motion.div
                  key={active}
                  className="absolute inset-0 overflow-hidden rounded-[1.75rem] shadow-[0_30px_60px_-20px_rgba(0,0,0,0.35)]"
                  initial={{ clipPath: 'inset(100% 0% 0% 0% round 28px)', rotate: -5 }}
                  animate={{ clipPath: 'inset(0% 0% 0% 0% round 28px)', rotate: -2 }}
                  exit={{ opacity: 0, transition: { delay: 0.5, duration: 0.2 } }}
                  transition={{ duration: 0.7, ease: [0.76, 0, 0.24, 1] }}
                >
                  <motion.img
                    src={SERVICES[active].thumb}
                    alt=""
                    className="h-full w-full object-cover"
                    style={{ objectPosition: SERVICES[active].objectPosition }}
                    initial={{ scale: 1.3 }}
                    animate={{ scale: 1 }}
                    transition={{ duration: 1.1, ease: EASE }}
                  />
                </motion.div>
              </AnimatePresence>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
