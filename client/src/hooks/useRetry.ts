import { useCallback, useEffect, useRef, useState } from 'react'
import { MAX_TRIES, retryDelay } from '@/lib/pictures'

/** Asks for a picture again when its download fails, instead of leaving a broken one on the page.
    Give the <img> `attempt` as its key and pass its addresses through `at`. */
export function useRetry() {
  const [attempt, setAttempt] = useState(0)
  const timer = useRef(0)
  useEffect(() => () => window.clearTimeout(timer.current), [])

  const failed = useCallback(() => {
    if (attempt < MAX_TRIES) timer.current = window.setTimeout(() => setAttempt(attempt + 1), retryDelay(attempt))
  }, [attempt])
  /* The extra ?retry stops the browser from handing back the failed copy */
  const at = (address?: string) => (attempt ? address?.replace(/\.webp/g, `.webp?retry=${attempt}`) : address)
  return { attempt, failed, at }
}
