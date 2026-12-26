import { useEffect, useRef, useState, type CSSProperties } from 'react'
import { useRetry } from '@/hooks/useRetry'
import { BLURS } from '@/lib/blurs'
import { arrived, takeTurn } from '@/lib/pictures'

interface Props {
  src: string
  srcSet?: string
  sizes?: string
  alt?: string
  /** Must position the box: `relative` or `absolute` */
  className: string
  style?: CSSProperties
  /** Which part of the picture to keep when it is cropped */
  position?: string
  /** Called once, when the picture is in or its first download has failed */
  onSettled?: () => void
}

/* A picture below the hero. It waits its turn, or loads at once if you are about to reach it.
   Until it is in you see a soft copy of it, never an empty space or a broken-picture icon. */
export default function Pic({ src, srcSet, sizes, alt = '', className, style, position = 'center', onSettled }: Props) {
  const box = useRef<HTMLSpanElement>(null)
  const endTurn = useRef(() => {})
  const told = useRef(false)
  const [go, setGo] = useState(() => arrived.has(src))
  const [shown, setShown] = useState(go)
  const [covered, setCovered] = useState(go) // fully faded in, so the soft copy can go
  const { attempt, failed, at } = useRetry()
  const blur = BLURS[src] ?? BLURS[src.replace('.webp', '-900.webp')]

  useEffect(() => {
    if (arrived.has(src) || !box.current) return
    endTurn.current = takeTurn(() => setGo(true))
    const near = new IntersectionObserver(
      ([e]) => {
        if (!e.isIntersecting) return
        near.disconnect()
        setGo(true)
      },
      { rootMargin: '25% 0px' },
    )
    near.observe(box.current)
    return () => {
      near.disconnect()
      endTurn.current()
    }
  }, [src])

  const settled = () => {
    endTurn.current()
    if (!told.current) onSettled?.()
    told.current = true
  }

  return (
    <span ref={box} className={`block overflow-hidden ${className}`} style={style}>
      {blur && !covered && <span aria-hidden className="absolute inset-0 scale-110 blur-lg" style={{ background: `url(${blur}) ${position} / cover` }} />}
      {go && (
        <img
          key={attempt}
          src={at(src)}
          srcSet={at(srcSet)}
          sizes={sizes}
          alt={alt}
          draggable={false}
          onLoad={() => {
            arrived.add(src)
            setShown(true)
            settled()
          }}
          onError={() => {
            failed()
            settled()
          }}
          onTransitionEnd={() => setCovered(true)}
          className="absolute inset-0 h-full w-full object-cover transition-opacity duration-500"
          style={{ objectPosition: position, opacity: shown ? 1 : 0 }}
        />
      )}
    </span>
  )
}
