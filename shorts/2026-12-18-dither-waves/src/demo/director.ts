// Plays the demo loop: every loop starts with the three cards at rest in their first state, taps their
// buttons in turn (flight, release, call, spaced as in the reference film), and lets the new states rest
// until the loop ends. Time comes from performance.now() and requestAnimationFrame, which the film's
// virtual clock replaces, so the film is frame-exact.
import type { WaveCardHandle } from '../wave/WaveCard'

/** One loop, in seconds. */
export const LOOP = 5
/** When each card's button is tapped, in loop seconds: flight, release, call. */
export const TAPS = [0.55, 0.85, 1.22] as const

export interface Director {
  play(): void
  /** Stops the loop and puts every card back at rest in its first state. */
  stop(): void
  /** Starts the loop again from its first frame. */
  restart(): void
  /** Seconds into the current loop. */
  time(): number
  playing(): boolean
}

export function createDirector(cards: () => readonly (WaveCardHandle | null)[]): Director {
  let start = 0
  let lastLoop = -1
  let lastT = 0
  let frame = 0
  let running = false

  const tick = () => {
    const elapsed = (performance.now() - start) / 1000
    const loop = Math.floor(elapsed / LOOP)
    const t = elapsed - loop * LOOP
    const list = cards()
    if (loop !== lastLoop) {
      for (const card of list) card?.reset('a')
      lastLoop = loop
      lastT = 0
    }
    TAPS.forEach((at, i) => {
      const card = list[i]
      if (lastT < at && t >= at && card && card.face() === 'a' && !card.busy()) card.tap()
    })
    lastT = t
    frame = requestAnimationFrame(tick)
  }

  const begin = () => {
    cancelAnimationFrame(frame)
    running = true
    start = performance.now()
    lastLoop = -1
    lastT = 0
  }

  return {
    play() {
      if (running) return
      begin()
      frame = requestAnimationFrame(tick)
    },
    stop() {
      running = false
      cancelAnimationFrame(frame)
      for (const card of cards()) card?.reset('a')
    },
    restart() {
      begin()
      tick()
    },
    time: () => (((performance.now() - start) / 1000) % LOOP + LOOP) % LOOP,
    playing: () => running,
  }
}
