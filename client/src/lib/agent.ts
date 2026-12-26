import { useSyncExternalStore } from 'react'
import { makePlan, stepLabel, type ChatLine, type Step } from '@/lib/agentPlan'
import { scrollToTarget } from '@/lib/scroll'

/* ─────────────────────────────────────────────────────────────
   The agent that works on this page.
   Sections register what the agent may do to them (`registerTool`).
   `runJob` asks for a plan, then carries out each step with a second
   cursor the visitor can see. Scrolling, touching the page, Escape or
   the Stop button hands control straight back. It can fill in the
   postcard but there is no tool for sending it.
───────────────────────────────────────────────────────────── */

type StepState = 'todo' | 'now' | 'done' | 'stopped'
export type AgentState = {
  open: boolean
  status: 'idle' | 'thinking' | 'acting'
  lines: { id: number; who: 'you' | 'agent'; text: string }[]
  steps: { label: string; state: StepState }[]
  offline: boolean
}

/** Where the second cursor should be. Read every frame by <AgentCursor>, so it is not React state. */
export const agentCursor: { el: Element | null; visible: boolean; press: boolean } = { el: null, visible: false, press: false }

let state: AgentState = { open: false, status: 'idle', lines: [], steps: [], offline: false }
const listeners = new Set<() => void>()
const set = (patch: Partial<AgentState>) => {
  state = { ...state, ...patch }
  listeners.forEach((l) => l())
}
const subscribe = (l: () => void) => {
  listeners.add(l)
  return () => listeners.delete(l)
}
export const useAgent = () => useSyncExternalStore(subscribe, () => state)
export const setAgentOpen = (open: boolean) => set({ open })

/* ── What a tool can use while it runs. Every wait rejects once the job is stopped. ── */
export type AgentCtx = {
  signal: AbortSignal
  sleep: (ms: number) => Promise<void>
  scrollTo: (t: string | HTMLElement | number, duration?: number) => Promise<void>
  /** Move the cursor to an element and wait for it to arrive */
  point: (el: Element | null | undefined) => Promise<void>
  /** Move there and press */
  tap: (el: Element | null | undefined) => Promise<void>
  type: (text: string, write: (soFar: string) => void) => Promise<void>
}

type Tool = (step: Step, ctx: AgentCtx) => Promise<void>
const tools = new Map<Step['tool'], Tool>()
export function registerTool<T extends Step['tool']>(name: T, run: (step: Extract<Step, { tool: T }>, ctx: AgentCtx) => Promise<void>) {
  tools.set(name, run as unknown as Tool)
  return () => {
    tools.delete(name)
  }
}

registerTool('go_to', async (s, ctx) => {
  /* A section that plays out over the scroll can say where to stop, and what to point at */
  const at = (what: string) => document.querySelector<HTMLElement>(`#${s.section} ${what}`)
  const stop = at('[data-agent-stop]')
  await ctx.scrollTo(stop ?? `#${s.section}`, stop ? 3 : undefined)
  await ctx.point(at('[data-agent-point]') ?? at('h2'))
  await ctx.sleep(500)
})

function makeCtx(signal: AbortSignal): AgentCtx {
  const check = () => {
    if (signal.aborted) throw new DOMException('stopped', 'AbortError')
  }
  const sleep = (ms: number) =>
    new Promise<void>((resolve, reject) => {
      if (signal.aborted) return reject(new DOMException('stopped', 'AbortError'))
      const t = window.setTimeout(resolve, ms)
      signal.addEventListener('abort', () => {
        window.clearTimeout(t)
        reject(new DOMException('stopped', 'AbortError'))
      }, { once: true })
    })
  const point: AgentCtx['point'] = async (el) => {
    check()
    if (!el) return
    agentCursor.el = el
    agentCursor.visible = true
    await sleep(750)
  }
  return {
    signal,
    sleep,
    point,
    scrollTo: async (t, duration) => {
      await scrollToTarget(t, signal, duration)
      check()
    },
    tap: async (el) => {
      await point(el)
      agentCursor.press = true
      await sleep(160)
      agentCursor.press = false
    },
    type: async (text, write) => {
      const pace = Math.min(38, 2600 / text.length)
      for (let i = 1; i <= text.length; i++) {
        write(text.slice(0, i))
        await sleep(pace)
      }
    },
  }
}

let job: AbortController | null = null
let nextId = 1
const say = (who: 'you' | 'agent', text: string) => set({ lines: [...state.lines, { id: nextId++, who, text }] })

export function stopJob() {
  job?.abort()
}

export async function runJob(raw: string) {
  const text = raw.trim().slice(0, 500)
  if (!text || state.status !== 'idle') return
  const ctrl = new AbortController()
  job = ctrl
  say('you', text)
  set({ status: 'thinking', steps: [] })

  const takeOver = (e: Event) => {
    if (e instanceof KeyboardEvent ? e.key === 'Escape' : !(e.target as Element | null)?.closest?.('.agent-ui')) ctrl.abort()
  }
  const events = ['wheel', 'touchstart', 'pointerdown', 'keydown'] as const

  try {
    const history: ChatLine[] = state.lines.map((l) => ({ role: l.who === 'you' ? 'user' : 'assistant', content: l.text }))
    const plan = await makePlan(history, ctrl.signal)
    say('agent', plan.say)
    set({ offline: plan.offline, steps: plan.steps.map((s) => ({ label: stepLabel(s), state: 'todo' })) })
    if (!plan.steps.length) {
      set({ open: true })
      return
    }

    set({ status: 'acting', open: false })
    events.forEach((e) => window.addEventListener(e, takeOver, { passive: true }))
    const ctx = makeCtx(ctrl.signal)
    await ctx.sleep(500)
    for (let i = 0; i < plan.steps.length; i++) {
      const mark = (s: StepState) => set({ steps: state.steps.map((x, j) => (j === i ? { ...x, state: s } : x)) })
      mark('now')
      await tools.get(plan.steps[i].tool)?.(plan.steps[i], ctx)
      mark('done')
      await ctx.sleep(i < plan.steps.length - 1 ? 1100 : 500)
    }
  } catch {
    set({ steps: state.steps.map((s) => (s.state === 'done' ? s : { ...s, state: 'stopped' })) })
  } finally {
    events.forEach((e) => window.removeEventListener(e, takeOver))
    agentCursor.visible = false
    agentCursor.press = false
    agentCursor.el = null
    job = null
    set({ status: 'idle' })
  }
}
