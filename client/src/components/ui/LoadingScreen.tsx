import { useEffect, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { letterReveal, letterContainer } from '@/utils/animations'

const LETTERS = 'SHARJEEL'.split('')
const HOLD_MS = 1500

interface Props {
  onComplete: () => void
}

/* Shown once per visit. The page mounts behind it, so the wait is spent loading. */
export default function LoadingScreen({ onComplete }: Props) {
  const [up, setUp] = useState(true)

  useEffect(() => {
    const t = window.setTimeout(() => {
      setUp(false)
      sessionStorage.setItem('visited', '1')
      onComplete()
    }, HOLD_MS)
    return () => window.clearTimeout(t)
  }, [onComplete])

  return (
    <AnimatePresence>
      {up && (
        <motion.div
          className="fixed inset-0 z-[99999] flex items-center justify-center bg-primary"
          exit={{ scaleY: 0 }}
          transition={{ duration: 0.7, ease: [0.76, 0, 0.24, 1] }}
          style={{ transformOrigin: 'top' }}
        >
          <div
            aria-hidden
            className="absolute w-[60vmin] h-[60vmin] rounded-full pointer-events-none"
            style={{ background: 'radial-gradient(circle, rgba(214,16,52,0.34) 0%, transparent 68%)' }}
          />
          <motion.div className="relative flex gap-1 md:gap-2" variants={letterContainer} initial="hidden" animate="visible">
            {LETTERS.map((letter, i) => (
              <motion.span
                key={i}
                variants={letterReveal}
                className="inline-block font-brico font-extrabold text-5xl md:text-7xl lg:text-8xl text-white"
                style={{ letterSpacing: '-0.02em' }}
              >
                {letter}
              </motion.span>
            ))}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
