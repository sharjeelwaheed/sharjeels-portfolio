/* Pictures take turns. The hero photo has the connection to itself; everything further down
   waits, then loads a few at a time in page order. Asking for all of them at once made the
   hero photo arrive last on a slow line. */

const HERO_LAYERS = 2 // the photo and its cut-out
const HERO_WAIT = 10000 // stop waiting for the hero after this long
const AT_ONCE = 3

/** Resolves after `layers` calls, or by itself after HERO_WAIT: some pages have no hero */
function gate(layers: number) {
  let left = layers
  let pass = () => {}
  const passed = new Promise<void>((done) => {
    pass = done
  })
  window.setTimeout(pass, HERO_WAIT)
  return [passed, () => void (--left <= 0 && pass())] as const
}
/** Both layers of the hero photo are on the page */
export const [heroSettled, heroPhotoIn] = gate(HERO_LAYERS)
/** Both have their full-quality copy too, so the rest of the page may load */
const [heroDone, heroPhotoSharp] = gate(HERO_LAYERS)
export { heroPhotoSharp }

const waiting: (() => void)[] = []
let busy = 0
let open = false
const next = () => {
  while (open && busy < AT_ONCE && waiting.length) {
    busy++
    waiting.shift()!()
  }
}
heroDone.then(() => {
  open = true
  next()
})

/** Calls `start` when it is this picture's turn. The function it returns gives the turn back. */
export function takeTurn(start: () => void) {
  let state: 'waiting' | 'loading' | 'done' = 'waiting'
  const go = () => {
    state = 'loading'
    start()
  }
  waiting.push(go)
  next()
  return () => {
    if (state === 'loading') busy--
    else if (state === 'waiting') waiting.splice(waiting.indexOf(go), 1)
    state = 'done'
    next()
  }
}

/** Pictures that have arrived once: a second copy of one of these shows straight away */
export const arrived = new Set<string>()

/** How long to wait before asking again after a failed download */
export const retryDelay = (attempt: number) => Math.min(1000 * 2 ** attempt, 15000)
export const MAX_TRIES = 6
