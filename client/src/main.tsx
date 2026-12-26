import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import Lenis from '@studio-freight/lenis'
import './index.css'
import App from './App'
import { AuthProvider } from './context/AuthContext'

// Smooth scroll, unless the visitor has asked their system for less motion
const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches
const lenis = new Lenis({
  lerp: 0.1, // follows the wheel at a steady rate, where a fixed duration would restart its curve on every notch
  orientation: 'vertical',
  smoothWheel: !calm,
})

// Expose lenis globally so Navbar can call lenis.scrollTo
;(window as unknown as { lenis: Lenis }).lenis = lenis

const tick = (now: number) => {
  lenis.raf(now)
  requestAnimationFrame(tick)
}
requestAnimationFrame(tick)

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <AuthProvider>
      <App />
    </AuthProvider>
  </StrictMode>
)
