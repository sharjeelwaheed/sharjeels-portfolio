import type Lenis from '@studio-freight/lenis'

const getLenis = () => (window as unknown as { lenis?: Lenis }).lenis

/** Stops the page from scrolling until the returned function is called */
export function holdScroll() {
  const lenis = getLenis()
  const root = document.documentElement
  let held = true
  lenis?.stop()
  root.style.overflow = 'hidden'
  return () => {
    if (!held) return
    held = false
    root.style.overflow = ''
    lenis?.start()
  }
}

/* Starts and stops gently, so a long jump doesn't lurch */
const easeInOut = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2)

/** Smooth-scroll to a selector, element or y position. Longer trips take a little longer unless `seconds` is given.
    Resolves on arrival, or when `signal` aborts. */
export function scrollToTarget(target: string | HTMLElement | number, signal?: AbortSignal, seconds?: number): Promise<void> {
  return new Promise((resolve) => {
    const el = typeof target === 'string' ? document.querySelector<HTMLElement>(target) : target
    if (el === null) return resolve()
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const lenis = getLenis()
    if (reduced || !lenis) {
      if (typeof el === 'number') window.scrollTo(0, el)
      else el.scrollIntoView()
      return resolve()
    }
    const far = Math.abs(typeof el === 'number' ? el - window.scrollY : el.getBoundingClientRect().top)
    const duration = seconds ?? Math.min(1.8, 0.9 + far / 9000)
    const done = () => {
      window.clearTimeout(timer)
      resolve()
    }
    /* onComplete does not fire if the visitor interrupts the scroll */
    const timer = window.setTimeout(done, duration * 1000 + 400)
    signal?.addEventListener('abort', () => {
      lenis.scrollTo(window.scrollY, { immediate: true })
      done()
    }, { once: true })
    lenis.scrollTo(el, { duration, easing: easeInOut, force: true, onComplete: done })
  })
}
