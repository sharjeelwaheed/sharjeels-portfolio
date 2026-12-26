import { useCallback, useEffect, useRef, useState } from 'react'
import { useReducedMotion } from 'framer-motion'
import { registerTool } from '@/lib/agent'
import type { SkillGroup } from '@/lib/agentPlan'
import api from '@/utils/api'
import type { Body as MatterBody, Constraint as MatterConstraint } from 'matter-js'

interface Skill {
  _id: string
  name: string
  category: string
  proficiency: number
}

/* The icons travel inside the page's own code: they are tiny, and twelve downloads would hold up the photos */
const ICON_FILES = import.meta.glob<string>('/src/assets/icons/skills/*.svg', { eager: true, query: '?inline', import: 'default' })

const ICONS: Record<string, string> = {
  React: 'react',
  'Node.js': 'nodedotjs',
  MongoDB: 'mongodb',
  TypeScript: 'typescript',
  JavaScript: 'javascript',
  'Express.js': 'express',
  'Tailwind CSS': 'tailwindcss',
  'Framer Motion': 'framer',
  Firebase: 'firebase',
  'HTML & CSS': 'html5',
  'Git & GitHub': 'github',
  'Socket.io': 'socketdotio',
  Figma: 'figma',
  Python: 'python',
  PostgreSQL: 'postgresql',
  Supabase: 'supabase',
  Vite: 'vite',
  Docker: 'docker',
}
/* These icon files are white, so they are drawn dark on the white tiles */
const WHITE_ICONS = new Set(['express', 'github', 'socketdotio'])

const FALLBACK_SKILLS: Skill[] = [
  { _id: '1', name: 'React', category: 'frontend', proficiency: 90 },
  { _id: '2', name: 'TypeScript', category: 'language', proficiency: 85 },
  { _id: '3', name: 'Node.js', category: 'backend', proficiency: 88 },
  { _id: '4', name: 'MongoDB', category: 'database', proficiency: 82 },
  { _id: '5', name: 'Tailwind CSS', category: 'frontend', proficiency: 92 },
  { _id: '6', name: 'Express.js', category: 'backend', proficiency: 85 },
  { _id: '7', name: 'Figma', category: 'tools', proficiency: 78 },
  { _id: '8', name: 'JavaScript', category: 'language', proficiency: 92 },
  { _id: '9', name: 'Git & GitHub', category: 'tools', proficiency: 88 },
  { _id: '10', name: 'Framer Motion', category: 'frontend', proficiency: 80 },
  { _id: '11', name: 'Vite', category: 'tools', proficiency: 85 },
  { _id: '12', name: 'Firebase', category: 'database', proficiency: 75 },
]

const GROUPS: { id: SkillGroup; label: string }[] = [
  { id: 'frontend', label: 'What you see' },
  { id: 'backend', label: 'What runs it' },
  { id: 'database', label: 'Where data lives' },
  { id: 'language', label: 'Languages' },
  { id: 'tools', label: 'Everyday tools' },
]

/** The tools I use most are the biggest tiles */
const tileScale = (p: number) => 0.8 + (Math.min(95, Math.max(60, p)) - 60) / 60

/* The drop. Physics runs at a fixed 120 steps a second and the screen shows the
   exact moment between two steps, so it is even on 60 and 120 Hz screens alike. */
const STEP = 1000 / 120
const EVERY = 120 // ms between two tiles
const FALL_AIR = 0.028 // thick air while falling: about 600 px/s at most, however long the fall
const THROW_AIR = 0.013 // thinner air for a tile you have picked up, so throwing feels light
const CUSHION = 0.032 // seconds the drawing trails the physics, which rounds off every knock

/* ─────────────────────────────────────────────────────────────
   A pile of tools you can throw around. Pick a group and its tiles
   rise out of the pile and line up. Physics by matter-js, loaded only
   when the section comes near; the tiles are ordinary list items, so
   without it (or with reduced motion) they simply sit in a row.
───────────────────────────────────────────────────────────── */
export default function SkillsSection() {
  const reduced = useReducedMotion() ?? false
  const [skills, setSkills] = useState<Skill[]>(FALLBACK_SKILLS)
  const [group, setGroup] = useState<SkillGroup | null>(null)
  const [failed, setFailed] = useState(false)
  const flat = reduced || failed
  const pitRef = useRef<HTMLUListElement>(null)
  const sectionRef = useRef<HTMLElement>(null)
  const pickRef = useRef<(g: SkillGroup | null) => void>(() => {})

  useEffect(() => {
    api
      .get<Skill[]>('/skills')
      .then((r) => Array.isArray(r.data) && r.data.length && setSkills(r.data))
      .catch(() => {})
  }, [])

  useEffect(() => {
    const pit = pitRef.current
    if (!pit || flat) return
    let dead = false
    let cleanup = () => {}

    const start = async () => {
      const { Engine, Bodies, Body, Bounds, Composite, Constraint, Sleeping } = (await import('matter-js')).default
      if (dead) return
      const tiles = Array.from(pit.querySelectorAll<HTMLElement>('[data-tile]'))
      const engine = Engine.create({ gravity: { x: 0, y: 1 }, positionIterations: 10, velocityIterations: 8, enableSleeping: true })
      let W = pit.clientWidth
      let H = pit.clientHeight

      type Pose = { x: number; y: number; a: number }
      type Tile = {
        el: HTMLElement
        body: MatterBody
        w: number
        h: number
        goal: { x: number; y: number } | null
        speed: Pose // of the glide to its goal
        before: Pose // where it was one step ago
        drawn: Pose
        out: boolean // has it been let go yet
      }
      const poseOf = (b: MatterBody): Pose => ({ x: b.position.x, y: b.position.y, a: b.angle })
      const items: Tile[] = tiles.map((el, i) => {
        const w = el.offsetWidth
        const h = el.offsetHeight
        const x = W * (0.12 + 0.76 * ((i * 0.618) % 1))
        const body = Bodies.rectangle(Math.min(W - w / 2 - 4, Math.max(w / 2 + 4, x)), -h / 2, w, h, {
          chamfer: { radius: Math.min(h * 0.28, 24) },
          restitution: 0.1,
          friction: 0.4,
          frictionStatic: 1.2, // enough grip for the pile to come to rest instead of creeping
          frictionAir: FALL_AIR,
          angle: ((i % 5) - 2) * 0.1,
        })
        el.style.opacity = '0'
        return { el, body, w, h, goal: null, speed: { x: 0, y: 0, a: 0 }, before: poseOf(body), drawn: poseOf(body), out: false }
      })
      /* After a jump, forget the way there */
      const settle = (t: Tile) => {
        t.before = poseOf(t.body)
        t.drawn = poseOf(t.body)
      }
      const draw = (t: Tile) => {
        t.el.style.transform = `translate3d(${t.drawn.x - t.w / 2}px, ${t.drawn.y - t.h / 2}px, 0) rotate(${t.drawn.a}rad)`
      }
      const wakeAll = () => items.forEach((t) => t.out && Sleeping.set(t.body, false))

      /* Tiles are let go one by one, all from the same height, each once the one before has made room */
      let clock = 0
      let nextAt = 0
      const letGo = (t: Tile) => {
        t.out = true
        draw(t)
        t.el.style.opacity = '' // fades in just under the buttons while it starts to fall
        Body.setAngularVelocity(t.body, t.body.angle * -0.02)
        Composite.add(engine.world, t.body)
        nextAt = clock + EVERY
      }
      const dropNext = () => {
        const t = items.find((i) => !i.out)
        if (!t || clock < nextAt) return
        const blocked = items.some((o) => o.out && !o.goal && Bounds.overlaps(o.body.bounds, t.body.bounds))
        if (!blocked || clock > nextAt + 1200) letGo(t)
      }

      let walls: MatterBody[] = []
      const build = () => {
        Composite.remove(engine.world, walls)
        const o = { isStatic: true, friction: 0.5 }
        walls = [
          Bodies.rectangle(W / 2, H + 100, W * 3, 200, o),
          Bodies.rectangle(-100, H / 2 - 1500, 200, H + 4000, o),
          Bodies.rectangle(W + 100, H / 2 - 1500, 200, H + 4000, o),
        ]
        Composite.add(engine.world, walls)
      }
      build()

      const SOLID = 0xffffffff
      const release = (t: Tile) => {
        t.goal = null
        t.speed = { x: 0, y: 0, a: 0 }
        t.body.collisionFilter.mask = SOLID
        Body.setStatic(t.body, false)
        Body.setVelocity(t.body, { x: 0, y: 0 })
        t.body.frictionAir = FALL_AIR
      }
      /* Line the chosen tiles up in centred rows at the top of the pit */
      const layout = (chosen: Tile[]) => {
        const gap = 14
        const rows: Tile[][] = [[]]
        let used = 0
        chosen.forEach((t) => {
          if (used + t.w > W - 32 && rows[rows.length - 1].length) {
            rows.push([])
            used = 0
          }
          rows[rows.length - 1].push(t)
          used += t.w + gap
        })
        let y = 24
        rows.forEach((row) => {
          const h = Math.max(...row.map((t) => t.h))
          let x = (W - (row.reduce((a, t) => a + t.w, 0) + gap * (row.length - 1))) / 2
          row.forEach((t) => {
            t.goal = { x: x + t.w / 2, y: y + h / 2 }
            x += t.w + gap
          })
          y += h + gap
        })
      }
      let chosenGroup: SkillGroup | null = null
      pickRef.current = (g) => {
        chosenGroup = g
        const chosen = items.filter((t) => g && t.el.dataset.group === g)
        items.forEach((t) => {
          if (chosen.includes(t)) {
            t.body.collisionFilter.mask = 0 // pass through the pile on the way up
            Body.setStatic(t.body, true)
          } else if (t.goal) release(t)
        })
        chosen.forEach((t) => !t.out && letGo(t))
        layout(chosen)
        wakeAll()
      }

      /* Drag and throw */
      let grab: MatterConstraint | null = null
      const point = (e: PointerEvent) => {
        const r = pit.getBoundingClientRect()
        return { x: e.clientX - r.left, y: e.clientY - r.top }
      }
      const onDown = (e: PointerEvent) => {
        const el = (e.target as Element).closest<HTMLElement>('[data-tile]')
        const t = items.find((i) => i.el === el)
        if (!t || t.goal) return
        wakeAll()
        t.body.frictionAir = THROW_AIR
        const p = point(e)
        const dx = p.x - t.body.position.x
        const dy = p.y - t.body.position.y
        const c = Math.cos(-t.body.angle)
        const s = Math.sin(-t.body.angle)
        grab = Constraint.create({ pointA: p, bodyB: t.body, pointB: { x: dx * c - dy * s, y: dx * s + dy * c }, stiffness: 0.16, damping: 0.12, length: 0 })
        /* pointB is in world orientation for matter, so undo the rotation used above */
        grab.pointB = { x: dx, y: dy }
        Composite.add(engine.world, grab)
        t.el.setPointerCapture(e.pointerId)
      }
      const onMove = (e: PointerEvent) => {
        if (grab) grab.pointA = point(e)
      }
      const onUp = () => {
        if (grab) Composite.remove(engine.world, grab)
        grab = null
        wakeAll()
      }
      pit.addEventListener('pointerdown', onDown)
      pit.addEventListener('pointermove', onMove)
      pit.addEventListener('pointerup', onUp)
      pit.addEventListener('pointercancel', onUp)

      const step = () => {
        clock += STEP
        dropNext()
        if (grab) wakeAll()
        const dt = STEP / 1000
        items.forEach((t) => {
          if (!t.out) return
          t.before = poseOf(t.body)
          if (!t.goal) {
            /* Anything thrown hard enough to escape comes back in from the top */
            if (t.body.position.y > H + 200 || Math.abs(t.body.position.x - W / 2) > W) {
              Body.setPosition(t.body, { x: W / 2, y: -100 })
              Body.setVelocity(t.body, { x: 0, y: 0 })
              settle(t)
            }
            return
          }
          /* Glide to its place in the row: eases in as well as out */
          const now = t.before
          const goal: Pose = { ...t.goal, a: Math.round(now.a / (Math.PI * 2)) * Math.PI * 2 }
          for (const k of ['x', 'y', 'a'] as const) t.speed[k] += ((goal[k] - now[k]) * 90 - t.speed[k] * 19) * dt
          Body.setPosition(t.body, { x: now.x + t.speed.x * dt, y: now.y + t.speed.y * dt })
          Body.setAngle(t.body, now.a + t.speed.a * dt)
        })
        Engine.update(engine, STEP)
      }

      let raf = 0
      let last = 0
      let bank = 0
      const frame = (now: number) => {
        raf = requestAnimationFrame(frame)
        const passed = Math.min(last ? now - last : STEP, 50) // after a hiccup, carry on instead of jumping ahead
        last = now
        bank += passed
        while (bank >= STEP) {
          bank -= STEP
          step()
        }
        const part = bank / STEP
        items.forEach((t) => {
          if (!t.out) return
          const { position, angle } = t.body
          const ease = 1 - Math.exp(-passed / 1000 / (grab?.bodyB === t.body ? 0.01 : CUSHION))
          const d = t.drawn
          d.x += (t.before.x + (position.x - t.before.x) * part - d.x) * ease
          d.y += (t.before.y + (position.y - t.before.y) * part - d.y) * ease
          d.a += (t.before.a + (angle - t.before.a) * part - d.a) * ease
          draw(t)
        })
      }
      const seen = new IntersectionObserver(([e]) => {
        cancelAnimationFrame(raf)
        last = 0
        if (e.isIntersecting) raf = requestAnimationFrame(frame)
      })
      seen.observe(pit)

      const ro = new ResizeObserver(() => {
        if (pit.clientWidth === W && pit.clientHeight === H) return
        W = pit.clientWidth
        H = pit.clientHeight
        items.forEach((t) => {
          t.w = t.el.offsetWidth
          t.h = t.el.offsetHeight
          if (t.goal) return
          Body.setPosition(t.body, { x: Math.min(W - t.w / 2, Math.max(t.w / 2, t.body.position.x)), y: Math.min(H - t.h, t.body.position.y) })
          settle(t)
        })
        wakeAll()
        build()
        if (chosenGroup) pickRef.current(chosenGroup)
      })
      ro.observe(pit)

      cleanup = () => {
        cancelAnimationFrame(raf)
        seen.disconnect()
        ro.disconnect()
        pit.removeEventListener('pointerdown', onDown)
        pit.removeEventListener('pointermove', onMove)
        pit.removeEventListener('pointerup', onUp)
        pit.removeEventListener('pointercancel', onUp)
        pickRef.current = () => {}
        Engine.clear(engine)
      }
    }

    /* Fetch the physics while the section is still a screen away, so nothing loads during the drop */
    const ahead = new IntersectionObserver(
      ([e]) => {
        if (!e.isIntersecting) return
        ahead.disconnect()
        import('matter-js').catch(() => {})
      },
      { rootMargin: '100% 0px' },
    )
    ahead.observe(pit)
    const near = new IntersectionObserver(
      ([e]) => {
        if (!e.isIntersecting) return
        near.disconnect()
        start().catch(() => setFailed(true))
      },
      { rootMargin: '-15% 0px' },
    )
    near.observe(pit)
    return () => {
      dead = true
      ahead.disconnect()
      near.disconnect()
      cleanup()
    }
  }, [skills, flat])

  const pick = useCallback((g: SkillGroup | null) => {
    setGroup(g)
    pickRef.current(g)
  }, [])

  useEffect(
    () =>
      registerTool('sort_skills', async (step, ctx) => {
        await ctx.scrollTo('#skills')
        await ctx.sleep(1600)
        await ctx.tap(sectionRef.current?.querySelector(`[data-pick="${step.group}"]`))
        pick(step.group)
        await ctx.sleep(1200)
      }),
    [pick],
  )

  return (
    <section id="skills" ref={sectionRef} className="relative z-10 bg-wine font-brico text-white pt-24 md:pt-28 overflow-hidden">
      <div className="gutter">
        <h2 className="display display-xl">What I build with</h2>
        <p className="mt-6 max-w-[34rem] text-xl md:text-2xl leading-snug">Bigger tiles are the ones I use most. Throw them around, or pull a group out of the pile.</p>
        <div className="mt-8 flex flex-wrap gap-2.5" role="group" aria-label="Pick a group of tools">
          {GROUPS.map((g) => (
            <button
              key={g.id}
              type="button"
              data-pick={g.id}
              aria-pressed={group === g.id}
              onClick={() => pick(group === g.id ? null : g.id)}
              className={`btn ${group === g.id ? 'bg-sun text-ink' : 'shadow-[inset_0_0_0_2px_currentColor] hover:bg-white hover:text-ink'}`}
            >
              {g.label}
            </button>
          ))}
        </div>
      </div>

      <ul ref={pitRef} className={flat ? 'gutter mt-10 flex flex-wrap items-center gap-3.5 pb-24 min-h-[clamp(440px,54vh,620px)] content-start' : 'relative mt-10 h-[clamp(440px,54vh,620px)]'}>
        {skills.map((s) => {
          const k = tileScale(s.proficiency)
          const icon = ICONS[s.name]
          const dim = !!group && s.category !== group
          return (
            <li
              key={s._id}
              data-tile
              data-group={s.category}
              className={`flex select-none items-center whitespace-nowrap bg-white font-bold tracking-[-0.03em] text-ink transition-opacity duration-500 ${flat ? '' : 'absolute left-0 top-0 cursor-grab touch-none active:cursor-grabbing will-change-transform'} ${dim ? 'opacity-40' : ''}`}
              style={{ fontSize: `calc(${k} * clamp(1.05rem, 2.1vw, 1.9rem))`, padding: '0.7em 1em', gap: '0.5em', borderRadius: '0.85em', ...(flat ? {} : { transform: 'translate3d(0,-400px,0)', opacity: 0 }) }}
            >
              {icon && <img src={ICON_FILES[`/src/assets/icons/skills/${icon}.svg`]} alt="" draggable={false} style={{ width: '1.35em', height: '1.35em', filter: WHITE_ICONS.has(icon) ? 'brightness(0)' : undefined }} />}
              {s.name}
            </li>
          )
        })}
      </ul>
    </section>
  )
}
