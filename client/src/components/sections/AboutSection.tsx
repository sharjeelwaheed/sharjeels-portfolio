import { useEffect, useRef, useState } from 'react'
import { useReducedMotion } from 'framer-motion'
import { AgentFace, DatabaseFace, InterfaceFace, ServerFace, SLAB_H, SLAB_W } from '@/components/ui/SiteLayers'
import { setAgentOpen } from '@/lib/agent'
import { scrollToTarget } from '@/lib/scroll'
import api from '@/utils/api'

/* ─────────────────────────────────────────────────────────────
   Behind the Code
   The title starts behind a window holding this page's own code. Scroll
   renders the code, tips the window back and pulls the site apart into
   the four layers it is made of. Each layer then gets its turn while the
   bio lights up beside it. One rAF loop poses everything from the scroll
   position, so it plays the same forwards and backwards.
───────────────────────────────────────────────────────────── */

interface AboutData {
  bio?: string
  stats?: { label: string; value: string }[]
}

const LAYERS = [
  { name: 'Interface', tech: 'React and Framer Motion' },
  { name: 'AI', tech: 'Groq and tool calling' },
  { name: 'Server', tech: 'Node.js and Express' },
  { name: 'Database', tech: 'MongoDB' },
]
const BIO =
  'I’m a computer science student from Gujranwala, Pakistan. I design and build web apps from start to finish: the interface people touch, the server behind it, and lately the AI features in between.'
const STATS = [
  { label: 'Projects Built', value: '15+' },
  { label: 'Technologies', value: '10+' },
]

/* Scroll timeline, as shares of the pinned distance */
const T = { scan: [0.03, 0.17], open: [0.17, 0.38], split: [0.27, 0.43], steps: 0.44, step: 0.11, end: 0.88 } as const
/* Room between the layers: all equal, or opened up above the one that has its turn */
const GAPS = { rest: [226, 226, 226], turn: [[290, 194, 194], [364, 157, 157], [157, 364, 157], [157, 157, 364]] }
const CLOSED = 14
const THICK = { wide: [2, 4, 6, 8, 10, 12], small: [4, 8, 12] }
/* Where the beams between the layers stand: round the edges, clear of what is written on the faces */
const BEAMS = [[-304, 214], [304, 214], [-304, -30], [-10, 218], [304, -80]]
/* Phones draw fewer of them, and thinner stacks of edges: the difference can't be seen at that size */
const FEW_BEAMS = BEAMS.slice(0, 3)
const RX = 57
const RZ = -38
const DEPTH = 2600
/* How much room the open stack takes up, in slab pixels */
const OPEN_W = 905
const OPEN_H = 1030
const SLIDE = 58

const clamp01 = (v: number) => Math.min(1, Math.max(0, v))
const mix = (a: number, b: number, t: number) => a + (b - a) * t
const seg = (p: number, [a, b]: readonly [number, number]) => {
  const t = clamp01((p - a) / (b - a))
  return t * t * t * (t * (t * 6 - 15) + 10)
}
/* Writes a style only when it really changed, so a resting scene costs the browser nothing */
const written = new WeakMap<HTMLElement, Record<string, string>>()
function put(el: HTMLElement | null | undefined, prop: string, value: string) {
  if (!el) return
  const was = written.get(el) ?? {}
  if (was[prop] === value) return
  was[prop] = value
  written.set(el, was)
  el.style.setProperty(prop, value)
}
const px1 = (v: number) => v.toFixed(1)
const to2 = (v: number) => v.toFixed(2)
/* Colours repaint, so they move in small steps that still read as a fade */
const shade = (v: number) => (Math.round(v * 12) / 12).toFixed(2)
const rad = (d: number) => (d * Math.PI) / 180

/* Same maths the browser does for the slabs, to pin the flat labels to them */
function project(x: number, y: number, z: number, rx: number, rz: number, s: number) {
  const x1 = x * Math.cos(rad(rz)) - y * Math.sin(rad(rz))
  const y1 = x * Math.sin(rad(rz)) + y * Math.cos(rad(rz))
  const y2 = y1 * Math.cos(rad(rx)) - z * Math.sin(rad(rx))
  const z2 = y1 * Math.sin(rad(rx)) + z * Math.cos(rad(rx))
  const f = (DEPTH / (DEPTH - z2 * s)) * s
  return { x: x1 * f, y: y2 * f }
}

const WIDE = '(min-width: 1024px) and (min-height: 600px)'
function useWide() {
  const [wide, setWide] = useState(() => window.matchMedia(WIDE).matches)
  useEffect(() => {
    const q = window.matchMedia(WIDE)
    const on = () => setWide(q.matches)
    q.addEventListener('change', on)
    return () => q.removeEventListener('change', on)
  }, [])
  return wide
}

export default function AboutSection() {
  const reduced = useReducedMotion() ?? false
  const wide = useWide()
  const [about, setAbout] = useState<AboutData>({})
  const [seen, setSeen] = useState(reduced)

  const wrapRef = useRef<HTMLDivElement>(null)
  const stageRef = useRef<HTMLDivElement>(null)
  const titleRef = useRef<HTMLHeadingElement>(null)
  const copyRef = useRef<HTMLDivElement>(null)
  const bioRef = useRef<HTMLParagraphElement>(null)
  const statsRef = useRef<HTMLDListElement>(null)
  const placeRef = useRef<HTMLDivElement>(null)
  const sceneRef = useRef<HTMLDivElement>(null)
  const codeRef = useRef<HTMLDivElement>(null)
  const scanRef = useRef<HTMLDivElement>(null)
  const hintRef = useRef<HTMLParagraphElement>(null)
  const glowRef = useRef<HTMLDivElement>(null)
  const listRef = useRef<HTMLUListElement>(null)
  const slabs = useRef<(HTMLDivElement | null)[]>([])
  const dims = useRef<(HTMLDivElement | null)[]>([])
  const lights = useRef<(HTMLDivElement | null)[]>([])
  const beams = useRef<(HTMLDivElement | null)[]>([])
  const beamSpots = wide ? BEAMS : FEW_BEAMS

  useEffect(() => {
    api.get('/about').then((r) => r.data && setAbout(r.data)).catch(() => {})
  }, [])

  /* Semester mentions are left out on purpose, even if the admin data has them */
  const bio = (about.bio || BIO).replace(/\s*\(\s*semester\s*\d+\s*\)/gi, '')
  const stats = (about.stats?.length ? about.stats : STATS).filter((s) => !/semester/i.test(s.label))

  useEffect(() => {
    const wrap = wrapRef.current
    const stage = stageRef.current
    const title = titleRef.current
    const copy = copyRef.current
    const place = placeRef.current
    const scene = sceneRef.current
    const list = listRef.current
    if (!wrap || !stage || !title || !copy || !place || !scene || !list) return

    /* ── Layout: where things start and where they end up ── */
    let W = 0
    let H = 0
    let from = { tx: 0, ty: 0, ts: 1, cx: 0, cy: 0, s: 1 }
    let to = { ...from, label: 0 }
    const measure = () => {
      W = stage.clientWidth
      H = stage.clientHeight
      const tw = title.offsetWidth || 1
      const th = title.offsetHeight
      const cap = th * 0.74 // height of the capitals, which is what the window overlaps
      const nav = 72
      if (wide) {
        const gutter = W >= 1280 ? Math.max(80, W * 0.06) : 48
        const col = Math.min(520, Math.max(300, W * 0.295))
        const label = (W >= 1280 ? 196 : 176) + 30 + 20
        const ts = (W * 0.84) / tw
        const winW = Math.min(W * 0.54, (H - nav - 60) * 0.62 * (SLAB_W / SLAB_H))
        const winH = (winW / SLAB_W) * SLAB_H
        const capH = cap * ts
        const top = nav + Math.max(20, (H - nav - 56 - winH - capH * 0.66) / 2)
        const end = Math.min(col / tw, 0.46)
        const left = gutter + col + 78 // clear of the text, even when a layer slides out
        const room = W - left - label
        const s = Math.min(room / OPEN_W, (H * 0.82) / OPEN_H)
        copy.style.width = `${col}px`
        copy.style.left = `${gutter}px`
        const block = th * end + 24 + copy.offsetHeight
        const y0 = Math.max(nav + 16, (H + nav * 0.5 - block) / 2)
        copy.style.top = `${y0 + th * end + 24}px`
        const cx = left + room / 2
        from = { tx: (W - tw * ts) / 2, ty: top - (th * ts - capH) / 2, ts, cx: W / 2, cy: top + capH * 0.66 + winH / 2, s: winW / SLAB_W }
        to = { tx: gutter - tw * end * 0.004, ty: y0, ts: end, cx, cy: H / 2 + nav * 0.4, s, label: cx + (OPEN_W * s) / 2 + 30 }
      } else {
        copy.removeAttribute('style')
        const ts = Math.min((W * 0.9) / tw, (H * 0.2) / th)
        const winW = Math.min(W * 0.9, (H * 0.5 * SLAB_W) / SLAB_H)
        const winH = (winW / SLAB_W) * SLAB_H
        const capH = cap * ts
        const pad = (th * ts - capH) / 2
        const top = nav + Math.max(16, (H - nav - winH - capH * 0.7) * 0.42)
        const listTop = H - list.offsetHeight - 24
        const freeTop = nav + 20 + capH
        const s = Math.min((W * 0.94) / OPEN_W, (listTop - freeTop - 56) / OPEN_H)
        from = { tx: (W - tw * ts) / 2, ty: top - pad, ts, cx: W / 2, cy: top + capH * 0.7 + winH / 2, s: winW / SLAB_W }
        to = { ...from, ty: nav + 20 - pad, cx: W / 2, cy: (freeTop + listTop) / 2, s, label: 0 }
      }
      if (hintRef.current) hintRef.current.style.top = `${from.cy + (from.s * SLAB_H) / 2 + 24}px`
    }

    /* ── Pose ── */
    const gaps = [...GAPS.rest]
    const turn = [0, 0, 0, 0]
    const items = Array.from(list.children) as HTMLElement[]
    let p = -1
    let px = 0
    let py = 0
    let mx = 0
    let my = 0

    const pose = (now: number, dt: number) => {
      /* Everything is read first and written after, so the browser lays the page out once a frame at most */
      const box = wrap.getBoundingClientRect()
      const bioTop = !wide && bioRef.current ? bioRef.current.getBoundingClientRect().top : 0
      const statsTop = !wide && statsRef.current ? statsRef.current.getBoundingClientRect().top : 0

      const goal = reduced ? 0.95 : clamp01(-box.top / Math.max(1, box.height - H))
      const enter = reduced ? 1 : clamp01(1 - box.top / H)
      const soft = (k: number) => (reduced ? 1 : 1 - Math.exp(-dt * k))
      p = p < 0 ? goal : mix(p, goal, soft(9))
      if (Math.abs(goal - p) < 1e-5) p = goal
      px = mix(px, mx, soft(5))
      py = mix(py, my, soft(5))

      const open = seg(p, T.open)
      const split = seg(p, T.split)
      const step = p >= T.steps && p < T.end ? Math.min(3, Math.floor((p - T.steps) / T.step)) : -1

      /* Title: from behind the window to the head of the column */
      put(title, 'transform', `translate3d(${px1(mix(from.tx, to.tx, open))}px, ${px1(mix(from.ty, to.ty, open))}px, 0) scale(${mix(from.ts, to.ts, open).toFixed(4)})`)

      /* The bio lights up word by word; on small screens it sits below and follows its own place on screen */
      const words = bioRef.current?.children
      const read = wide ? clamp01((p - 0.34) / 0.44) : clamp01((H * 0.88 - bioTop) / (H * 0.5))
      if (wide) put(copy, 'opacity', to2(seg(p, [0.28, 0.38])))
      if (words) {
        const at = read * (words.length + 5)
        for (let i = 0; i < words.length; i++) put(words[i] as HTMLElement, 'opacity', to2(reduced ? 1 : 0.2 + 0.8 * clamp01((at - i) / 5)))
      }
      const count = reduced ? 1 : wide ? seg(p, [0.33, 0.52]) : statsRef.current ? seg((H - statsTop) / H, [-0.04, 0.3]) : 0
      statsRef.current?.querySelectorAll<HTMLElement>('[data-to]').forEach((n) => {
        const v = String(Math.round(Number(n.dataset.to) * count))
        if (n.textContent !== v) n.textContent = v
      })

      /* On small screens the bio is read after the stage has left: nothing more to pose then */
      if (box.bottom < -40) return

      /* The whole stack */
      const s = mix(from.s, to.s, open)
      const cx = mix(from.cx, to.cx, open)
      const cy = mix(from.cy, to.cy, open) + (1 - enter) * H * 0.16
      const rise = 1 - clamp01(enter * 1.05)
      const rx = mix(rise * 46 + 3 - py * 5, RX - py * 4, open)
      const ry = (1 - open) * px * 7
      const rz = mix(0, RZ + mix(5, -5, clamp01((p - 0.38) / 0.62)) + px * 5, open)
      put(place, 'transform', `translate3d(${to2(cx)}px, ${to2(cy)}px, 0)`)
      put(scene, 'transform', `scale3d(${[s, s, s].map((v) => v.toFixed(4)).join()}) rotateX(${rx.toFixed(3)}deg) rotateY(${ry.toFixed(3)}deg) rotateZ(${rz.toFixed(3)}deg)`)

      /* Room between the layers */
      const want = step < 0 ? GAPS.rest : GAPS.turn[step]
      for (let i = 0; i < 3; i++) gaps[i] = mix(gaps[i], want[i], soft(6))
      const heights = (g: number[]) => [0, g[0], g[0] + g[1], g[0] + g[1] + g[2]].map((v) => (g[0] + g[1] + g[2]) / 2 - v)
      const calm = heights(gaps.map((v) => mix(CLOSED, v, split))) // the names keep still while the layers float
      const g = gaps.map((v, i) => mix(CLOSED, v + (reduced ? 0 : Math.sin(now / 1400 + i * 1.7) * 5), split))
      const z = heights(g)

      let above = -Infinity
      LAYERS.forEach((_, i) => {
        turn[i] = mix(turn[i], step === i ? 1 : 0, soft(7))
        const out = -turn[i] * (wide ? SLIDE : 24)
        const lit = step < 0 ? 1 : mix(0.42, 1, turn[i])
        const slab = slabs.current[i]
        if (slab) {
          put(slab, 'transform', `translate3d(${to2(out)}px, 0, ${to2(z[i])}px)`)
          put(slab, '--hot', shade(turn[i]))
          put(dims.current[i], 'opacity', to2((1 - lit) * split))
          put(lights.current[i], 'opacity', to2(turn[i]))
          /* What moves on a layer's face only moves while it can be seen; on phones only during its turn */
          const on = wide ? i === 0 || split > 0.04 : step === i
          if (on !== (slab.dataset.on === 'true')) slab.dataset.on = String(on)
        }
        const item = items[i]
        put(item, 'opacity', to2(seg(p, [0.36 + i * 0.015, 0.42 + i * 0.015]) * mix(0.5, 1, lit === 1 ? 1 : turn[i])))
        put(item, '--hot', shade(turn[i]))
        if (wide) {
          const c = project(SLAB_W / 2 + out, SLAB_H / 2, calm[i], rx, rz, s)
          const line = to.label - (cx + c.x) - 14
          above = Math.max(cy + c.y - 15, above + 54) // names never run into each other
          put(item, 'transform', `translate3d(${px1(to.label)}px, ${px1(above)}px, 0)`)
          put(item, '--line', `${Math.max(0, Math.round(line))}px`)
        } else put(item, 'transform', 'none')
      })

      beams.current.forEach((b, i) => {
        if (!b) return
        const gap = Math.floor(i / beamSpots.length)
        const [x, y] = beamSpots[i % beamSpots.length]
        put(b, 'visibility', split < 0.01 ? 'hidden' : 'visible')
        if (split < 0.01) return
        put(b, 'transform', `translate3d(${x}px, ${y}px, ${to2(z[gap] - 14)}px) rotateX(-90deg) scaleY(${Math.max(0.001, (g[gap] - 14) / 100).toFixed(4)})`)
        put(b, 'opacity', to2(split))
      })

      /* The code renders, left to right */
      const r = clamp01((p - T.scan[0]) / (T.scan[1] - T.scan[0]))
      put(codeRef.current, 'clip-path', `inset(0 0 0 ${px1(r * 100)}%)`)
      put(codeRef.current, 'visibility', r === 1 ? 'hidden' : 'visible')
      put(scanRef.current, 'transform', `translate3d(${px1(r * 100)}%, 0, 0)`)
      put(scanRef.current, 'opacity', to2(Math.min(1, Math.max(0, Math.sin(r * Math.PI)) * 5)))
      put(hintRef.current, 'opacity', to2((1 - seg(p, [0.01, 0.07])) * clamp01((enter - 0.85) / 0.15)))
      put(glowRef.current, 'transform', `translate3d(${px1(cx)}px, ${px1(cy + 60 * open)}px, 0) scale(${mix(0.9, 1.15, open).toFixed(3)})`)
    }

    /* ── Run only while the section is near the screen ── */
    let raf = 0
    let last = 0
    const loop = (now: number) => {
      pose(now, Math.min(0.05, (now - last) / 1000))
      last = now
      raf = requestAnimationFrame(loop)
    }
    const still = () => pose(0, 1)
    const sizes = new ResizeObserver(() => {
      measure()
      if (!raf) still()
    })
    sizes.observe(stage)
    sizes.observe(copy)
    document.fonts?.ready.then(() => {
      measure()
      still()
    })
    const near = new IntersectionObserver(([e]) => {
      stage.classList.toggle('is-live', e.isIntersecting)
      cancelAnimationFrame(raf)
      raf = 0
      if (e.isIntersecting && !reduced) {
        last = performance.now()
        raf = requestAnimationFrame(loop)
      }
    }, { rootMargin: '10% 0px' })
    near.observe(wrap.parentElement!)
    const first = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return
      setSeen(true)
      first.disconnect()
    }, { threshold: 0.35 })
    first.observe(stage)

    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') return
      mx = (e.clientX / window.innerWidth) * 2 - 1
      my = (e.clientY / window.innerHeight) * 2 - 1
    }
    const onLeave = () => {
      mx = 0
      my = 0
    }
    stage.addEventListener('pointermove', onMove)
    stage.addEventListener('pointerleave', onLeave)
    measure()
    still()
    return () => {
      cancelAnimationFrame(raf)
      sizes.disconnect()
      near.disconnect()
      first.disconnect()
      stage.removeEventListener('pointermove', onMove)
      stage.removeEventListener('pointerleave', onLeave)
    }
  }, [reduced, wide, beamSpots])

  /* Pressing a layer's name scrolls to its turn */
  const goTo = (i: number) => {
    const wrap = wrapRef.current
    const stage = stageRef.current
    if (!wrap || !stage) return
    const top = wrap.getBoundingClientRect().top + window.scrollY
    scrollToTarget(top + (wrap.offsetHeight - stage.offsetHeight) * (T.steps + T.step * (i + 0.5)), undefined, 1.1)
  }

  const copy = (
    <div ref={copyRef} className={wide ? 'absolute' : 'relative mx-auto max-w-2xl px-5 pb-20 pt-6 md:px-0'}>
      <p ref={bioRef} data-agent-point className="font-body text-lg leading-relaxed text-white md:text-xl">
        {bio.split(/\s+/).map((w, i) => (
          <span key={i}>{w} </span>
        ))}
      </p>
      <dl ref={statsRef} className="mt-8 flex flex-wrap gap-x-14 gap-y-6">
        {stats.map((s) => {
          const [, before, num, after] = s.value.match(/^(\D*)(\d+)(.*)$/) ?? ['', s.value, '', '']
          return (
            <div key={s.label} className="flex flex-col-reverse">
              <dt className="mt-1 font-body text-base text-white/70">{s.label}</dt>
              <dd className="font-brico text-5xl font-extrabold tracking-[-0.045em] text-white tabular-nums xl:text-6xl">
                {before}
                {num && <span data-to={num}>{num}</span>}
                <span className="text-[#FF4D00]">{after}</span>
              </dd>
            </div>
          )
        })}
      </dl>
    </div>
  )

  return (
    <section id="about" className={`relative bg-primary [overflow-x:clip] ${seen ? 'about-seen' : ''}`}>
      <div ref={wrapRef} className="relative" style={{ height: reduced ? undefined : '460svh' }}>
        <div ref={stageRef} className="about-stage sticky top-0 h-[100svh] min-h-[560px] overflow-hidden">
          <div ref={glowRef} aria-hidden className="about-glow absolute left-0 top-0 pointer-events-none" />

          <h2 ref={titleRef} className="absolute left-0 top-0 origin-top-left whitespace-nowrap font-brico text-[12vw] font-extrabold leading-none tracking-[-0.045em] text-white">
            {'Behind the Code'.split(' ').map((w, i) => (
              <span key={w}>
                {i > 0 && ' '}
                <span className="about-mask">
                  <span className="about-word inline-block" style={{ transitionDelay: `${i * 0.09}s` }}>{w}</span>
                </span>
              </span>
            ))}
          </h2>

          <div ref={placeRef} aria-hidden className="absolute left-0 top-0 h-0 w-0" style={{ perspective: DEPTH }}>
            <div ref={sceneRef} className="layer-scene">
              {LAYERS.map((l, i) => (
                <div key={l.name} ref={(el) => { slabs.current[i] = el }} className="slab" style={{ width: SLAB_W, height: SLAB_H, left: -SLAB_W / 2, top: -SLAB_H / 2 }}>
                  {THICK[wide ? 'wide' : 'small'].map((t) => (
                    <div key={t} className="slab-edge" style={{ transform: `translateZ(${-t}px)` }} />
                  ))}
                  <div className="slab-face">
                    {i === 0 && <InterfaceFace codeRef={codeRef} scanRef={scanRef} />}
                    {i === 1 && <AgentFace />}
                    {i === 2 && <ServerFace />}
                    {i === 3 && <DatabaseFace />}
                  </div>
                  <div ref={(el) => { dims.current[i] = el }} className="slab-dim" />
                  <div ref={(el) => { lights.current[i] = el }} className="slab-light" />
                </div>
              ))}
              {[0, 1, 2].flatMap((gap) =>
                beamSpots.map((_, b) => {
                  const i = gap * beamSpots.length + b
                  return (
                    <div key={i} ref={(el) => { beams.current[i] = el }} className="beam">
                      <i style={{ animationDelay: `${-((i * 0.53) % 2)}s`, animationDirection: b % 2 ? 'reverse' : 'normal' }} />
                    </div>
                  )
                }),
              )}
            </div>
          </div>

          <p ref={hintRef} className="absolute inset-x-0 px-5 text-center font-body text-base text-white/75" style={{ opacity: 0 }}>
            This page’s own code. Scroll to take it apart.
          </p>

          {wide && copy}

          <ul ref={listRef} aria-label="What this site is made of" className={wide ? '' : 'absolute inset-x-5 bottom-6 mx-auto grid max-w-2xl grid-cols-2 gap-x-5 gap-y-4 pr-0'}>
            {LAYERS.map((l, i) => (
              <li key={l.name} className={`layer-label ${wide ? 'absolute left-0 top-0 whitespace-nowrap' : ''}`} style={{ opacity: 0 }}>
                <span className="flex items-baseline gap-3">
                  <button type="button" onClick={() => goTo(i)} disabled={reduced} className="layer-name -mx-1.5 -my-1 px-1.5 py-1 font-brico text-2xl font-bold leading-7 tracking-[-0.03em] text-white">{l.name}</button>
                  {l.name === 'AI' && (
                    <button type="button" onClick={() => setAgentOpen(true)} className="-mx-1 -my-1.5 px-1 py-1.5 font-body text-[15px] font-semibold text-white underline decoration-[#FF4D00] decoration-2 underline-offset-4">Try it</button>
                  )}
                </span>
                <span className="block font-body text-[15px] leading-snug text-white/75">{l.tech}</span>
              </li>
            ))}
          </ul>
        </div>
        {/* Where the page agent stops when it is asked about me: taken apart, bio in view */}
        {!reduced && <div data-agent-stop aria-hidden className="absolute left-0 h-px w-px" style={{ top: wide ? 'calc(100% - 104svh)' : 'calc(100% - 50svh)' }} />}
      </div>
      {!wide && copy}
    </section>
  )
}
