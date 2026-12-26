import { useEffect, useRef } from 'react'
import { agentCursor, useAgent } from '@/lib/agent'

/* The agent's own cursor. It chases whatever element the agent is working on,
   frame by frame, so it stays put on the element while the page scrolls. */
export default function AgentCursor() {
  const ref = useRef<HTMLDivElement>(null)
  const { status } = useAgent()
  const acting = status === 'acting'

  useEffect(() => {
    const node = ref.current
    if (!node || !acting) return
    /* Sets off from the robot in the corner */
    let x = window.innerWidth - 60
    let y = window.innerHeight - 60
    let raf = 0
    const tick = () => {
      const r = agentCursor.el?.getBoundingClientRect()
      const tx = r ? Math.min(window.innerWidth - 40, Math.max(20, r.left + Math.min(r.width * 0.6, 420))) : x
      const ty = r ? Math.min(window.innerHeight - 60, Math.max(20, r.top + r.height * 0.55)) : y
      x += (tx - x) * 0.11
      y += (ty - y) * 0.11
      /* Near the right edge the name tag moves to the other side of the arrow */
      node.dataset.side = x > window.innerWidth - 190 ? 'left' : 'right'
      node.style.transform = `translate3d(${x}px, ${y}px, 0) scale(${agentCursor.press ? 0.82 : 1})`
      node.style.opacity = agentCursor.visible ? '1' : '0'
      raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => {
      cancelAnimationFrame(raf)
      node.style.opacity = '0'
    }
  }, [acting])

  return (
    <div ref={ref} aria-hidden className="group fixed left-0 top-0 z-[9996] pointer-events-none opacity-0 origin-top-left transition-opacity duration-300">
      <svg width="34" height="38" viewBox="0 0 34 38" className="drop-shadow-lg">
        <path d="M3 3 L30 17 L18 20.5 L12.5 33 Z" fill="#E0183C" stroke="#fff" strokeWidth="3" strokeLinejoin="round" />
      </svg>
      <span className="absolute left-6 top-8 group-data-[side=left]:left-auto group-data-[side=left]:right-6 whitespace-nowrap rounded-full bg-crimson px-3.5 py-1.5 text-sm font-semibold text-white">Sharjeel’s assistant</span>
    </div>
  )
}
