// The search animation's timing, measured frame by frame from Artem's reference pin. One cycle
// every 3 s: light trails race in along the streets and meet at the dot at 0.66 s, the dot
// flashes white at 1.0 s, a ring grows from 1.2 s to 2.45 s and is gone at 2.7 s, then rest.
// Sizes are CSS px: the reference dot is about 10.5 px across its white ring in a 720 px video,
// and ours is 11.5 px, so every reference size is scaled by about 1.05.

export const CYCLE = 3
export const LEAD_IN = 0.4 // calm before the first trails
export const PRE_ROLL = 0.3 // a trail with a long street may set off this early
export const SEARCH_CYCLES = 3 // pings before a driver is found
export const MATCH_AT = LEAD_IN + SEARCH_CYCLES * CYCLE // 9.4 s

export const ARRIVE = 0.66 // trail heads reach the dot
export const FLASH_AT = 0.99
export const RING_START = 1.2
export const RING_FULL = 2.45
export const RING_GONE = 2.7

// The match: the sheet turns into the driver's card and, as it shrinks, the view pulls back to
// the driver; a light runs the driver's route to the pickup, and the dot flashes and rings once.
// The card comes first so the route is never lit under the taller searching sheet.
export const ZOOM_TIME = 1.1
export const FOUND_AT = MATCH_AT
export const CAR_IN = MATCH_AT + 0.55
export const ROUTE_START = MATCH_AT + 0.75
export const ROUTE_TIME = 1.25
export const LOCKED_AT = ROUTE_START + ROUTE_TIME

export const DOT_R = 11.5 // outer edge of the white ring
export const DOT_FILL_R = 9.6 // the blue inside it
const RING_INNER_MAX = 63 // the reference's inner disc stops at about 60 px
const RING_OUTER_MAX = 119 // and the outer one at about 113 px

export interface Pulse {
  flash: number // 0 to 1: the dot burns white
  inner: number // radius of the inner disc, px
  outer: number // radius of the outer disc, px
  ring: number // 0 to 1: the discs' opacity
}

const smooth = (x: number): number => {
  const t = Math.min(1, Math.max(0, x))
  return t * t * (3 - 2 * t)
}

/** The dot's flash and ring at `u` seconds into a cycle (or after a lock, offset the same way). */
export function pulseAt(u: number): Pulse {
  const flash = Math.exp(-0.5 * ((u - FLASH_AT) / 0.05) ** 2)
  if (u < RING_START || u >= RING_GONE) return { flash, inner: 0, outer: 0, ring: 0 }
  // Measured radius: slow at first, faster later; 0.65 p + 0.35 p^2 fits it within a few px.
  const p = Math.min(1, (u - RING_START) / (RING_FULL - RING_START))
  const outer = DOT_R + (RING_OUTER_MAX - DOT_R) * (0.65 * p + 0.35 * p * p)
  const inner = Math.min(outer, RING_INNER_MAX)
  // Strong until about 1.9 s, down to a tenth by 2.65 s, then cut.
  const ring = Math.min(1, (u - RING_START) / 0.1) * (1 - 0.9 * smooth((u - 1.9) / 0.75))
  return { flash, inner, outer, ring }
}

export const NO_PULSE: Pulse = { flash: 0, inner: 0, outer: 0, ring: 0 }

/** The still frame for reduced motion: the ring part-way out, no flash. */
export const STILL_PULSE: Pulse = { ...pulseAt(1.8), flash: 0 }

export const smoother = (x: number): number => {
  const t = Math.min(1, Math.max(0, x))
  return t * t * t * (t * (t * 6 - 15) + 10)
}
