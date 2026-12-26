import api from '@/utils/api'
import { PROJECTS, type ProjectId } from '@/lib/projects'

/* ─────────────────────────────────────────────────────────────
   Planning: turn a visitor's request into a reply plus a list of
   steps. The server asks a language model. When the server can't be
   reached, a small keyword planner keeps the agent useful, and the
   interface says that is what's happening.
───────────────────────────────────────────────────────────── */

export const SECTIONS = {
  about: 'About',
  services: 'Services',
  projects: 'Projects',
  skills: 'Skills',
  contact: 'Contact',
} as const
export type SectionId = keyof typeof SECTIONS

export const SERVICE_IDS = ['fullstack', 'design', 'ai', 'backend', 'speed'] as const
export type ServiceId = (typeof SERVICE_IDS)[number]

export const SKILL_GROUPS = ['frontend', 'backend', 'database', 'language', 'tools'] as const
export type SkillGroup = (typeof SKILL_GROUPS)[number]

export const NEEDS = ['Website', 'Web app', 'AI feature', 'Interface design', 'Not sure yet'] as const
export type Need = (typeof NEEDS)[number]
export const TIMINGS = ['As soon as possible', 'In the next month or two', 'No rush'] as const
export type Timing = (typeof TIMINGS)[number]

export type Step =
  | { tool: 'go_to'; section: SectionId }
  | { tool: 'show_project'; project: ProjectId }
  | { tool: 'show_service'; service: ServiceId }
  | { tool: 'sort_skills'; group: SkillGroup }
  | { tool: 'fill_postcard'; need?: Need; timing?: Timing; name?: string; message?: string }

export type Plan = { say: string; steps: Step[]; offline: boolean }
export type ChatLine = { role: 'user' | 'assistant'; content: string }

const has = <T extends string>(list: readonly T[], v: unknown): v is T => typeof v === 'string' && (list as readonly string[]).includes(v)
const text = (v: unknown, max: number) => (typeof v === 'string' && v.trim() ? v.trim().slice(0, max) : undefined)

/** Never trust model output: keep only steps the page can really do */
export function cleanSteps(raw: unknown): Step[] {
  if (!Array.isArray(raw)) return []
  const out: Step[] = []
  for (const s of raw.slice(0, 6) as Record<string, unknown>[]) {
    if (!s || typeof s !== 'object') continue
    if (s.tool === 'go_to' && typeof s.section === 'string' && s.section in SECTIONS) out.push({ tool: 'go_to', section: s.section as SectionId })
    if (s.tool === 'show_project' && has(PROJECTS.map((p) => p.id), s.project)) out.push({ tool: 'show_project', project: s.project })
    if (s.tool === 'show_service' && has(SERVICE_IDS, s.service)) out.push({ tool: 'show_service', service: s.service })
    if (s.tool === 'sort_skills' && has(SKILL_GROUPS, s.group)) out.push({ tool: 'sort_skills', group: s.group })
    if (s.tool === 'fill_postcard')
      out.push({
        tool: 'fill_postcard',
        need: has(NEEDS, s.need) ? s.need : undefined,
        timing: has(TIMINGS, s.timing) ? s.timing : undefined,
        name: text(s.name, 60),
        message: text(s.message, 400),
      })
  }
  return out
}

export function stepLabel(s: Step): string {
  switch (s.tool) {
    case 'go_to':
      return `Go to ${SECTIONS[s.section]}`
    case 'show_project':
      return `Turn the work ring to ${PROJECTS.find((p) => p.id === s.project)?.name}`
    case 'show_service':
      return { fullstack: 'Show full stack development', design: 'Show UI and UX design', ai: 'Show AI integration', backend: 'Show backend and APIs', speed: 'Show performance work' }[s.service]
    case 'sort_skills':
      return { frontend: 'Pick out the front-end tools', backend: 'Pick out the server tools', database: 'Pick out the databases', language: 'Pick out the languages', tools: 'Pick out the everyday tools' }[s.group]
    case 'fill_postcard':
      return 'Fill in your postcard'
  }
}

/* The model sometimes adds a deadline or a name nobody gave. Keep them only if the
   visitor's own words back them up. */
const TIME_WORDS = /asap|urgent|soon|quick|rush|week|month|deadline|whenever|no hurry|time|jald|foran|haft|mah[ie]n|جلد|فور|ہفت|مہین/i
function onlyWhatWasSaid(steps: Step[], said: string): Step[] {
  return steps.map((s) =>
    s.tool === 'fill_postcard'
      ? { ...s, timing: TIME_WORDS.test(said) ? s.timing : undefined, name: s.name && said.toLowerCase().includes(s.name.toLowerCase()) ? s.name : undefined }
      : s,
  )
}

export async function makePlan(history: ChatLine[], signal: AbortSignal): Promise<Plan> {
  try {
    const { data } = await api.post('/agent', { messages: history.slice(-8) }, { signal, timeout: 20000 })
    const say = text(data?.say, 700)
    if (!say) throw new Error('empty plan')
    const said = history.filter((l) => l.role === 'user').map((l) => l.content).join(' ')
    return { say, steps: onlyWhatWasSaid(cleanSteps(data.steps), said), offline: false }
  } catch (err) {
    if (signal.aborted) throw err
    return { ...localPlan(history[history.length - 1].content), offline: true }
  }
}

/* ── Keyword planner ── */

const PROJECT_WORDS: [ProjectId, RegExp][] = [
  ['haqooqi', /haqooqi|madadgar|legal|law\b|lawyer|court|urdu/],
  ['caffero', /caffero|coffee|caf[eé]|shop|e-?commerce|store/],
  ['eduplan', /eduplan|lesson|teacher|school|education/],
  ['aurio', /aurio|music|mobile app|case study/],
  ['design', /poster|branding|graphic|design portfolio|design work/],
]
const SERVICE_WORDS: [ServiceId, RegExp][] = [
  ['ai', /\bai\b|agent|llm|chatbot|gpt/],
  ['design', /\bui\b|\bux\b|figma|interface|design/],
  ['backend', /\bapis?\b|back ?-?end|server|auth/],
  ['speed', /speed|\bfast(er)?\b|\bslow|performance|optimi[sz]/],
  ['fullstack', /full ?-?stack|web ?apps?|website/],
]
const GROUP_WORDS: [SkillGroup, RegExp][] = [
  ['frontend', /front ?-?end|react|tailwind|framer/],
  ['backend', /back ?-?end|node|express|server/],
  ['database', /database|mongo|firebase|supabase|sql/],
  ['language', /language|typescript|javascript|python/],
  ['tools', /tools?|figma|git|vite/],
]
const find = <T,>(table: [T, RegExp][], t: string) => table.find(([, re]) => re.test(t))?.[0]

/* Up to three words after "my name is", ending at a stop, an "and" or the end */
const NAME = /\bmy name(?: is|['’]s)\s+(\p{L}[\p{L}'’-]*(?:\s+(?!(?:and|i)\b)\p{L}[\p{L}'’-]*){0,2}?)(?=\s*[.,!?]|\s+(?:and|i)\b|\s*$)/iu
const nameFrom = (raw: string) => raw.match(NAME)?.[1].replace(/(^|\s)\p{L}/gu, (c) => c.toUpperCase())

/** "I need a café website, write the brief for me" → "I need a café website." */
function briefFrom(raw: string) {
  const kept = raw
    .replace(NAME, '')
    .replace(/^[\s.,!?]*(?:and\b)?\s*|[\s,]*(?:\band)?[\s.,!?]*$/gi, '')
    .split(/(?<=[.!?])\s+|,\s*|\s+(?:and|then)\s+(?=(?:write|fill|draft|send)\b)/i)
    .filter((part) => part.trim() && !/^(?:please\s+)?(?:(?:can|could) you\s+)?(?:help me\s+)?(?:to\s+)?(?:write|fill|draft|send|prepare)\b.*\b(?:brief|postcard|message|form|it|sharjeel|him)\b/i.test(part.trim()))
    .join(', ')
    .trim()
  const body = kept || raw.trim()
  return body.charAt(0).toUpperCase() + body.slice(1).replace(/[.!?,\s]*$/, '') + '.'
}

export function localPlan(raw: string): { say: string; steps: Step[] } {
  const t = raw.toLowerCase()
  const project = find(PROJECT_WORDS, t)

  if (/\b(i|we) (need|want|would like)\b|\bi'?m looking for\b|build me|make me|hire|quote|brief|postcard|write (to|a message)|contact|get in touch|draft/.test(t)) {
    const asks = /need|want|looking for|build me|make me|would like/.test(t)
    const need: Need | undefined = /\bai\b|chatbot|agent/.test(t)
      ? 'AI feature'
      : /\bapp\b|dashboard|platform|system/.test(t)
        ? 'Web app'
        : /web ?site|landing|store|shop|page/.test(t)
          ? 'Website'
          : /design|logo|figma/.test(t)
            ? 'Interface design'
            : undefined
    const timing: Timing | undefined = /asap|urgent|soon|this week/.test(t) ? 'As soon as possible' : /month/.test(t) ? 'In the next month or two' : /no rush|whenever/.test(t) ? 'No rush' : undefined
    if (!asks) return { say: 'The postcard at the bottom of the page goes straight to Sharjeel. I’ll take you there.', steps: [{ tool: 'go_to', section: 'contact' }] }
    return {
      say: 'I’ll put that on a postcard to Sharjeel. Read it over and send it yourself when it looks right.',
      steps: [{ tool: 'fill_postcard', need, timing, name: nameFrom(raw), message: briefFrom(raw) }],
    }
  }
  if (/\b(build|built|work|code|make) (it |them |things |sites |apps )?with\b|which (tools|languages|technolog)/.test(t)) {
    const group = find(GROUP_WORDS.filter(([g]) => g !== 'tools'), t)
    return { say: 'Mostly React, TypeScript, Tailwind CSS, Node.js, Express and MongoDB. The bigger the tile, the more he uses it.', steps: [group ? { tool: 'sort_skills', group } : { tool: 'go_to', section: 'skills' }] }
  }
  if (/price|\bcosts?\b|charge|\brates?\b|available|availability|free for/.test(t))
    return { say: 'Price and dates depend on the job, so Sharjeel answers those himself. The postcard is the quickest way to ask.', steps: [{ tool: 'go_to', section: 'contact' }] }
  if (/best work|tour|walk me|everything|all (your|his|the) (work|projects)/.test(t))
    return {
      say: 'Three projects, one after the other: a legal assistant, a café and a lesson planner.',
      steps: [{ tool: 'show_project', project: 'haqooqi' }, { tool: 'show_project', project: 'caffero' }, { tool: 'show_project', project: 'eduplan' }],
    }
  if (project) {
    const p = PROJECTS.find((x) => x.id === project)!
    return { say: `${p.name}. ${p.desc}`, steps: [{ tool: 'show_project', project }] }
  }
  if (/project|portfolio|work|built|\bai\b.*(show|see)|(show|see).*\bai\b/.test(t))
    return { say: 'Here’s Haqooqi Madadgar, his AI legal assistant. Drag the ring for the rest.', steps: [{ tool: 'show_project', project: 'haqooqi' }] }
  if (/skill|stack|tech|tools|know|use/.test(t)) {
    const group = find(GROUP_WORDS, t) ?? 'frontend'
    return { say: 'I’ll pull the right ones out of the pile.', steps: [{ tool: 'sort_skills', group }] }
  }
  if (/service|offer|do you do|help with/.test(t) || find(SERVICE_WORDS, t))
    return { say: 'That’s one of his services. I’ll take you to it.', steps: [{ tool: 'show_service', service: find(SERVICE_WORDS, t) ?? 'fullstack' }] }
  if (/who|about|experience|intern|study|university|background|where/.test(t))
    return { say: 'Sharjeel studies computer science at GIFT University in Gujranwala and freelances as a web developer.', steps: [{ tool: 'go_to', section: 'about' }] }
  return { say: 'I can show you projects, open a service, sort his tools, or write a postcard to Sharjeel for you. Which would help?', steps: [] }
}
