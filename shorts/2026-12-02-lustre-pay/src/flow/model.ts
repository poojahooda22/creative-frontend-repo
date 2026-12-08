// The whole flow is a list of steps: "at this second, the payment entered this phase". Everything on
// screen is worked out from that list and a time, so the live page and a recording share one code path,
// and what a tap schedules (the bank answering two seconds later) is just a step with a later time.

export type Phase = 'review' | 'checking' | 'paid' | 'failed' | 'offline'

export interface Step {
  at: number
  phase: Phase
  /** Start a new attempt even though the last phase was not an ending. Only the looping demos need it. */
  fresh?: boolean
}

/** Enough to draw the rain: which phase, how long it has lasted, and where the rain clock stands. */
export interface Weather {
  phase: Phase
  /** Seconds since this phase began. */
  since: number
  /** Seconds of rain in this attempt: it runs while the money is on its way and stops when it is not. */
  rain: number
  /** Rain-clock time at which the rain was shut off, or Infinity while it still falls. */
  until: number
}

export interface Moment extends Weather {
  previous: Phase | null
  /** Rain that was still in the air when this phase threw it away. It is drawn fading out, not cut. */
  ghost: Weather | null
}

/** Money is moving in these phases. It keeps moving for a moment after "paid" so the last drops can land. */
const MOVING: Record<Phase, boolean> = { review: false, checking: true, paid: true, failed: false, offline: false }

export function momentAt(steps: readonly Step[], t: number): Moment {
  if (steps.length === 0 || steps[0].at > t) throw new Error('momentAt: the first step must be at or before the time asked for')
  let rain = 0
  let until = Infinity
  let index = 0
  let ghost: Weather | null = null
  for (let i = 0; i < steps.length && steps[i].at <= t; i++) {
    index = i
    const step = steps[i]
    const before = i > 0 ? steps[i - 1].phase : null
    // A new attempt starts whenever checking begins, unless it is the same attempt coming back from offline.
    const restart = step.phase === 'checking' && (before !== 'offline' || step.fresh === true)
    const discards = restart || step.phase === 'review'
    ghost = discards && (before === 'checking' || before === 'offline') ? { phase: before, since: step.at - steps[i - 1].at, rain, until } : null
    if (restart) {
      rain = 0
      until = Infinity
    }
    if (step.phase === 'paid' || step.phase === 'failed') until = rain
    const end = i + 1 < steps.length && steps[i + 1].at <= t ? steps[i + 1].at : t
    if (MOVING[step.phase]) rain += end - step.at
  }
  return {
    phase: steps[index].phase,
    previous: index > 0 ? steps[index - 1].phase : null,
    since: t - steps[index].at,
    rain,
    until,
    ghost,
  }
}

export type Outcome = 'pays' | 'timeout' | 'offline'

/** The steps one tap on Pay sets in motion, for the outcome the demo is set to. */
export function attempt(now: number, outcome: Outcome): Step[] {
  if (outcome === 'timeout') return [{ at: now, phase: 'checking' }, { at: now + 2.6, phase: 'failed' }]
  if (outcome === 'offline') {
    return [
      { at: now, phase: 'checking' },
      { at: now + 1.3, phase: 'offline' },
      { at: now + 4.1, phase: 'checking' },
      { at: now + 5.6, phase: 'paid' },
    ]
  }
  return [{ at: now, phase: 'checking' }, { at: now + 2.4, phase: 'paid' }]
}

/** The recorded walk-through: pay, the bank times out, try again, paid, done. It ends where it began. */
export const TOUR_LENGTH = 12
export const TOUR: readonly Step[] = [
  { at: -0.5, phase: 'review' },
  { at: 1.4, phase: 'checking' },
  { at: 3.8, phase: 'failed' },
  { at: 6.4, phase: 'checking' },
  { at: 8.6, phase: 'paid' },
  { at: 11.5, phase: 'review' },
]
/** When the finger comes down on the main button during the tour. */
export const TOUR_TAPS: readonly number[] = [1.14, 6.14, 11.24]

/** Four phones side by side, each holding one state and looping every five seconds. */
export const SHEET_LENGTH = 5
export const SHEET: readonly { label: string; steps: readonly Step[] }[] = [
  { label: 'Checking', steps: [{ at: -100, phase: 'checking' }] },
  { label: 'Paid', steps: [{ at: -0.4, phase: 'checking' }, { at: 1.5, phase: 'paid' }, { at: 4.6, phase: 'checking' }] },
  { label: 'Not sent', steps: [{ at: -0.4, phase: 'checking' }, { at: 1.7, phase: 'failed' }, { at: 4.6, phase: 'checking' }] },
  { label: 'Offline', steps: [{ at: -0.4, phase: 'checking' }, { at: 1.3, phase: 'offline' }, { at: 4.6, phase: 'checking', fresh: true }] },
]
