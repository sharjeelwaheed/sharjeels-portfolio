import { useEffect, useRef } from 'react'

/* ─────────────────────────────────────────────────────────────
   Animated robot for the chat launcher.
   - Eyes follow the mouse; the head tilts slightly towards it.
   - Blinks, antenna light pulses, gentle idle bob (CSS, see index.css).
   Pointer tracking writes SVG transforms directly in a rAF loop that
   only runs while the eyes are still moving: no React re-renders.
───────────────────────────────────────────────────────────── */

const EYE_X = 2.2 // max pupil travel inside the visor (viewBox units)
const EYE_Y = 1.5
const TILT = 8 // max head tilt in degrees

export default function RobotIcon({ size = 34 }: { size?: number }) {
  const svgRef = useRef<SVGSVGElement>(null)
  const eyesRef = useRef<SVGGElement>(null)
  const headRef = useRef<SVGGElement>(null)

  useEffect(() => {
    const svg = svgRef.current
    const eyes = eyesRef.current
    const head = headRef.current
    if (!svg || !eyes || !head) return

    const target = { x: 0, y: 0, tilt: 0 }
    const cur = { x: 0, y: 0, tilt: 0 }
    let raf = 0

    const tick = () => {
      raf = 0
      cur.x += (target.x - cur.x) * 0.2
      cur.y += (target.y - cur.y) * 0.2
      cur.tilt += (target.tilt - cur.tilt) * 0.12
      eyes.setAttribute('transform', `translate(${cur.x.toFixed(2)} ${cur.y.toFixed(2)})`)
      head.setAttribute('transform', `rotate(${cur.tilt.toFixed(2)} 20 24)`)
      const moving =
        Math.abs(target.x - cur.x) > 0.01 || Math.abs(target.y - cur.y) > 0.01 || Math.abs(target.tilt - cur.tilt) > 0.01
      if (moving) raf = requestAnimationFrame(tick)
    }

    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') return
      const r = svg.getBoundingClientRect()
      const dx = e.clientX - (r.left + r.width / 2)
      const dy = e.clientY - (r.top + r.height / 2)
      const dist = Math.hypot(dx, dy) || 1
      // Full deflection once the cursor is ~150px away; softer when close
      const reach = Math.min(1, dist / 150)
      target.x = (dx / dist) * EYE_X * reach
      target.y = (dy / dist) * EYE_Y * reach
      target.tilt = Math.max(-1, Math.min(1, dx / 600)) * TILT
      if (!raf) raf = requestAnimationFrame(tick)
    }
    /* Look back to the centre when the mouse leaves the window */
    const onLeave = () => {
      target.x = target.y = target.tilt = 0
      if (!raf) raf = requestAnimationFrame(tick)
    }

    window.addEventListener('pointermove', onMove, { passive: true })
    document.documentElement.addEventListener('mouseleave', onLeave)
    return () => {
      window.removeEventListener('pointermove', onMove)
      document.documentElement.removeEventListener('mouseleave', onLeave)
      cancelAnimationFrame(raf)
    }
  }, [])

  return (
    <svg ref={svgRef} width={size} height={size} viewBox="0 0 40 40" fill="none" aria-hidden className="robot-bob">
      <g ref={headRef}>
        {/* Antenna */}
        <line x1="20" y1="12" x2="20" y2="6.5" stroke="#fff" strokeWidth="2" strokeLinecap="round" />
        <circle className="robot-antenna" cx="20" cy="5" r="2.6" fill="#FFE4D6" />
        {/* Ears */}
        <rect x="3.5" y="19" width="3.5" height="8" rx="1.75" fill="#fff" opacity="0.85" />
        <rect x="33" y="19" width="3.5" height="8" rx="1.75" fill="#fff" opacity="0.85" />
        {/* Head */}
        <rect x="7" y="12" width="26" height="22" rx="8" fill="#fff" />
        {/* Visor */}
        <rect x="10.5" y="16.5" width="19" height="11.5" rx="5.75" fill="#1A0F0C" />
        {/* Eyes: outer group follows the mouse, inner group blinks */}
        <g ref={eyesRef}>
          <g className="robot-eyes">
            <circle cx="16" cy="22.25" r="2.5" fill="#FF6A2B" />
            <circle cx="24" cy="22.25" r="2.5" fill="#FF6A2B" />
            <circle cx="16.8" cy="21.4" r="0.85" fill="#fff" />
            <circle cx="24.8" cy="21.4" r="0.85" fill="#fff" />
          </g>
        </g>
        {/* Smile */}
        <path d="M17 30.6 Q20 32.4 23 30.6" stroke="#FF4D00" strokeWidth="1.6" strokeLinecap="round" />
      </g>
    </svg>
  )
}
