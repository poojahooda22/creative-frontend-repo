import { mulberry, outCubic, wrap, type Rgb } from './util'
import type { Logo, Marks, Streaks, StreakKind, World } from './world'

export interface Drop {
  x: number
  z: number
  /** Height of the surface it lands on. */
  land: number
  /** Height it starts from, above the poster's top edge. */
  top: number
  onLogo: boolean
  /** 0..1, fixed per drop, for any per-drop variation. */
  seed: number
  tone: number
  offset: number
  period: number
  speed: number
  length: number
}

/** Where drops may land on the floor, in design pixels: left, top, right, bottom. It stops short of the footer. */
export const LANDING: readonly [number, number, number, number] = [24, 326, 696, 800]

export interface RainSpec {
  count: number
  seed: number
  /** Each drop takes one of these as its period, in rain-clock seconds. */
  periods: number[]
  speed: [number, number]
  length: [number, number]
  logo?: Logo
  /** Reject a landing point. */
  skip?(x: number, z: number): boolean
}

export function makeDrops(world: World, spec: RainSpec): Drop[] {
  const random = mulberry(spec.seed)
  const drops: Drop[] = []
  let guard = 0
  while (drops.length < spec.count) {
    if (++guard > spec.count * 200) throw new Error('makeDrops: the landing area rejects almost every point')
    const px = LANDING[0] + random() * (LANDING[2] - LANDING[0])
    const py = LANDING[1] + random() * (LANDING[3] - LANDING[1])
    const [x, z] = world.unproject(px, py)
    if (spec.skip?.(x, z)) continue
    const onLogo = spec.logo?.inside(x, z) ?? false
    const period = spec.periods[Math.floor(random() * spec.periods.length)]
    drops.push({
      x,
      z,
      land: onLogo && spec.logo ? spec.logo.topY : 0,
      top: (py + 40) / world.rise,
      onLogo,
      seed: random(),
      tone: random(),
      offset: random() * period,
      period,
      speed: spec.speed[0] + random() * (spec.speed[1] - spec.speed[0]),
      length: spec.length[0] + random() * (spec.length[1] - spec.length[0]),
    })
  }
  return drops
}

export interface Fall {
  falling: boolean
  /** Height of the drop's head. */
  y: number
  /** Seconds since it landed (0 while falling). */
  age: number
  /** How much of the streak is still above the surface. */
  visible: number
}

const scratch: Fall = { falling: false, y: 0, age: 0, visible: 0 }

/**
 * How many of a drop's cycles can be on screen together. A fall plus `life` seconds of ripple is often
 * longer than the drop's period; without the earlier cycles a ripple would vanish the moment the drop restarts.
 */
export function laps(drop: Drop, life: number): number {
  return Math.max(1, Math.ceil(((drop.top - drop.land) / drop.speed + life) / drop.period))
}

/**
 * Where a drop is at rain-clock time `clock`. `lap` 0 is the cycle that started last, 1 the one before it.
 * The result object is reused between calls.
 */
export function fall(drop: Drop, clock: number, lap = 0): Fall {
  const u = wrap(clock + drop.offset, drop.period) + lap * drop.period
  const travel = drop.top - drop.land
  const y = drop.top - drop.speed * u
  if (y > drop.land) {
    scratch.falling = true
    scratch.y = y
    scratch.age = 0
    scratch.visible = Math.min(drop.length, drop.top - y)
  } else {
    scratch.falling = false
    scratch.y = drop.land
    scratch.age = u - travel / drop.speed
    scratch.visible = Math.max(0, drop.length - drop.speed * scratch.age)
  }
  return scratch
}

export interface DropStyle {
  color: Rgb
  alpha: number
  width: number
  kind?: StreakKind
  ripple?: Rgb
  rippleAlpha?: number
  /** Seconds a ripple lasts. */
  rippleLife?: number
}

/** The usual drop: a streak that sinks into the surface, then a ring that spreads and fades. */
export function drawDrop(drop: Drop, clock: number, streaks: Streaks, marks: Marks, style: DropStyle): void {
  const life = style.rippleLife ?? 0.9
  for (let lap = 0; lap < laps(drop, life); lap++) {
    const state = fall(drop, clock, lap)
    if (state.visible > 0.01) {
      streaks.add([drop.x, state.y, drop.z], [0, state.visible, 0], style.width, style.color, style.alpha, style.kind ?? 'comet')
    }
    if (state.falling || state.age >= life) continue
    const k = state.age / life
    const reach = drop.onLogo ? 0.1 + drop.seed * 0.08 : 0.16 + drop.seed * 0.24
    marks.add(
      [drop.x, drop.land + 0.004, drop.z],
      0.03 + reach * outCubic(k),
      0.013,
      style.ripple ?? style.color,
      (style.rippleAlpha ?? 0.5) * (1 - k) * (1 - k),
    )
  }
}
