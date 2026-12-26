import { useLayoutEffect, type RefObject } from 'react'

/** Sizes `text` so it fills `box` exactly. Re-fits when the box changes and once fonts have loaded. */
export function useFitText(box: RefObject<HTMLElement | null>, text: RefObject<HTMLElement | null>, max = Infinity) {
  useLayoutEffect(() => {
    const b = box.current
    const t = text.current
    if (!b || !t) return
    const fit = () => {
      t.style.setProperty('font-size', '100px')
      const size = (b.clientWidth / (t.scrollWidth || 1)) * 100
      t.style.setProperty('font-size', `${Math.min(size, max)}px`)
    }
    fit()
    document.fonts?.ready.then(fit)
    const ro = new ResizeObserver(fit)
    ro.observe(b)
    return () => ro.disconnect()
  }, [box, text, max])
}
