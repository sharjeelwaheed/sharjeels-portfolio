import { useEffect, useRef, useState } from 'react'
import {
  motion,
  AnimatePresence,
  useMotionValue,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
  type MotionValue,
} from 'framer-motion'
import { ArrowRight } from 'lucide-react'
import MagneticButton from '@/components/ui/MagneticButton'
import { useLive } from '@/hooks/useLive'
import { useRetry } from '@/hooks/useRetry'
import { heroPhotoIn, heroPhotoSharp, heroSettled } from '@/lib/pictures'
import { SOCIALS } from '@/utils/socials'
import { scrollToTarget } from '@/lib/scroll'
import portrait from '@/assets/images/sharjeel-portrait.webp'
import portraitSmall from '@/assets/images/sharjeel-portrait-1440.webp'
import cutout from '@/assets/images/sharjeel-portrait-cutout.webp'
import cutoutSmall from '@/assets/images/sharjeel-portrait-cutout-1440.webp'

const NAME = ['Sharjeel', 'Pawar']
const PHOTO_ASPECT = 2880 / 1616
const PHOTO_SIZES = '(min-width: 1024px) 136vh, (min-width: 768px) 150vw, 205vw'
const EASE = [0.16, 1, 0.3, 1] as const
/* Blurring a photo this size while it moves is too much for most phones */
const SMALL = window.matchMedia('(max-width: 767px)').matches
/* The backdrop: soft oval edges plus a top fade, so the photo has no visible border */
const BACKDROP_MASK =
  'radial-gradient(ellipse 50% 62% at 50% 50%, #000 52%, transparent 100%), linear-gradient(to bottom, transparent 0%, #000 22%)'
/* The cut-out keeps his hair clear and only eases away where the photo itself ends */
const CUTOUT_MASK =
  'linear-gradient(to right, transparent 0%, #000 22%, #000 78%, transparent 100%), linear-gradient(to bottom, transparent 0%, rgba(0,0,0,0.1) 1.8%, rgba(0,0,0,0.5) 4.5%, rgba(0,0,0,0.9) 7.2%, #000 9%)'

const ROLES: [string, string][] = [
  ['Full-Stack', 'Developer'],
  ['UI/UX', 'Designer'],
  ['AI App', 'Builder'],
]

/* ─────────────────────────────────────────────────────────────
   The giant name: two stacked words on phones and tablets, one line on wider screens.
   It sits between the photo's background and the cut-out of Sharjeel,
   so it reads as standing behind him. Each letter rises out of its own
   mask, then a colour ripple travels through the letters (CSS).
───────────────────────────────────────────────────────────── */
function Name({ ready = true, still = false }: { ready?: boolean; still?: boolean }) {
  let k = 0
  return (
    <span
      className="inline-flex flex-col lg:flex-row lg:gap-[0.22em] whitespace-nowrap"
      style={{
        fontFamily: "'Bricolage Grotesque', sans-serif",
        fontWeight: 800,
        lineHeight: 0.86,
        letterSpacing: '-0.05em',
        fontSize: 'var(--name-size, 12vw)',
        color: '#ffffff',
      }}
    >
      {NAME.map((word) => (
        <span key={word} className="inline-flex">
          {Array.from(word).map((ch) => {
            const i = k++
            return (
              <span key={i} className="hero-mask">
                <motion.span
                  className={`inline-block ${still ? '' : 'hero-ripple-solid'}`}
                  style={{ animationDelay: `${2.4 + i * 0.07}s` }}
                  initial={still ? false : { y: '110%', rotate: 6 }}
                  animate={ready ? { y: '0%', rotate: 0 } : {}}
                  transition={{ delay: 0.25 + i * 0.045, duration: 1.1, ease: EASE }}
                >
                  {ch}
                </motion.span>
              </span>
            )
          })}
        </span>
      ))}
    </span>
  )
}

/* One portrait layer. The background photo and the cut-out use identical
   size and motion so they stay perfectly aligned. */
function PhotoLayer({
  src,
  small,
  mask,
  alt,
  x,
  y,
  ready,
  reduced,
  priority = false,
}: {
  src: string
  small: string
  mask: string
  alt: string
  x: MotionValue<number>
  y: MotionValue<number>
  ready: boolean
  reduced: boolean
  priority?: boolean
}) {
  const { attempt, failed, at } = useRetry()
  const [loaded, setLoaded] = useState(false)
  /* The lighter copy comes first, so his photo is up early on a slow line. The sharp one takes
     its place once it is fully in, which on a normal line happens behind the loader. */
  const [sharp, setSharp] = useState(false)
  const both = `${small} 1440w, ${src} 2880w`
  const onLoad = () => {
    if (loaded) return
    setLoaded(true)
    heroPhotoIn()
    const next = new Image()
    next.sizes = PHOTO_SIZES
    next.srcset = both
    next
      .decode()
      .then(() => setSharp(true), () => {})
      .finally(heroPhotoSharp)
  }
  const onError = () => {
    setLoaded(false)
    setSharp(false)
    failed()
  }
  /* Both layers appear together: the photo without its cut-out would leave the name across his face */
  const [settled, setSettled] = useState(false)
  useEffect(() => {
    let here = true
    heroSettled.then(() => here && setSettled(true))
    return () => {
      here = false
    }
  }, [])

  return (
    <div
      aria-hidden={alt ? undefined : true}
      className="absolute left-1/2 bottom-0 -translate-x-1/2 pointer-events-none hero-photo"
      style={{ aspectRatio: String(PHOTO_ASPECT) }}
    >
      <motion.div
        className="w-full h-full"
        style={{ x, y }}
        initial={reduced ? false : SMALL ? { opacity: 0, scale: 1.08 } : { opacity: 0, scale: 1.08, filter: 'blur(12px)' }}
        animate={!ready || !settled || !loaded ? {} : SMALL ? { opacity: 1, scale: 1 } : { opacity: 1, scale: 1, filter: 'blur(0px)', transitionEnd: { filter: 'none' } }}
        transition={{ delay: 0.3, duration: 1.6, ease: EASE }}
      >
        <img
          key={attempt}
          src={at(small)}
          srcSet={sharp ? both : undefined}
          sizes={PHOTO_SIZES}
          onLoad={onLoad}
          onError={onError}
          alt={alt}
          className="w-full h-full object-cover"
          decoding="sync"
          fetchPriority={priority ? 'high' : 'auto'}
          style={{ opacity: loaded ? 1 : 0, WebkitMaskImage: mask, maskImage: mask, WebkitMaskComposite: 'source-in', maskComposite: 'intersect' }}
        />
      </motion.div>
    </div>
  )
}

/* Swaps on a timer. It keeps its own state so the rest of the hero never re-renders for it. */
function RoleLine({ run }: { run: boolean }) {
  const [role, setRole] = useState(0)
  useEffect(() => {
    if (!run) return
    const id = window.setInterval(() => setRole((r) => (r + 1) % ROLES.length), 2800)
    return () => window.clearInterval(id)
  }, [run])
  const [roleA, roleB] = ROLES[role]
  return (
    <div className="overflow-hidden" style={{ paddingBottom: '0.12em' }}>
      <AnimatePresence mode="wait" initial={false}>
        <motion.p
          key={role}
          className="font-bold text-white"
          style={{ fontFamily: "'Bricolage Grotesque', sans-serif", fontSize: 'clamp(1.4rem, 3vw, 2.8rem)', lineHeight: 1, letterSpacing: '-0.04em' }}
          initial={{ y: '110%' }}
          animate={{ y: '0%' }}
          exit={{ y: '-110%' }}
          transition={{ duration: 0.55, ease: [0.76, 0, 0.24, 1] }}
        >
          {roleA} <span className="gradient-text">{roleB}</span>
        </motion.p>
      </AnimatePresence>
    </div>
  )
}

export default function HeroSection({ ready = true }: { ready?: boolean }) {
  const reduced = useReducedMotion() ?? false
  const sectionRef = useRef<HTMLElement>(null)
  const measureRef = useRef<HTMLDivElement>(null)
  useLive(sectionRef)

  /* Scroll parallax */
  const { scrollY } = useScroll()
  const scrollPhotoY = useTransform(scrollY, [0, 700], [0, 90])
  const scrollNameY = useTransform(scrollY, [0, 700], [0, -60])

  /* Mouse parallax: name and photo drift in opposite directions for depth */
  const mx = useMotionValue(0)
  const my = useMotionValue(0)
  const sx = useSpring(mx, { stiffness: 60, damping: 20 })
  const sy = useSpring(my, { stiffness: 60, damping: 20 })
  const nameX = useTransform(sx, (v) => v * -18)
  const nameY = useTransform([scrollNameY, sy], ([a, b]: number[]) => a + b * -8)
  const photoX = useTransform(sx, (v) => v * 12)
  const photoY = useTransform([scrollPhotoY, sy], ([a, b]: number[]) => a + b * 8)
  /* A studio light behind him that swings with the pointer */
  const lightX = useTransform(sx, (v) => `${v * 26}vw`)
  const lightY = useTransform(sy, (v) => `${v * 14}vh`)

  useEffect(() => {
    const section = sectionRef.current
    if (!section || reduced) return
    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') return
      mx.set((e.clientX / window.innerWidth) * 2 - 1)
      my.set((e.clientY / window.innerHeight) * 2 - 1)
    }
    const onLeave = () => {
      mx.set(0)
      my.set(0)
    }
    section.addEventListener('pointermove', onMove)
    section.addEventListener('pointerleave', onLeave)
    return () => {
      section.removeEventListener('pointermove', onMove)
      section.removeEventListener('pointerleave', onLeave)
    }
  }, [mx, my, reduced])

  /* Fit the name edge to edge: measure it at 100px, then scale to the free width */
  useEffect(() => {
    const section = sectionRef.current
    const probe = measureRef.current
    if (!section || !probe) return
    const fit = () => {
      const pad = window.innerWidth >= 768 ? 48 : 16
      const avail = section.clientWidth - pad * 2
      const w = probe.scrollWidth || 1
      section.style.setProperty('--name-size', `${(avail / w) * 100}px`)
    }
    fit()
    document.fonts?.ready.then(fit)
    window.addEventListener('resize', fit)
    return () => window.removeEventListener('resize', fit)
  }, [])

  return (
    <section id="hero" ref={sectionRef} className="relative h-[100svh] min-h-[620px] overflow-hidden bg-primary">
      {/* Hidden probe at 100px used to fit the name */}
      <div ref={measureRef} aria-hidden className="absolute invisible pointer-events-none" style={{ ['--name-size' as string]: '100px', left: 0, top: 0 }}>
        <Name still />
      </div>

      {/* Ambient glow behind the portrait, slowly breathing */}
      <div
        aria-hidden
        className="hero-glow absolute inset-0 pointer-events-none"
        style={{ background: 'radial-gradient(ellipse 55% 50% at 50% 55%, rgba(214,16,52,0.20), transparent 70%)' }}
      />

      {/* ── Layer 1: full portrait with its red background ── */}
      <PhotoLayer src={portrait} small={portraitSmall} mask={BACKDROP_MASK} alt="Sharjeel Ahmed Pawar" x={photoX} y={photoY} ready={ready} reduced={reduced} priority />

      {/* ── The backlight: falls on the backdrop and the name's surroundings, never on his face ── */}
      <motion.div aria-hidden className="absolute inset-0 pointer-events-none mix-blend-screen" style={{ x: lightX, y: lightY }}>
        <div className="hero-light absolute" />
      </motion.div>

      {/* ── Layer 2: the name, in front of the background ── */}
      <motion.h1
        className="absolute inset-x-0 px-4 md:px-12 flex justify-center hero-name"
        style={{ x: nameX, y: nameY }}
        aria-label="Sharjeel Pawar"
      >
        <div className="-translate-y-1/2">
          <Name ready={ready} still={reduced} />
        </div>
      </motion.h1>

      {/* ── Layer 3: the cut-out of Sharjeel, in front of the name ── */}
      <PhotoLayer src={cutout} small={cutoutSmall} mask={CUTOUT_MASK} alt="" x={photoX} y={photoY} ready={ready} reduced={reduced} />

      {/* Fine film grain: hides softness in the photo and adds texture */}
      <div aria-hidden className="hero-grain absolute -inset-[4%] pointer-events-none" />

      {/* Fade into the next section */}
      <div aria-hidden className="absolute inset-x-0 bottom-0 h-[42%] lg:h-24 pointer-events-none" style={{ background: 'linear-gradient(to bottom, transparent, #0B0B0B)' }} />

      {/* ── Bottom-left: socials ── */}
      <motion.ul
        className="absolute left-4 md:left-12 bottom-5 md:bottom-9 flex flex-col gap-0.5"
        initial="hidden"
        animate={ready ? 'show' : 'hidden'}
        variants={{ show: { transition: { staggerChildren: 0.09, delayChildren: 1.2 } } }}
      >
        {SOCIALS.map(({ label, href, Icon, color, external }) => (
          <motion.li
            key={label}
            variants={{ hidden: { opacity: 0, x: -18 }, show: { opacity: 1, x: 0, transition: { duration: 0.6, ease: EASE } } }}
          >
            <a
              href={href}
              target={external ? '_blank' : undefined}
              rel={external ? 'noopener noreferrer' : undefined}
              className="group flex items-center gap-2.5 py-1 text-sm md:text-base text-white/70 hover:text-white transition-colors"
              style={{ fontFamily: "'Outfit', sans-serif", ['--brand' as string]: color }}
            >
              <span className="transition-colors group-hover:text-[var(--brand)]">
                <Icon size={16} />
              </span>
              <span className="transition-transform duration-300 group-hover:translate-x-1">{label}</span>
            </a>
          </motion.li>
        ))}
      </motion.ul>

      {/* ── Bottom-right: rotating role + CTA (right padding leaves room for the chat launcher) ── */}
      <motion.div
        className="absolute right-4 md:right-28 bottom-24 md:bottom-10 flex flex-col items-end gap-3 text-right"
        initial={{ opacity: 0, y: 14 }}
        animate={ready ? { opacity: 1, y: 0 } : {}}
        transition={{ delay: 1.3, duration: 0.6 }}
      >
        <RoleLine run={ready && !reduced} />
        <MagneticButton>
          <button
            onClick={() => scrollToTarget('#projects')}
            className="group flex items-center gap-2 px-5 py-2.5 rounded-full font-body font-medium text-white text-xs md:text-sm"
            style={{ background: 'linear-gradient(135deg, #FF4D00, #FF2D55)' }}
          >
            View Projects <ArrowRight size={14} className="transition-transform duration-300 group-hover:translate-x-1" />
          </button>
        </MagneticButton>
      </motion.div>
    </section>
  )
}
