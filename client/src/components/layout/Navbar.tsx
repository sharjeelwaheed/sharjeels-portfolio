import { useState, useEffect, useRef } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Menu, X } from 'lucide-react'
import { NAV_ITEMS } from '@/utils/constants'
import MagneticButton from '@/components/ui/MagneticButton'
import { holdScroll, scrollToTarget } from '@/lib/scroll'

export default function Navbar() {
  const [scrolled, setScrolled] = useState(false)
  const [menuOpen, setMenuOpen] = useState(false)
  const releaseRef = useRef<(() => void) | null>(null)

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 80)
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  /* While the phone menu is open the page behind it stays put, and Escape closes it */
  useEffect(() => {
    if (!menuOpen) return
    const release = (releaseRef.current = holdScroll())
    const wide = window.matchMedia('(min-width: 768px)')
    const close = () => setMenuOpen(false)
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && close()
    window.addEventListener('keydown', onKey)
    wide.addEventListener('change', close)
    return () => {
      release()
      window.removeEventListener('keydown', onKey)
      wide.removeEventListener('change', close)
    }
  }, [menuOpen])

  const scrollTo = (href: string) => {
    releaseRef.current?.()
    setMenuOpen(false)
    scrollToTarget(href)
  }

  return (
    <>
      <motion.nav
        className={`fixed top-0 left-0 right-0 z-[9990] border-b transition-[padding,background-color,border-color] duration-500 ${
          scrolled ? 'border-white/10 bg-primary/[0.97] py-4' : 'border-transparent bg-primary/0 py-6'
        }`}
        initial={{ y: -100, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ delay: 0.3, duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
      >
        <div className="max-w-7xl mx-auto px-6 flex items-center justify-between">
          {/* Logo */}
          <button
            onClick={() => scrollTo('#hero')}
            aria-label="Sharjeel, back to top"
            className="py-1.5 font-heading font-extrabold text-xl text-white hover:text-accent-orange transition-colors"
            style={{ fontFamily: "'Bricolage Grotesque', sans-serif", letterSpacing: '-0.02em' }}
          >
            <span className="gradient-text">S</span>HARJEEL
          </button>

          {/* Desktop Nav */}
          <ul className="hidden md:flex items-center gap-8">
            {NAV_ITEMS.map((item) => (
              <li key={item.href}>
                <button
                  onClick={() => scrollTo(item.href)}
                  className="py-2 text-white/60 hover:text-white text-sm font-body font-medium transition-colors relative group"
                >
                  {item.label}
                  <span className="absolute bottom-1 left-0 w-0 h-[1px] bg-gradient-accent group-hover:w-full transition-all duration-300" />
                </button>
              </li>
            ))}
          </ul>

          {/* CTA */}
          <div className="hidden md:block">
            <MagneticButton>
              <button
                onClick={() => scrollTo('#contact')}
                className="px-5 py-2 rounded-full text-sm font-body font-medium text-white border border-white/20 hover:border-accent-orange hover:shadow-neon-sm transition-all duration-300"
              >
                Get in touch
              </button>
            </MagneticButton>
          </div>

          {/* Mobile hamburger */}
          <button
            className="md:hidden text-white p-2"
            onClick={() => setMenuOpen(!menuOpen)}
            aria-label={menuOpen ? 'Close menu' : 'Open menu'}
            aria-expanded={menuOpen}
          >
            {menuOpen ? <X size={24} /> : <Menu size={24} />}
          </button>
        </div>
      </motion.nav>

      {/* Mobile Menu */}
      <AnimatePresence>
        {menuOpen && (
          <motion.div
            className="fixed inset-0 z-[9989] touch-none bg-primary/[0.98] flex flex-col items-center justify-center"
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            transition={{ duration: 0.3 }}
          >
            <ul className="flex flex-col items-center gap-8">
              {NAV_ITEMS.map((item, i) => (
                <motion.li
                  key={item.href}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: i * 0.07 }}
                >
                  <button
                    onClick={() => scrollTo(item.href)}
                    className="font-heading font-bold text-4xl text-white hover:text-accent-orange transition-colors"
                  >
                    {item.label}
                  </button>
                </motion.li>
              ))}
            </ul>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  )
}
