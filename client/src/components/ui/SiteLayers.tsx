import { Fragment, type Ref } from 'react'
import home from '@/assets/images/site-home.webp'

/* ─────────────────────────────────────────────────────────────
   The four faces of the exploded view in the About section.
   Everything on them is taken from this site: the code is the hero's,
   the plan is one the page agent makes, the routes are the server's
   and the fields are the database's. All drawn at SLAB_W x SLAB_H.
───────────────────────────────────────────────────────────── */

export const SLAB_W = 760
export const SLAB_H = 475
const BAR = 44

const CODE = `export default function HeroSection({ ready }) {
  const lightX = useTransform(sx, (v) => v * 26)

  return (
    <section id="hero" ref={sectionRef}>
      <PhotoLayer src={portrait} mask={BACKDROP} />
      <motion.div style={{ x: lightX, y: lightY }}>
        <div className="hero-light" />
      </motion.div>
      <motion.h1 aria-label="Sharjeel Pawar">
        <Name ready={ready} />
      </motion.h1>
      <PhotoLayer src={cutout} mask={CUTOUT} />
    </section>
  )
}`.split('\n')

/* Just enough syntax colouring for the lines above */
const TOKENS = /("[^"]*")|\b(export|default|function|const|return)\b|(<\/?[A-Za-z][\w.]*|\/?>(?!\s*v))|([A-Za-z-]+)(?==[{"])/g
const TINT = ['', '#FFC9A3', '#FF5C7A', '#FF7A3D', '#C9B8BC']

function tint(line: string) {
  const out: { text: string; color?: string }[] = []
  let last = 0
  for (const m of line.matchAll(TOKENS)) {
    if (m.index > last) out.push({ text: line.slice(last, m.index) })
    out.push({ text: m[0], color: TINT[m.slice(1).findIndex(Boolean) + 1] })
    last = m.index + m[0].length
  }
  out.push({ text: line.slice(last) })
  return out
}

/* The page you are on: its code, then the same code rendered. AboutSection drives the wipe. */
export function InterfaceFace({ codeRef, scanRef }: { codeRef: Ref<HTMLDivElement>; scanRef: Ref<HTMLDivElement> }) {
  return (
    <div className="absolute inset-0 overflow-hidden rounded-[inherit] bg-[#120B0D]">
      <div className="flex items-center border-b border-white/10 px-5 font-mono text-[17px] text-white/75" style={{ height: BAR }}>
        HeroSection.tsx
      </div>
      <div className="absolute inset-x-0 bottom-0" style={{ top: BAR }}>
        <img src={home} alt="" width={1520} height={862} className="absolute inset-0 h-full w-full object-cover object-top" />
        <div ref={codeRef} className="absolute inset-0 bg-[#120B0D]">
          <pre className="px-5 pt-3 font-mono text-[17.5px] leading-[25.5px] text-white/90">
            {CODE.map((line, i) => (
              <span key={i} className="code-line block" style={{ animationDelay: `${0.35 + i * 0.07}s` }}>
                {tint(line).map((t, j) => (
                  <Fragment key={j}>{t.color ? <span style={{ color: t.color }}>{t.text}</span> : t.text}</Fragment>
                ))}
                {'\n'}
              </span>
            ))}
          </pre>
        </div>
        <div ref={scanRef} className="scan absolute inset-y-0 left-0 w-full opacity-0" />
      </div>
    </div>
  )
}

const STEPS = [
  ['show_project', 'haqooqi'],
  ['show_service', 'ai'],
  ['fill_postcard', 'message'],
]

/* What the page agent does with a sentence: one request in, a list of tool calls out */
export function AgentFace() {
  return (
    <div className="absolute inset-0 rounded-[inherit]">
      <svg viewBox={`0 0 ${SLAB_W} ${SLAB_H}`} className="absolute inset-0 h-full w-full" fill="none">
        {[118, 238, 358].map((y, i) => (
          <g key={y}>
            <path d={`M300 238 C 370 238 350 ${y} 430 ${y}`} stroke="rgba(255,255,255,0.16)" strokeWidth="3" />
            <path className="wire" style={{ animationDelay: `${i * -0.5}s` }} d={`M300 238 C 370 238 350 ${y} 430 ${y}`} stroke="#FF5A2B" strokeWidth="3" strokeLinecap="round" pathLength={100} />
          </g>
        ))}
      </svg>
      <p className="absolute left-7 top-[158px] w-[273px] rounded-2xl rounded-bl-md bg-[#C2122F] px-6 py-5 font-body text-[23px] leading-[1.35] text-white">
        Show me the AI work, then write to Sharjeel for me.
      </p>
      {STEPS.map(([tool, arg], i) => (
        <div key={tool} className="agent-step absolute left-[430px] w-[300px] rounded-xl border border-white/20 bg-white/[0.06] px-5 py-4 font-mono" style={{ top: 74 + i * 120, animationDelay: `${i * 0.7}s` }}>
          <span className="block text-[22px] text-white">{tool}</span>
          <span className="block text-[18px] text-white/65">{arg}</span>
        </div>
      ))}
    </div>
  )
}

const ROUTES = ['projects', 'skills', 'about', 'experience', 'auth', 'chat', 'agent']

/* The server's own route table, with a request walking down it */
export function ServerFace() {
  return (
    <div className="absolute inset-0 rounded-[inherit] px-7 py-6 font-mono text-[23px]">
      <div aria-hidden className="route-run absolute inset-x-4 top-6 h-[60px] rounded-xl bg-[linear-gradient(90deg,rgba(255,77,0,0.5),rgba(255,45,85,0.12))]" />
      {ROUTES.map((r) => (
        <div key={r} className="relative flex h-[60px] items-center border-b border-white/10 last:border-0">
          <span className="text-white/60">app.use(</span>
          <span className="text-[#FFC9A3]">'/api/{r}'</span>
          <span className="text-white/60">,&nbsp;</span>
          <span className="text-white">{r}Routes</span>
          <span className="text-white/60">)</span>
        </div>
      ))}
    </div>
  )
}

const TABLES: [string, string[]][] = [
  ['projects', ['title', 'slug', 'techStack', 'liveUrl']],
  ['skills', ['name', 'category', 'proficiency', 'order']],
  ['experiences', ['title', 'organization', 'startDate', 'current']],
]

/* The three collections that fill the page */
export function DatabaseFace() {
  return (
    <div className="absolute inset-0 grid grid-cols-3 gap-4 rounded-[inherit] p-6">
      {TABLES.map(([name, fields], t) => (
        <div key={name} className="flex flex-col gap-3 rounded-2xl bg-white/[0.06] p-4">
          <span className="font-mono text-[23px] font-semibold text-white">{name}</span>
          {fields.map((f, i) => (
            <span key={f} className="db-cell flex flex-1 items-center rounded-lg bg-white/[0.07] px-4 font-mono text-[19px] text-white/85" style={{ animationDelay: `${((t * 5 + i * 3) % 7) * 0.45}s` }}>
              {f}
            </span>
          ))}
        </div>
      ))}
    </div>
  )
}
