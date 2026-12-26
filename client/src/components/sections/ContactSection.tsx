import { useEffect, useRef, useState, type FormEvent } from 'react'
import { motion, useMotionValue, useReducedMotion, useSpring, AnimatePresence } from 'framer-motion'
import { Check, Copy } from 'lucide-react'
import { SOCIAL_LINKS } from '@/utils/constants'
import { registerTool } from '@/lib/agent'
import { NEEDS, TIMINGS, type Need, type Timing } from '@/lib/agentPlan'
import cutoutImg from '@/assets/images/sharjeel-portrait-cutout-1440.webp'

const EASE = [0.16, 1, 0.3, 1] as const

type Draft = { need: Need | null; timing: Timing | null; name: string; message: string }
const EMPTY: Draft = { need: null, timing: null, name: '', message: '' }
type Sent = 'whatsapp' | 'email' | null

/* What actually gets sent, and what the postcard shows */
function letter(d: Draft) {
  const facts = [d.need && `What I need: ${d.need.toLowerCase()}`, d.timing && `When: ${d.timing.toLowerCase()}`].filter(Boolean)
  return ['Hi Sharjeel,', d.message.trim(), facts.join('\n'), d.name.trim() && `From ${d.name.trim()}`].filter(Boolean).join('\n\n')
}

function Choice<T extends string>({ legend, name, options, value, onPick }: { legend: string; name: string; options: readonly T[]; value: T | null; onPick: (v: T) => void }) {
  return (
    <fieldset>
      <legend className="text-xl font-bold tracking-[-0.02em]">{legend}</legend>
      <div className="mt-3 flex flex-wrap gap-2">
        {options.map((o) => (
          <label key={o} data-option={o} className="relative cursor-pointer">
            <input type="radio" name={name} value={o} checked={value === o} onChange={() => onPick(o)} className="peer absolute inset-0 opacity-0 cursor-pointer" />
            <span className="btn !min-h-[2.9rem] bg-white/60 shadow-[inset_0_0_0_1.5px_rgba(27,11,14,0.45)] hover:bg-white peer-checked:bg-crimson peer-checked:text-white peer-checked:shadow-none peer-focus-visible:outline peer-focus-visible:outline-[3px] peer-focus-visible:outline-offset-[3px]">{o}</span>
          </label>
        ))}
      </div>
    </fieldset>
  )
}

function Postcard({ draft, sent }: { draft: Draft; sent: Sent }) {
  const reduced = useReducedMotion() ?? false
  const rx = useSpring(useMotionValue(0), { stiffness: 120, damping: 16 })
  const ry = useSpring(useMotionValue(0), { stiffness: 120, damping: 16 })
  const body = letter(draft)
  /* Long messages get smaller handwriting so they still fit the card */
  const size = body.length > 420 ? 0.62 : body.length > 260 ? 0.74 : body.length > 170 ? 0.86 : 1
  const empty = !draft.message.trim() && !draft.name.trim() && !draft.need && !draft.timing

  return (
    <div style={{ perspective: 1400 }}>
      <motion.div
        style={{ rotateX: rx, rotateY: ry }}
        onPointerMove={(e) => {
          if (reduced || e.pointerType !== 'mouse') return
          const r = e.currentTarget.getBoundingClientRect()
          ry.set(((e.clientX - r.left) / r.width - 0.5) * 14)
          rx.set(((e.clientY - r.top) / r.height - 0.5) * -12)
        }}
        onPointerLeave={() => {
          rx.set(0)
          ry.set(0)
        }}
      >
        <motion.div
          className="relative grid aspect-[3/2] w-full grid-cols-[1.35fr_1fr] rounded-md bg-[#FFFDF8] p-[5%] shadow-[0_50px_80px_-40px_rgba(75,11,26,0.7)]"
          initial={reduced ? false : { rotate: 9, y: 90, opacity: 0 }}
          whileInView={{ rotate: -2.5, y: 0, opacity: 1 }}
          viewport={{ once: true, amount: 0.3 }}
          transition={{ duration: 1.1, ease: EASE }}
        >
          <div className="min-w-0 overflow-hidden border-r-2 border-ink/20 pr-[6%]">
            <p className="font-hand whitespace-pre-line break-words text-wine leading-[1.02]" style={{ fontSize: `calc(${size} * clamp(1.15rem, 2.05vw, 1.9rem))` }}>
              {empty ? 'Hi Sharjeel,\n\nYour message writes itself here as you fill in the form.' : body}
            </p>
          </div>
          <div className="flex flex-col justify-between pl-[9%]">
            <div className="relative self-end w-[56%]">
              <div className="stamp">
                <div className="aspect-[4/5] overflow-hidden bg-[radial-gradient(circle_at_70%_45%,#D5173A,#5A0818_85%)]">
                  <img src={cutoutImg} alt="" loading="lazy" className="h-full w-full object-cover" style={{ objectPosition: '51% 0' }} />
                </div>
              </div>
              {/* The post office cancels the stamp once it is sent */}
              <svg aria-hidden viewBox="0 0 160 70" className="absolute -left-[62%] top-[34%] w-[150%] -rotate-12 text-ink" fill="none" stroke="currentColor" strokeWidth="4">
                {[8, 24, 40, 56].map((y, i) => (
                  <motion.path key={y} d={`M2 ${y} q 13 -10 26 0 t 26 0 t 26 0 t 26 0 t 26 0 t 26 0`} initial={{ pathLength: 0, opacity: 0 }} animate={sent ? { pathLength: 1, opacity: 0.85 } : { pathLength: 0, opacity: 0 }} transition={{ duration: 0.35, delay: i * 0.05 }} />
                ))}
              </svg>
            </div>
            <address className="not-italic text-[clamp(0.8rem,1.25vw,1.15rem)] font-semibold leading-tight">
              {['Sharjeel Pawar', 'Gujranwala', 'Pakistan'].map((l) => (
                <span key={l} className="block border-b-2 border-ink/20 py-[0.45em]">{l}</span>
              ))}
            </address>
          </div>
        </motion.div>
      </motion.div>
    </div>
  )
}

export default function ContactSection() {
  const [draft, setDraft] = useState<Draft>(EMPTY)
  const [error, setError] = useState('')
  const [sent, setSent] = useState<Sent>(null)
  const [copied, setCopied] = useState(false)
  const formRef = useRef<HTMLFormElement>(null)
  const patch = (p: Partial<Draft>) => {
    setDraft((d) => ({ ...d, ...p }))
    setSent(null)
    setCopied(false)
    if (p.message) setError('')
  }

  useEffect(
    () =>
      registerTool('fill_postcard', async (step, ctx) => {
        const at = (sel: string) => formRef.current?.querySelector<HTMLElement>(sel) ?? null
        setSent(null)
        setError('')
        const form = formRef.current
        if (!form) return
        await ctx.scrollTo(form.getBoundingClientRect().top + window.scrollY - 120)
        if (step.need) {
          await ctx.tap(at(`[data-option="${step.need}"]`))
          setDraft((d) => ({ ...d, need: step.need! }))
        }
        if (step.timing) {
          await ctx.tap(at(`[data-option="${step.timing}"]`))
          setDraft((d) => ({ ...d, timing: step.timing! }))
        }
        if (step.message) {
          await ctx.tap(at('#pc-message'))
          await ctx.type(step.message, (message) => setDraft((d) => ({ ...d, message })))
        }
        if (step.name) {
          await ctx.tap(at('#pc-name'))
          await ctx.type(step.name, (name) => setDraft((d) => ({ ...d, name })))
        }
        await ctx.point(at('[type="submit"]'))
      }),
    [],
  )

  const send = (via: 'whatsapp' | 'email') => {
    if (draft.message.trim().length < 10) {
      setError('Write a line or two first, so I know what you’re after.')
      formRef.current?.querySelector<HTMLTextAreaElement>('#pc-message')?.focus()
      return
    }
    const body = letter(draft)
    if (via === 'whatsapp') window.open(`${SOCIAL_LINKS.whatsapp}?text=${encodeURIComponent(body)}`, '_blank', 'noopener')
    else window.location.href = `mailto:${SOCIAL_LINKS.email}?subject=${encodeURIComponent(`${draft.need && draft.need !== 'Not sure yet' ? draft.need : 'Project'}${draft.name.trim() ? ` for ${draft.name.trim()}` : ''}`)}&body=${encodeURIComponent(body)}`
    setSent(via)
  }
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(letter(draft))
      setCopied(true)
    } catch {
      setError('Your browser blocked copying. Select the text on the postcard instead.')
    }
  }

  const field = 'mt-2 w-full border-0 border-b-2 border-ink/50 bg-transparent py-3 text-2xl font-medium tracking-[-0.02em] placeholder:text-ink/60 outline-none focus-visible:outline-none focus:border-crimson transition-colors'

  return (
    <section id="contact" className="relative z-10 [overflow-x:clip] bg-sand font-brico text-ink py-24 md:py-36 rounded-b-[2rem] md:rounded-b-[3.5rem]">
      <div className="gutter">
        <h2 className="display display-xl max-w-[12ch]">Send a postcard to Gujranwala</h2>

        <div className="mt-14 md:mt-24 grid gap-16 lg:grid-cols-[1fr_1.05fr] lg:gap-20 items-start">
          <form
            ref={formRef}
            noValidate
            onSubmit={(e: FormEvent) => {
              e.preventDefault()
              send('whatsapp')
            }}
            className="flex flex-col gap-9 scroll-mt-28"
          >
            <Choice legend="What do you need?" name="need" options={NEEDS} value={draft.need} onPick={(need) => patch({ need })} />
            <Choice legend="When do you need it?" name="timing" options={TIMINGS} value={draft.timing} onPick={(timing) => patch({ timing })} />

            <div>
              <label htmlFor="pc-message" className="text-xl font-bold tracking-[-0.02em]">What’s it for?</label>
              <textarea
                id="pc-message"
                rows={4}
                maxLength={600}
                value={draft.message}
                onChange={(e) => patch({ message: e.target.value })}
                aria-invalid={!!error}
                aria-describedby={error ? 'pc-error' : undefined}
                placeholder="I run a café and want people to order online"
                className={`${field} resize-none`}
              />
              {error && <p id="pc-error" role="alert" className="mt-2 text-lg font-semibold text-crimson">{error}</p>}
            </div>

            <div>
              <label htmlFor="pc-name" className="text-xl font-bold tracking-[-0.02em]">Your name</label>
              <input id="pc-name" autoComplete="name" maxLength={60} value={draft.name} onChange={(e) => patch({ name: e.target.value })} className={field} />
            </div>

            <div>
              <div className="flex flex-wrap gap-2.5">
                <button type="submit" className="btn btn-red !min-h-[3.75rem] !px-8 !text-xl">
                  <span className="roll"><span data-text="Send on WhatsApp">Send on WhatsApp</span></span>
                </button>
                <button type="button" onClick={() => send('email')} className="btn btn-line !min-h-[3.75rem] !px-8 !text-xl">Send by email</button>
              </div>
              <div aria-live="polite">
                <AnimatePresence>
                  {sent && (
                    <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="mt-5 max-w-[32rem] text-lg leading-snug">
                      <p>
                        {sent === 'whatsapp' ? 'WhatsApp should open in a new tab with your message ready.' : 'Your email app should open with your message ready.'} Press send there and it reaches me. If nothing opened, copy the message and send it to {sent === 'whatsapp' ? SOCIAL_LINKS.whatsappDisplay : SOCIAL_LINKS.email}.
                      </p>
                      <button type="button" onClick={copy} className="mt-3 inline-flex min-h-[2.75rem] items-center gap-2 font-bold underline decoration-2 underline-offset-4">
                        {copied ? <Check size={18} /> : <Copy size={18} />} {copied ? 'Copied' : 'Copy the message'}
                      </button>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            </div>
          </form>

          <div className="lg:sticky lg:top-28 order-first lg:order-none">
            <Postcard draft={draft} sent={sent} />
          </div>
        </div>
      </div>
    </section>
  )
}
