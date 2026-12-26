import { useEffect, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { heroSettled } from '@/lib/pictures'
import { letterReveal, letterContainer } from '@/utils/animations'

const LETTERS = 'SHARJEEL'.split('')
const HOLD_MS = 1500
const LONGEST_MS = 4500 // on a very slow line, open anyway and let the photo fade in when it comes

interface Props {
  onComplete: () => void
}

/* Shown once per visit. The page mounts behind it, and it lifts once the hero photo is ready. */
export default function LoadingScreen({ onComplete }: Props) {
  const [up, setUp] = useState(true)

  useEffect(() => {
    let here = true
    const wait = (ms: number) => new Promise<void>((done) => window.setTimeout(done, ms))
    Promise.all([wait(HOLD_MS), Promise.race([heroSettled, wait(LONGEST_MS)])]).then(() => {
      if (!here) return
      setUp(false)
      sessionStorage.setItem('visited', '1')
      onComplete()
    })
    return () => {
      here = false
    }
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
