import {
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent as ReactKeyboardEvent,
  type MouseEvent as ReactMouseEvent,
  type PointerEvent as ReactPointerEvent,
} from 'react'
import { motion, AnimatePresence, cubicBezier, useReducedMotion } from 'framer-motion'
import { ArrowUpRight, ArrowLeft, ArrowRight } from 'lucide-react'
import { ringScene, reelPose, wrapAngle } from '@/lib/reelRing'
import { PROJECTS as projects, type Project } from '@/lib/projects'
import { registerTool } from '@/lib/agent'

/* ─────────────────────────────────────────────────────────────
   Ring carousel
   A loader deals the covers into a small tilted ring while a big
   counter tracks real image loading. Then the ring opens up around
   the camera into a panorama. Scroll, drag, the arrows or the keyboard
   turn it; every card opens its project. N×3 cards keep the ring full.
───────────────────────────────────────────────────────────── */

const N = projects.length
const SLOTS = N * (N < 4 ? 4 : 3)
const STEP = 360 / SLOTS
const CW = 640 // card size before scaling, 16:10 like the screenshots (rastered sharp)
const CH = 400
const FORM_MS = 2600
const PAUSE_MS = 350
const EXPAND_MS = 2100
const LEAD = 0.1 // share of the pinned scroll spent on the entrance
const expandEase = cubicBezier(0.5, 0, 0.15, 1)

/* Site tokens (dark theme) */
const STAGE_BG = '#F3EEE4' // warm beige
const INK = '#0B0B0B'
const MUTED = 'rgba(11,11,11,0.66)'
/* Zoom on the whole ring (cards + spacing + camera) so cards read bigger without overlapping */
const ZOOM_LOADER = 1.15
const ZOOM_OPEN = 1.2
const ACCENT = '#FF4D00'
const ACCENT_2 = '#FF2D55'
const HEADING_FONT = "'Bricolage Grotesque', sans-serif"

const clamp01 = (v: number) => Math.min(1, Math.max(0, v))
const mod = (a: number, n: number) => ((a % n) + n) % n
/* Scroll progress → ring position (0 … N-1). Linear on purpose: the page scroll is
   already eased by Lenis, so the ring turns in step with it, without pauses or lag. */
function scrollToPos(p: number) {
  return clamp01((p - LEAD) / (1 - LEAD)) * (N - 1)
}

export default function WorkSection() {
  const reduced = useReducedMotion()
  return (
    <section id="projects" className="relative" aria-label="Selected work">
      {reduced ? <ProjectList /> : <WorkRing />}
    </section>
  )
}

/* offset: whole steps from the buttons / drags; eased: that offset, smoothed */
type Control = { offset: number; eased: number; drag: number; dragging: boolean; moved: boolean; pos: number; k0: number; k1: number }

function WorkRing() {
  const wrapRef = useRef<HTMLDivElement>(null)
  const stageRef = useRef<HTMLDivElement>(null)
  const sceneRef = useRef<HTMLDivElement>(null)
  const counterRef = useRef<HTMLSpanElement>(null)
  const barRef = useRef<HTMLDivElement>(null)
  const cardRefs = useRef<(HTMLDivElement | null)[]>([])
  const ctl = useRef<Control>({ offset: 0, eased: 0, drag: 0, dragging: false, moved: false, pos: 0, k0: 1, k1: 1 })
  const [active, setActive] = useState(0)
  const [ready, setReady] = useState(false)
  const readyRef = useRef(false)

  useEffect(() => {
    const wrap = wrapRef.current
    const stage = stageRef.current
    const scene = sceneRef.current
    if (!wrap || !stage || !scene) return
    const cards = cardRefs.current
    const c = ctl.current

    /* k0 keeps the loader ring inside the screen; k1 sizes the panorama */
    /* The stage's own height: a phone's window height changes as its address bar slides away, which would jolt the ring */
    let vh = stage.offsetHeight
    const measure = () => {
      const vw = window.innerWidth
      vh = stage.offsetHeight
      c.k0 = Math.min((vw * 0.8) / 760, vh / 830) * ZOOM_LOADER
      c.k1 = Math.max(vw / 1440, vh / 1100) * ZOOM_OPEN
    }
    measure()
    window.addEventListener('resize', measure)

    /* The counter follows the covers actually arriving */
    const listeners = new AbortController()
    let loaded = 0
    const count = () => {
      loaded++
    }
    cards.forEach((card) => {
      const img = card?.querySelector('img')
      if (!img || img.complete) loaded++
      else {
        img.addEventListener('load', count, { once: true, signal: listeners.signal })
        img.addEventListener('error', count, { once: true, signal: listeners.signal })
      }
    })

    let started = 0
    let formedAt = 0
    let formation = 0
    let last = 0
    let raf = 0
    let visible = false
    let shownActive = -1
    let isReady = false
    let painted = ''
    let paintedScene = ''
    const off = cards.map((card) => card?.style.visibility !== 'visible')
    const faded = cards.map(() => '')

    const frame = (now: number) => {
      raf = 0
      if (!visible) return
      const dt = last ? Math.min(0.05, (now - last) / 1000) : 1 / 60
      last = now

      if (started) {
        const loadedShare = now - started > 6000 ? 1 : loaded / SLOTS
        formation = Math.min(loadedShare, formation + (dt * 1000) / FORM_MS)
        if (formation >= 1 && !formedAt) formedAt = now
      }
      const expansion = formedAt ? expandEase(clamp01((now - formedAt - PAUSE_MS) / EXPAND_MS)) : 0

      const r = wrap.getBoundingClientRect()
      const p = clamp01(-r.top / Math.max(1, r.height - vh))
      /* Scroll drives the ring directly; only button / drag turns get their own easing */
      const goal = c.offset + c.drag
      c.eased += (goal - c.eased) * (1 - Math.exp(-dt * (c.dragging ? 18 : 7)))
      if (Math.abs(goal - c.eased) < 1e-4) c.eased = goal
      c.pos = scrollToPos(p) + c.eased

      /* Skip the DOM entirely while nothing moves */
      const key = `${c.pos.toFixed(4)}|${formation.toFixed(4)}|${expansion.toFixed(4)}|${c.k0}|${c.k1}|${p.toFixed(4)}`
      if (key !== painted) {
        painted = key
        const s = ringScene(expansion, c.k0, c.k1)
        /* Stage-level styles only change during the entrance or a resize */
        const sceneKey = `${expansion}|${c.k0}|${c.k1}`
        if (sceneKey !== paintedScene) {
          paintedScene = sceneKey
          stage.style.perspective = `${s.perspective}px`
          stage.style.setProperty('--loader', String(1 - clamp01(expansion * 2.5)))
          stage.style.setProperty('--ui', String(clamp01((expansion - 0.7) / 0.3)))
          scene.style.transform = `rotateX(${s.tilt}deg) rotateZ(${s.roll}deg)`
        }
        if (barRef.current) barRef.current.style.transform = `scaleX(${p})`
        if (counterRef.current) counterRef.current.textContent = String(Math.floor(formation * 100)).toString()

        cards.forEach((card, j) => {
          if (!card) return
          const pose = reelPose(wrapAngle((c.pos - j) * STEP), formation, s)
          const o = pose.appear * pose.near
          /* Most of the ring is behind the camera: those cards are switched off once and then left alone */
          const hide = o < 0.01
          if (hide !== off[j]) {
            off[j] = hide
            card.style.visibility = hide ? 'hidden' : 'visible'
          }
          if (hide) return
          card.style.transform = `translate3d(${pose.x.toFixed(2)}px,0,${pose.z.toFixed(2)}px) rotateY(${pose.yaw.toFixed(3)}deg) scale(${pose.scale.toFixed(4)})`
          const fade = o.toFixed(3)
          if (fade !== faded[j]) card.style.opacity = faded[j] = fade
        })
      }

      const front = mod(Math.round(c.pos), N)
      if (front !== shownActive) {
        shownActive = front
        setActive(front)
      }
      if (!isReady && expansion > 0.8) {
        isReady = true
        readyRef.current = true
        setReady(true)
      }
      raf = requestAnimationFrame(frame)
    }

    /* Run only while the stage is on screen; start the entrance once it is mostly in view */
    const seen = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting
      last = 0
      if (visible && !raf) raf = requestAnimationFrame(frame)
    })
    const arrive = new IntersectionObserver(
      ([e]) => {
        if (e.isIntersecting && !started) started = performance.now()
      },
      { threshold: 0.6 },
    )
    seen.observe(stage)
    arrive.observe(stage)

    return () => {
      seen.disconnect()
      arrive.disconnect()
      listeners.abort()
      window.removeEventListener('resize', measure)
      cancelAnimationFrame(raf)
    }
  }, [])

  const turn = (steps: number) => {
    ctl.current.offset += steps
  }

  /* Lets the agent (and links elsewhere on the page) bring a project to the front */
  useEffect(
    () =>
      registerTool('show_project', async (step, ctx) => {
        const wrap = wrapRef.current
        const c = ctl.current
        const i = projects.findIndex((x) => x.id === step.project)
        if (!wrap || i < 0) return
        const top = wrap.getBoundingClientRect().top + window.scrollY
        const progress = LEAD + (i / (N - 1)) * (1 - LEAD)
        c.offset = 0
        await ctx.scrollTo(top + progress * (wrap.offsetHeight - (stageRef.current?.offsetHeight ?? window.innerHeight)), 1.8)
        /* The first visit plays the ring's opening; wait for it */
        for (let t = 0; t < 70 && !readyRef.current; t++) await ctx.sleep(100)
        await ctx.point(stageRef.current?.querySelector('[data-open-project]'))
        await ctx.sleep(900)
      }),
    [],
  )

  /* Drag / swipe: horizontal moves turn the ring, vertical ones still scroll the page */
  const onPointerDown = (e: ReactPointerEvent) => {
    if (e.button !== 0) return
    const c = ctl.current
    const x0 = e.clientX
    const perStep = 190 * c.k1
    c.moved = false
    const move = (ev: PointerEvent) => {
      const dx = ev.clientX - x0
      if (!c.moved && Math.abs(dx) > 6) {
        c.moved = true
        c.dragging = true
      }
      if (c.moved) c.drag = -dx / perStep
    }
    const up = () => {
      const d = c.drag
      c.offset += Math.abs(d) < 0.15 ? 0 : Math.sign(d) * Math.max(1, Math.round(Math.abs(d)))
      c.drag = 0
      c.dragging = false
      window.removeEventListener('pointermove', move)
      window.removeEventListener('pointerup', up)
      window.removeEventListener('pointercancel', up)
    }
    window.addEventListener('pointermove', move)
    window.addEventListener('pointerup', up)
    window.addEventListener('pointercancel', up)
  }

  /* Every card opens its project, unless the click ended a drag */
  const onCardClick = (e: ReactMouseEvent) => {
    if (ctl.current.moved) e.preventDefault()
  }

  const onKeyDown = (e: ReactKeyboardEvent) => {
    if (e.key === 'ArrowRight') {
      e.preventDefault()
      turn(1)
    }
    if (e.key === 'ArrowLeft') {
      e.preventDefault()
      turn(-1)
    }
  }

  const p = projects[active]
  const ui = { opacity: 'var(--ui)', pointerEvents: ready ? 'auto' : 'none' } as const

  /* One double-sided face: from outside the loader ring the far side simply shows the mirrored cover */
  const face = (proj: Project) => (
    <a
      href={proj.url}
      target="_blank"
      rel="noopener noreferrer"
      tabIndex={-1}
      aria-hidden
      draggable={false}
      onClick={onCardClick}
      className="group absolute inset-0 overflow-hidden"
      style={{
        borderRadius: 12,
        background: '#E2DCD0',
        boxShadow: '0 0 0 1px rgba(11,11,11,0.08), 0 18px 40px -20px rgba(60,40,20,0.35)',
      }}
    >
      <img
        src={proj.main.src.replace('.webp', '-900.webp')}
        alt=""
        draggable={false}
        decoding="async"
        className="absolute inset-0 w-full h-full object-cover object-top"
      />
      <span
        className="absolute inset-x-0 bottom-0 h-1/3 opacity-0 transition-opacity duration-300 group-hover:opacity-100"
        style={{ background: 'linear-gradient(to top, rgba(8,8,8,0.85), transparent)' }}
      />
      <span
        className="absolute left-5 bottom-3 text-2xl font-bold tracking-tight text-white opacity-0 transition-opacity duration-300 group-hover:opacity-100"
      >
        {proj.name}
      </span>
    </a>
  )

  return (
    <div ref={wrapRef} style={{ height: '420vh' }}>
      <div
        ref={stageRef}
        tabIndex={0}
        role="region"
        aria-roledescription="carousel"
        aria-label="Projects. Use the arrow keys to turn."
        onPointerDown={onPointerDown}
        onKeyDown={onKeyDown}
        className="sticky top-0 h-screen overflow-hidden select-none outline-none"
        style={
          {
            background: STAGE_BG,
            perspective: '2400px',
            perspectiveOrigin: '50% 50%',
            touchAction: 'pan-y',
            '--ui': 0,
            '--loader': 1,
          } as CSSProperties
        }
      >
        {/* Soft accent glow so the dark stage has depth */}
        <div
          aria-hidden
          className="absolute inset-0 pointer-events-none"
          style={{ background: 'radial-gradient(ellipse 60% 45% at 50% 55%, rgba(255,77,0,0.06), transparent 70%)' }}
        />

        {/* ── The ring ── */}
        <div ref={sceneRef} className="absolute left-1/2 top-1/2" style={{ width: 0, height: 0, transformStyle: 'preserve-3d' }}>
          {Array.from({ length: SLOTS }, (_, j) => {
            const proj = projects[j % N]
            return (
              <div
                key={j}
                ref={(el) => {
                  cardRefs.current[j] = el
                }}
                className="absolute"
                style={{ width: CW, height: CH, left: -CW / 2, top: -CH / 2, visibility: 'hidden', willChange: 'transform, opacity' }}
              >
                {face(proj)}
              </div>
            )
          })}
        </div>

        {/* ── Loader counter ── */}
        <div
          aria-hidden
          className="absolute right-6 md:right-12 bottom-24 md:bottom-28 flex flex-col items-end pointer-events-none"
          style={{ opacity: 'var(--loader)', color: INK }}
        >
          <span className="display flex items-start tabular-nums" style={{ lineHeight: 0.9 }}>
            <span ref={counterRef} style={{ fontSize: 'clamp(4.5rem, 11vw, 10rem)', letterSpacing: '-0.04em' }}>
              0
            </span>
            <span className="mt-3 ml-1 text-lg" style={{ color: ACCENT }}>
              %
            </span>
          </span>
        </div>

        {/* ── Header ── */}
        <div className="absolute top-0 inset-x-0 flex items-start justify-between gap-6 px-6 md:px-12 pt-24 md:pt-28 pointer-events-none">
          <div>
            <h2
              className="font-bold"
              style={{ fontFamily: HEADING_FONT, fontSize: 'clamp(2rem, 4.4vw, 4rem)', lineHeight: 0.95, letterSpacing: '-0.045em', color: INK }}
            >
              Selected Work
            </h2>
          </div>
          <p
            className="hidden md:block font-subheading text-base mt-2"
            style={{ opacity: 'var(--ui)', color: MUTED }}
          >
            Scroll, drag or tap a card
          </p>
        </div>

        {/* ── Featured project ── */}
        {/* Right padding leaves room for the chat launcher */}
        <div className="absolute inset-x-0 bottom-0 px-6 md:pl-12 md:pr-36 pb-24 md:pb-10" style={ui}>
          <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-5">
            <div className="min-w-0">
              <p className="font-subheading text-base" style={{ color: MUTED }}>{p.category}</p>
              <div className="overflow-hidden mt-2">
                <AnimatePresence mode="wait" initial={false}>
                  <motion.h3
                    key={p.name}
                    initial={{ y: '105%' }}
                    animate={{ y: '0%' }}
                    exit={{ y: '-105%' }}
                    transition={{ duration: 0.45, ease: [0.76, 0, 0.24, 1] }}
                    className="font-semibold"
                    style={{ fontFamily: HEADING_FONT, fontSize: 'clamp(1.6rem, 3.2vw, 2.9rem)', lineHeight: 1.05, letterSpacing: '-0.03em', color: INK }}
                  >
                    {p.name}
                  </motion.h3>
                </AnimatePresence>
              </div>
            </div>
            <div className="flex items-center gap-2.5 shrink-0">
              <a
                href={p.url}
                target="_blank"
                rel="noopener noreferrer"
                tabIndex={ready ? 0 : -1}
                data-open-project
                className="inline-flex h-11 items-center gap-1.5 rounded-full px-6 font-subheading text-sm font-semibold transition-transform hover:scale-[1.03]"
                style={{ background: INK, color: '#ffffff' }}
              >
                {p.cta} <ArrowUpRight size={15} />
              </a>
              {[
                { dir: -1, label: 'Previous project', Icon: ArrowLeft },
                { dir: 1, label: 'Next project', Icon: ArrowRight },
              ].map(({ dir, label, Icon }) => (
                <button
                  key={dir}
                  type="button"
                  aria-label={label}
                  tabIndex={ready ? 0 : -1}
                  onClick={() => turn(dir)}
                  className="w-11 h-11 shrink-0 rounded-full grid place-items-center transition-colors hover:bg-white/70 focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#FF4D00]"
                  style={{ border: '1px solid rgba(11,11,11,0.3)', color: INK, background: 'rgba(255,255,255,0.4)' }}
                >
                  <Icon size={17} />
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Every project, for screen readers */}
        <ul className="sr-only">
          {projects.map((proj) => (
            <li key={proj.name}>
              <a href={proj.url} target="_blank" rel="noopener noreferrer" tabIndex={-1}>
                {proj.name}: {proj.cta}
              </a>
            </li>
          ))}
        </ul>

        {/* Progress hairline */}
        <div
          ref={barRef}
          className="absolute left-0 right-0 bottom-0 h-[2px] origin-left"
          style={{ transform: 'scaleX(0)', background: `linear-gradient(to right, transparent, ${ACCENT}, ${ACCENT_2})` }}
        />
      </div>
    </div>
  )
}

/* ─────────────────────────────────────────────────────────────
   Reduced motion: the same projects as a plain vertical list
───────────────────────────────────────────────────────────── */

function ProjectList() {
  useEffect(
    () =>
      registerTool('show_project', async (step, ctx) => {
        const el = document.getElementById(`project-${step.project}`)
        if (el) await ctx.scrollTo(el)
        await ctx.point(el?.querySelector('a'))
      }),
    [],
  )
  return (
    <div className="gutter py-24 md:py-36" style={{ background: STAGE_BG, color: INK }}>
      <h2 className="display display-xl">Selected work</h2>
      <div className="mt-14 flex flex-col gap-24">
        {projects.map((p) => (
          <article key={p.id} id={`project-${p.id}`} className="grid items-end gap-8 lg:grid-cols-[1.6fr_1fr] scroll-mt-28">
            <img
              src={p.main.src}
              srcSet={`${p.main.src.replace('.webp', '-900.webp')} 900w, ${p.main.src} 2000w`}
              sizes="(max-width: 1023px) 92vw, 60vw"
              alt={p.main.alt}
              loading="lazy"
              decoding="async"
              className="w-full rounded-2xl object-cover object-top"
              style={{ aspectRatio: String(p.main.aspect) }}
            />
            <div>
              <p className="text-lg">{p.category}</p>
              <h3 className="mt-1 text-4xl font-bold tracking-[-0.04em]">{p.name}</h3>
              <p className="mt-4 max-w-xl text-xl leading-snug">{p.desc}</p>
              <a href={p.url} target="_blank" rel="noopener noreferrer" className="btn btn-ink mt-6">
                {p.cta} <ArrowUpRight size={18} />
              </a>
            </div>
          </article>
        ))}
      </div>
    </div>
  )
}
