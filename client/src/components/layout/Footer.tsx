import { useEffect, useRef, useState } from 'react'
import { motion, AnimatePresence, useInView, useMotionValue, useReducedMotion, useSpring, type Variants } from 'framer-motion'
import { ArrowUp } from 'lucide-react'
import ReactiveLetters from '@/components/ui/ReactiveLetters'
import { LogoMark } from '@/components/ui/Logo'
import { GithubIcon } from '@/components/ui/SocialIcons'
import { useFitText } from '@/hooks/useFitText'
import { useLive } from '@/hooks/useLive'
import { scrollToTarget } from '@/lib/scroll'
import { PROJECTS } from '@/lib/projects'
import { NAV_ITEMS, SOCIAL_LINKS } from '@/utils/constants'
import { SOCIALS } from '@/utils/socials'

const LINKS = [...SOCIALS, { label: 'GitHub', href: SOCIAL_LINKS.github, Icon: GithubIcon, color: '#24292F', external: true }]
const EASE = [0.16, 1, 0.3, 1] as const
const clock = () => new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Karachi', hour: 'numeric', minute: '2-digit', hour12: true }).format(new Date())

const columns: Variants = { hidden: {}, show: { transition: { staggerChildren: 0.1 } } }
const column: Variants = { hidden: {}, show: { transition: { staggerChildren: 0.05 } } }
const pop: Variants = { hidden: { scale: 0, y: 24 }, show: { scale: 1, y: 0, transition: { type: 'spring', stiffness: 260, damping: 16 } } }
const rise: Variants = { hidden: { y: '110%' }, show: { y: '0%', transition: { duration: 0.9, ease: EASE } } }

/* One line of text that comes up from behind its own edge */
function Line({ children, className = '' }: { children: React.ReactNode; className?: string }) {
  return (
    <span className={`block overflow-hidden ${className}`}>
      <motion.span className="block" variants={rise}>
        {children}
      </motion.span>
    </span>
  )
}

export default function Footer() {
  const reduced = useReducedMotion() ?? false
  /* The footer waits under the page on large screens, so "in view" is judged
     by a marker at the end of the page instead of by the footer itself */
  const footRef = useRef<HTMLElement>(null)
  const markRef = useRef<HTMLDivElement>(null)
  const boxRef = useRef<HTMLDivElement>(null)
  const wordRef = useRef<HTMLSpanElement>(null)
  /* The tall top margin counts a marker that is already above the screen, so jumping straight to the end works too */
  const uncovered = useInView(markRef, { once: true, margin: '100000px 0px -22% 0px' })
  const nameSeen = useInView(boxRef, { once: true, amount: 0.3 })
  const [urdu, setUrdu] = useState(false)
  const [time, setTime] = useState(clock)
  useFitText(boxRef, wordRef)
  useLive(footRef, markRef, '100000px 0px 10% 0px')

  /* The same red light as the hero, swinging after the pointer */
  const gx = useSpring(useMotionValue(0), { stiffness: 45, damping: 18 })
  const gy = useSpring(useMotionValue(0), { stiffness: 45, damping: 18 })

  useEffect(() => {
    const id = window.setInterval(() => setTime(clock()), 10000)
    return () => window.clearInterval(id)
  }, [])

  const link = 'draw inline-block py-1.5 text-white/75 hover:text-white transition-colors'
  const heading = 'font-heading text-lg font-bold text-white'

  return (
    <>
      <div ref={markRef} aria-hidden className="h-px -mt-px" />
      <footer
        ref={footRef}
        className="footer-under relative overflow-hidden bg-primary font-body text-white pt-16 md:pt-24"
        onPointerMove={(e) => {
          if (reduced || e.pointerType !== 'mouse') return
          const r = e.currentTarget.getBoundingClientRect()
          gx.set(e.clientX - r.left - r.width / 2)
          gy.set((e.clientY - r.top - r.height * 0.72) * 0.6)
        }}
      >
        <motion.div aria-hidden className="absolute inset-0 pointer-events-none" style={{ x: gx, y: gy }}>
          <div className="footer-glow absolute" />
        </motion.div>
        <div aria-hidden className="hero-grain absolute -inset-[4%] pointer-events-none" />

        <motion.div
          className="gutter relative grid gap-x-8 gap-y-12 sm:grid-cols-2 lg:grid-cols-[1.7fr_1fr_1fr_1fr]"
          variants={columns}
          initial={reduced ? 'show' : 'hidden'}
          animate={uncovered || reduced ? 'show' : 'hidden'}
        >
          <motion.div variants={column} className="sm:col-span-2 lg:col-span-1">
            <a href="#hero" onClick={(e) => { e.preventDefault(); scrollToTarget('#hero') }} className="group inline-flex items-center gap-4" aria-label="Sharjeel Pawar, back to top">
              <motion.span
                className="block"
                variants={{ hidden: { scale: 0, rotate: -90 }, show: { scale: 1, rotate: 0, transition: { type: 'spring', stiffness: 160, damping: 13 } } }}
              >
                <span className="block transition-transform duration-500 group-hover:-rotate-12"><LogoMark size={68} /></span>
              </motion.span>
              <span className="font-brico text-3xl font-extrabold leading-[1] tracking-[-0.045em]">
                <Line className="pb-[0.1em]">Sharjeel</Line>{' '}
                <Line className="-mt-[0.1em] pb-[0.1em]">Pawar</Line>
              </span>
            </a>
            <Line className="mt-6 text-lg text-white/75">It’s {time} here in Gujranwala.</Line>
          </motion.div>

          <motion.nav variants={column} aria-label="Footer">
            <h2 className={heading}><Line>On this page</Line></h2>
            <ul className="mt-2">
              {NAV_ITEMS.map((n) => (
                <li key={n.href}><Line><a className={link} href={n.href} onClick={(e) => { e.preventDefault(); scrollToTarget(n.href) }}>{n.label}</a></Line></li>
              ))}
            </ul>
          </motion.nav>
          <motion.div variants={column}>
            <h2 className={heading}><Line>Projects</Line></h2>
            <ul className="mt-2">
              {PROJECTS.map((p) => (
                <li key={p.id}><Line><a className={link} href={p.url} target="_blank" rel="noopener noreferrer">{p.name}</a></Line></li>
              ))}
            </ul>
          </motion.div>
          <motion.div variants={column}>
            <h2 className={heading}><Line>Say hello</Line></h2>
            <ul className="mt-2">
              {LINKS.map(({ label, href, Icon, external }) => (
                <li key={label}>
                  <Line>
                    <a className="group inline-flex items-center gap-2.5 py-1.5 text-white/75 hover:text-white transition-colors" href={href} target={external ? '_blank' : undefined} rel={external ? 'noopener noreferrer' : undefined}>
                      <Icon size={17} />
                      <span className="transition-transform duration-300 group-hover:translate-x-1">{label}</span>
                    </a>
                  </Line>
                </li>
              ))}
            </ul>
          </motion.div>
        </motion.div>

        {/* The name, in both the ways I write it. Press it to switch. */}
        <div className="gutter relative mt-10 md:mt-12">
          <button
            type="button"
            onClick={() => setUrdu(!urdu)}
            aria-label={urdu ? 'Sharjeel. Show my name in English' : 'Sharjeel. Show my name in Urdu'}
            className="relative block w-full text-left text-white"
          >
            <div ref={boxRef} className="overflow-hidden">
              <motion.span
                className="display inline-block"
                style={{ lineHeight: 0.86, letterSpacing: '-0.06em' }}
                animate={{ y: urdu ? '-110%' : '0%' }}
                transition={{ duration: 0.7, ease: [0.76, 0, 0.24, 1] }}
              >
                <span ref={wordRef} className="inline-block whitespace-nowrap pb-[0.09em]"><ReactiveLetters text="Sharjeel" show={uncovered && nameSeen} glow /></span>
              </motion.span>
            </div>
            <AnimatePresence>
              {urdu && (
                <motion.span
                  lang="ur"
                  dir="rtl"
                  className="font-urdu absolute inset-0 grid place-items-center text-[11vw] leading-none"
                  initial={{ y: '60%', opacity: 0 }}
                  animate={{ y: '-16%', opacity: 1 }}
                  exit={{ y: '60%', opacity: 0 }}
                  transition={{ duration: 0.7, ease: [0.76, 0, 0.24, 1] }}
                >
                  شرجیل
                </motion.span>
              )}
            </AnimatePresence>
          </button>
        </div>

        <div className="gutter relative flex flex-col items-start gap-4 pr-24 md:pr-32 pb-6 pt-4 text-base text-white/75 lg:flex-row lg:items-center lg:justify-between">
          <p className="order-2 lg:order-none">© {new Date().getFullYear()} Sharjeel Ahmed Pawar. Designed and built by me.</p>
          <motion.ul
            className="order-1 flex flex-wrap gap-2.5 lg:order-none"
            variants={{ hidden: {}, show: { transition: { staggerChildren: 0.07, delayChildren: 0.5 } } }}
            initial={reduced ? 'show' : 'hidden'}
            animate={(uncovered && nameSeen) || reduced ? 'show' : 'hidden'}
          >
            {LINKS.map(({ label, href, Icon, color, external }) => (
              <motion.li key={label} variants={pop}>
                <a
                  href={href}
                  target={external ? '_blank' : undefined}
                  rel={external ? 'noopener noreferrer' : undefined}
                  aria-label={label}
                  title={label}
                  className="grid h-11 w-11 place-items-center rounded-xl border border-white/20 bg-black/30 text-white transition duration-300 hover:-translate-y-1 hover:border-transparent hover:bg-[var(--brand)] focus-visible:bg-[var(--brand)]"
                  style={{ ['--brand' as string]: color }}
                >
                  <Icon size={20} />
                </a>
              </motion.li>
            ))}
          </motion.ul>
          <button type="button" onClick={() => scrollToTarget(0)} className="order-3 lg:order-none group inline-flex min-h-[2.75rem] items-center gap-2 font-semibold text-white">
            <span className="draw">Back to top</span> <ArrowUp size={18} className="transition-transform duration-300 group-hover:-translate-y-1" />
          </button>
        </div>
      </footer>
    </>
  )
}
