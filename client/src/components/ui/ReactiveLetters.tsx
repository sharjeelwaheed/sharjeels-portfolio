import { useEffect, useRef } from 'react'
import { motion } from 'framer-motion'

const EASE = [0.16, 1, 0.3, 1] as const
const HEAVY = 800
const LIGHT = 260

/* Letters rise out of their own masks, then thin out as the pointer passes
   over them. With `glow` they also turn red near the pointer, and a ripple of
   colour runs through them while it is away. The weight is a real axis of the variable font, written straight
   to the DOM in a loop that only runs while something is still changing. */
export default function ReactiveLetters({ text, show, delay = 0, glow = false }: { text: string; show: boolean; delay?: number; glow?: boolean }) {
  const rootRef = useRef<HTMLSpanElement>(null)

  useEffect(() => {
    const root = rootRef.current
    if (!root || window.matchMedia('(prefers-reduced-motion: reduce), (hover: none)').matches) return
    const letters = Array.from(root.querySelectorAll<HTMLElement>('[data-letter]'))
    const weight = letters.map(() => HEAVY)
    let px = -9999
    let py = -9999
    let raf = 0
    const tick = () => {
      raf = 0
      const rects = letters.map((l) => l.getBoundingClientRect())
      let moving = false
      letters.forEach((l, i) => {
        const r = rects[i]
        const reach = r.height * 0.85
        const d = Math.hypot(px - (r.left + r.width / 2), py - (r.top + r.height / 2))
        const near = Math.max(0, 1 - d / reach)
        const goal = HEAVY - (HEAVY - LIGHT) * near * near * (3 - 2 * near)
        weight[i] += (goal - weight[i]) * 0.16
        if (Math.abs(goal - weight[i]) > 1) moving = true
        l.style.fontWeight = String(Math.round(weight[i]))
        if (glow) {
          const heat = (HEAVY - weight[i]) / (HEAVY - LIGHT)
          l.style.color = heat > 0.02 ? `color-mix(in oklab, #FF2D4F ${Math.round(heat * 100)}%, #ffffff)` : ''
        }
      })
      if (moving) raf = requestAnimationFrame(tick)
    }
    const onMove = (e: PointerEvent) => {
      /* The footer waits underneath the page, so the pointer can be over the word long before it shows */
      if (root.closest('[data-live="off"]')) return
      const r = root.getBoundingClientRect()
      const was = py
      px = e.clientX
      py = e.clientY
      /* Ignore the pointer while it is nowhere near the word */
      const close = (y: number) => y > r.top - r.height && y < r.bottom + r.height
      if ((close(py) || close(was)) && !raf) raf = requestAnimationFrame(tick)
    }
    window.addEventListener('pointermove', onMove, { passive: true })
    return () => {
      window.removeEventListener('pointermove', onMove)
      cancelAnimationFrame(raf)
    }
  }, [text, glow])

  return (
    <span ref={rootRef} className="inline-flex" aria-hidden>
      {Array.from(text).map((ch, i) => (
        <span key={i} className={`mask-letter ${glow ? 'hero-ripple-solid' : ''}`} style={glow ? { animationDelay: `${2 + i * 0.09}s` } : undefined}>
          <motion.span
            data-letter
            className="inline-block"
            initial={{ y: '125%', rotate: 7 }}
            animate={show ? { y: '0%', rotate: 0 } : {}}
            transition={{ delay: delay + i * 0.045, duration: 1.15, ease: EASE }}
          >
            {ch}
          </motion.span>
        </span>
      ))}
    </span>
  )
}
