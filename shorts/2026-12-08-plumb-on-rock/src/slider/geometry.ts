// The slider's drawing. Every length is in pixels of the reference video (a 720 x 540 frame),
// measured frame by frame (SHORT.md), so a render at that size lines up with the reference.
// The SVG's viewBox scales the whole drawing to the screen.

export type Rgb = readonly [number, number, number]

/**
 * The scale runs from 57 to 93 kg, one tick per kilogram: tick i is kgAt(i). The knob rests from
 * 60 to 90 kg (ticks 3 to 33); the ticks past each end are run-outs it can be pulled into.
 */
export const KG_AT_ZERO = 57
export const kgAt = (tick: number): number => KG_AT_ZERO + tick
/** The units the scale can show. The slider always moves in kilograms; only its numbers change. */
export type WeightUnit = 'kg' | 'lb'
export const POUNDS_PER_KG = 2.20462
/** Tick i's value in the shown unit, in whole pounds for lb. */
export const shownAt = (tick: number, unit: WeightUnit): number =>
  unit === 'kg' ? kgAt(tick) : Math.round(kgAt(tick) * POUNDS_PER_KG)
export const UNIT_NAMES: Readonly<Record<WeightUnit, string>> = { kg: 'kilograms', lb: 'pounds' }
/** How long the numbers take to fade in after the unit changes. */
export const UNIT_SWAP_MS = 260
export const MIN = 3
export const MAX = 33
/**
 * The ticks run on six pounds past each end: up to 36 (unlabelled, as in the reference) and down to 0 at
 * the unit. The bend has room to form in full at either end, and the knob can be pulled into these
 * run-outs and springs back from them.
 */
export const LAST_TICK = 36
export const MAJOR_EVERY = 5
/** Every fifth kilogram (60, 65 ... 90) is a major tick, and labelled. */
export const isMajor = (tick: number): boolean => kgAt(tick) % MAJOR_EVERY === 0

/** One pound along the scale. */
export const STEP = 12.19
/** The 0 tick, and the top of the run-out. */
export const ZERO_Y = 486
export const TOP_Y = ZERO_Y - LAST_TICK * STEP

export const LINE_X = 333
export const LINE_WIDTH = 2.2
/** The knob and its bend are drawn this much smaller than the reference's (knob 76 px across held, 66 resting). */
export const KNOB_SCALE = 0.88
/** The resting knob's edge is where the straight line runs, as in the reference (centre 366, radius 33). */
export const KNOB_X = LINE_X + 33 * KNOB_SCALE
export const TICK_WIDTH = 1.6
export const MAJOR_TICK = { left: 301.5, right: 319.5 } as const
export const MINOR_TICK = { left: 302.5, right: 318.5 } as const
/** Labels are right-aligned here; their digits are 19 px tall and centred 2 px above their tick. */
export const LABEL_RIGHT = 281
export const LABEL_SIZE = 25.7
export const LABEL_BASELINE = 7.5
/** The unit ("lbs") sits on a baseline 6 px below its tick, 20 px tall. */
export const UNIT_BASELINE = 6.5
/**
 * The value. In the reference its digits are 86 px tall (font size 116) and start 60 px right of the
 * knob's centre; here they are drawn smaller and start 50 px right of it, centred 3 px above the knob's
 * centre as there.
 */
export const NUMBER_LEFT = KNOB_X + 50
export const NUMBER_SIZE = 84
/** In Inter at weight 200 the middle of the digits, round tops included, is 0.367 of the font size above the baseline (measured in the browser). */
const DIGIT_MIDDLE = 0.367
export const NUMBER_BASELINE = NUMBER_SIZE * DIGIT_MIDDLE - 3

/**
 * The line bends left around the knob. Measured in every row of 22 reference frames, held and resting:
 * 20.4 px deep, falling off as exp(-(d / 32.5) ^ 2.55) at d px above or below the knob's centre (to within
 * 0.2 px: half depth 28 px away, under 1 px beyond 50, gone by about 62). Here it is scaled with the knob.
 */
export const BEND_DEPTH = 20.4 * KNOB_SCALE
const BEND_WIDTH = 32.5 * KNOB_SCALE
const BEND_POWER = 2.55
/** Two widths out the bend is under 0.05 px deep; it is eased to exactly 0 there. */
const BEND_CUT = 2
export const BEND_REACH = BEND_CUT * BEND_WIDTH
const BEND_FLOOR = Math.exp(-(BEND_CUT ** BEND_POWER))

/** The labelled ticks: 60, 65 ... 90 kg. */
export const LABEL_VALUES = [3, 8, 13, 18, 23, 28, 33] as const

/** Above the knob the line keeps its colour for this far, then turns grey by GREY_FROM. */
export const COLOUR_REACH = 97
export const GREY_FROM = 177

/**
 * The glow follows the bent line: in the reference it is 0.8 strong beside the bend, fades within about
 * 45 px to the left, and runs along the line about twice as far above the knob as below it. It is drawn
 * as soft discs strung along the bent line, cut off right of the line, each disc's strength falling off
 * with its distance above or below the knob. Fitted to the glow measured on a grid round the knob in
 * three states of the reference, the falloffs are 42.5 px above and 20 below (shape within 0.06 RMS;
 * the same falloff both ways was 0.14). Like the bend, it is scaled with the knob.
 */
export const GLOW_DISC_RADIUS = 64 * KNOB_SCALE
export const GLOW_DISC_STEP = 21 * KNOB_SCALE
export const GLOW_DISCS = 9
const GLOW_STRENGTH = 0.53
const GLOW_SPREAD_ABOVE = 42.5 * KNOB_SCALE
const GLOW_SPREAD_BELOW = 20 * KNOB_SCALE
/** Each disc's falloff from its centre: (offset, alpha), with a long faint tail so the glow has no edge. */
export const GLOW_STOPS: readonly (readonly [number, number])[] = [
  [0, 1],
  [0.24, 0.85],
  [0.45, 0.5],
  [0.6, 0.24],
  [0.75, 0.09],
  [0.88, 0.025],
  [1, 0],
]
/** Each disc's height above (-) or below (+) the knob's centre. */
export const GLOW_DISC_OFFSETS = Array.from({ length: GLOW_DISCS }, (_, i) => (i - (GLOW_DISCS - 1) / 2) * GLOW_DISC_STEP)
/** Each disc's strength. */
export const GLOW_DISC_STRENGTHS = GLOW_DISC_OFFSETS.map(
  (dy) => GLOW_STRENGTH * Math.exp(-((dy / (dy < 0 ? GLOW_SPREAD_ABOVE : GLOW_SPREAD_BELOW)) ** 2)),
)
/** How far above and below the knob the glow can reach. */
export const GLOW_REACH = ((GLOW_DISCS - 1) / 2) * GLOW_DISC_STEP + GLOW_DISC_RADIUS

/**
 * The glow fades out over this much of each end of the line and never goes past it, so a knob at
 * either end leaves no light running on beyond the line. (The reference never takes the knob near an end.)
 */
export const GLOW_FADE = 14
/** The fade as gradient stops down the line, from TOP_Y to ZERO_Y: (offset, strength), eased. */
export const GLOW_FADE_STOPS: readonly (readonly [number, number])[] = (() => {
  const fade = GLOW_FADE / (ZERO_Y - TOP_Y)
  const top = Array.from({ length: 7 }, (_, i) => [(fade * i) / 6, smoothstep(i / 6)] as const)
  const bottom = top.map(([offset, strength]) => [1 - offset, strength] as const).reverse()
  return [...top, ...bottom]
})()

/** The drawing's box: the knob's column is its horizontal centre, the middle of the scale its vertical one. */
export const VIEW = { x: 166, y: 17, width: 400, height: 500 } as const

export const WHITE: Rgb = [255, 255, 255]
/** The screen the slider sits on (#161617). */
export const BACKGROUND: Rgb = [22, 22, 23]
/** The line above the coloured stretch, and the ticks. */
export const LINE_GREY: Rgb = [109, 109, 107]
export const MINOR_GREY: Rgb = [61, 61, 61]
export const MAJOR_GREY: Rgb = [148, 148, 148]
/** The knob's arrows when resting and when held (measured 60 and 157). */
export const ARROW_REST: Rgb = [60, 60, 60]
export const ARROW_HELD: Rgb = [157, 157, 157]

export const yOf = (value: number): number => ZERO_Y - value * STEP
export const valueAt = (y: number): number => (ZERO_Y - y) / STEP
export const clamp = (value: number, low: number, high: number): number => Math.min(high, Math.max(low, value))
/** 0 to 1, easing in and out. */
export function smoothstep(t: number): number {
  return t * t * (3 - 2 * t)
}

/** 1 level with the knob's centre, falling smoothly to 0 at BEND_REACH above and below it. */
export function bend(dy: number): number {
  const t = Math.abs(dy) / BEND_WIDTH
  if (t >= BEND_CUT) return 0
  return (Math.exp(-(t ** BEND_POWER)) - BEND_FLOOR) / (1 - BEND_FLOOR)
}

/** Where the line is at height y when the knob's centre is at knobY. */
export const lineX = (y: number, knobY: number): number => LINE_X - BEND_DEPTH * bend(y - knobY)

/** The one accent, volt: the glow, the line near the knob and the number. */
export const VOLT: Rgb = [215, 249, 74]

export function mix(a: Rgb, b: Rgb, t: number): Rgb {
  return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]
}


export const rgb = (c: Rgb): string => `rgb(${Math.round(c[0])},${Math.round(c[1])},${Math.round(c[2])})`

/**
 * How strongly a label shows at a distance from the knob, in pounds: measured 0.77 at 0, 0.37 at 6,
 * 0.14 at 12, and gone by 19.
 */
export const labelAlpha = (distance: number): number => 0.77 * Math.exp(-((Math.abs(distance) / 7.75) ** 1.21))
