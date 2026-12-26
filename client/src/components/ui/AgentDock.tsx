import { useEffect, useRef, useState, type FormEvent } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { ArrowUp, Check, Minus, X } from 'lucide-react'
import RobotIcon from '@/components/ui/RobotIcon'
import { runJob, setAgentOpen, stopJob, useAgent } from '@/lib/agent'

const EASE = [0.16, 1, 0.3, 1] as const
const STARTERS = ['Show me your AI work', 'What do you build with?', 'Help me write to Sharjeel']

/* The assistant's corner: a launcher, a conversation, and while it works a
   list of its steps with a Stop button that is always in reach. */
export default function AgentDock() {
  const { open, status, lines, steps, offline } = useAgent()
  const [text, setText] = useState('')
  const listRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)
  const launcherRef = useRef<HTMLButtonElement>(null)
  const [justRan, setJustRan] = useState(false)
  const acting = status === 'acting'
  const busy = status !== 'idle'
  const lastSaid = [...lines].reverse().find((l) => l.who === 'agent')?.text
  const showRun = !open && (busy || (justRan && !!lastSaid))

  useEffect(() => {
    listRef.current?.scrollTo({ top: listRef.current.scrollHeight })
  }, [lines, status, open])

  useEffect(() => {
    if (open) inputRef.current?.focus({ preventScroll: true })
  }, [open])

  /* Leave the finished step list up for a moment */
  useEffect(() => {
    if (!busy) {
      const t = window.setTimeout(() => setJustRan(false), 5000)
      return () => window.clearTimeout(t)
    }
    const t = window.setTimeout(() => setJustRan(true), 0)
    return () => window.clearTimeout(t)
  }, [busy])

  const close = () => {
    setAgentOpen(false)
    launcherRef.current?.focus({ preventScroll: true })
  }
  const submit = (e: FormEvent) => {
    e.preventDefault()
    if (!text.trim() || busy) return
    runJob(text)
    setText('')
  }

  return (
    <div className="agent-ui fixed right-4 bottom-4 md:right-6 md:bottom-6 z-[9995] flex flex-col items-end gap-3 font-body text-white" data-lenis-prevent>
      <AnimatePresence mode="popLayout">
        {showRun && (
          <motion.div
            key="run"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 12 }}
            transition={{ duration: 0.45, ease: EASE }}
            className="w-[min(21rem,calc(100vw-2rem))] rounded-2xl border border-white/10 bg-surface p-4 shadow-2xl"
            role="status"
          >
            <p className={`text-[15px] leading-snug ${acting ? 'hidden md:block' : ''}`}>{status === 'thinking' ? 'Working out the steps…' : lastSaid}</p>
            {steps.length > 0 && status !== 'thinking' && (
              <ol className={`flex flex-col gap-1.5 ${acting ? 'md:mt-3' : 'mt-3'}`}>
                {steps.map((s, i) => (
                  <li key={i} className={`${acting && s.state !== 'now' ? 'hidden md:flex' : 'flex'} items-center gap-2.5 rounded-xl px-2.5 py-2 text-[15px] font-medium transition-colors duration-300 ${s.state === 'now' ? 'bg-crimson' : ''} ${s.state === 'todo' ? 'text-white/60' : ''}`}>
                    <span className="grid h-5 w-5 place-items-center">
                      {s.state === 'done' ? <Check size={18} strokeWidth={3} aria-label="Done" /> : s.state === 'stopped' ? <Minus size={18} strokeWidth={3} aria-label="Stopped" /> : <span className="tabular-nums">{i + 1}</span>}
                    </span>
                    {s.label}
                  </li>
                ))}
              </ol>
            )}
            {busy ? (
              <button type="button" onClick={stopJob} className="btn mt-3 w-full !min-h-[2.75rem] bg-white text-ink">Stop</button>
            ) : (
              steps.some((s) => s.state === 'stopped') && <p className="mt-2 px-2.5 text-[15px]">Stopped. The page is yours.</p>
            )}
          </motion.div>
        )}

        {open && (
          <motion.div
            key="panel"
            role="dialog"
            aria-label="Sharjeel’s assistant"
            onKeyDown={(e) => e.key === 'Escape' && close()}
            initial={{ opacity: 0, y: 30, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 20, scale: 0.97 }}
            transition={{ duration: 0.4, ease: EASE }}
            style={{ transformOrigin: '100% 100%' }}
            className="flex w-[min(24rem,calc(100vw-2rem))] h-[min(32rem,calc(100svh-7.5rem))] flex-col overflow-hidden rounded-2xl border border-white/10 bg-surface shadow-2xl"
          >
            <div className="flex items-center gap-3 border-b border-white/10 bg-white/5 px-4 py-3">
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-gradient-accent"><RobotIcon size={27} /></span>
              <p className="font-heading font-semibold leading-tight">Sharjeel’s assistant</p>
            </div>
            <div ref={listRef} className="flex-1 overflow-y-auto p-4 flex flex-col gap-3" aria-live="polite">
              <p className="self-start max-w-[88%] rounded-2xl rounded-bl bg-white/10 px-4 py-2.5 text-[15px] leading-snug">Hi. Ask me about Sharjeel’s work, or tell me what you need and I’ll fill in the message to him for you.</p>
              {lines.map((l) => (
                <p key={l.id} className={`max-w-[88%] rounded-2xl px-4 py-2.5 text-[15px] leading-snug ${l.who === 'you' ? 'self-end rounded-br bg-crimson' : 'self-start rounded-bl bg-white/10'}`}>
                  {l.text}
                </p>
              ))}
              {status === 'thinking' && <p className="self-start rounded-2xl rounded-bl bg-white/10 px-4 py-2.5 text-[15px]">Working out the steps…</p>}
              {offline && !busy && <p className="text-sm text-white/70">The language model can’t be reached right now, so I’m going by keywords. Short requests work best.</p>}
              {!lines.length && (
                <div className="mt-2 flex flex-col items-start gap-2">
                  {STARTERS.map((s) => (
                    <button key={s} type="button" onClick={() => runJob(s)} className="min-h-[2.75rem] rounded-full border border-white/20 px-4 text-[15px] transition-colors hover:border-white hover:bg-white/10">{s}</button>
                  ))}
                </div>
              )}
            </div>
            <form onSubmit={submit} className="flex items-center gap-2 border-t border-white/10 p-2.5">
              <label htmlFor="dock-job" className="sr-only">Message the assistant</label>
              <input
                id="dock-job"
                ref={inputRef}
                value={text}
                maxLength={500}
                onChange={(e) => setText(e.target.value)}
                autoComplete="off"
                placeholder="Type a job or a question"
                className="min-w-0 flex-1 bg-transparent px-3 py-2.5 text-base placeholder:text-white/60 outline-none focus-visible:outline-none"
              />
              <button type="submit" disabled={busy || !text.trim()} aria-label="Send" className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-crimson text-white transition-opacity disabled:opacity-40">
                <ArrowUp size={20} strokeWidth={2.5} />
              </button>
            </form>
          </motion.div>
        )}
      </AnimatePresence>

      {!acting && (
        <motion.button
          ref={launcherRef}
          type="button"
          onClick={() => (open ? close() : setAgentOpen(true))}
          aria-expanded={open}
          aria-label={open ? 'Close the assistant' : 'Open the assistant'}
          className="grid h-14 w-14 place-items-center rounded-full bg-gradient-accent text-white shadow-2xl"
          whileHover={{ scale: 1.06, rotate: -4 }}
          whileTap={{ scale: 0.94 }}
          initial={{ scale: 0 }}
          animate={{ scale: 1 }}
        >
          {open ? <X size={22} /> : <RobotIcon size={36} />}
        </motion.button>
      )}
    </div>
  )
}
