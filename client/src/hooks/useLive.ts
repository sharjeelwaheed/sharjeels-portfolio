import { useEffect, type RefObject } from 'react'

/** Marks `target` with data-live="off" while `watch` is away from the screen.
    index.css pauses the endless animations inside it, so they cost nothing there. */
export function useLive(target: RefObject<HTMLElement | null>, watch: RefObject<HTMLElement | null> = target, rootMargin = '0px') {
  useEffect(() => {
    const el = target.current
    const at = watch.current
    if (!el || !at) return
    const io = new IntersectionObserver(([e]) => {
      el.dataset.live = e.isIntersecting ? 'on' : 'off'
    }, { rootMargin })
    io.observe(at)
    return () => io.disconnect()
  }, [target, watch, rootMargin])
}
