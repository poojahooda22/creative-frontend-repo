/** Every card is one seamless loop of this many seconds. */
export const LOOP = 5
export const TAU = Math.PI * 2

export type Rgb = [number, number, number]

/** '#RRGGBB' to 0..1 sRGB. The shaders output these numbers unchanged, so a brand hex stays exact on screen. */
export function rgb(hex: string): Rgb {
  const match = /^#([0-9a-f]{6})$/i.exec(hex)
  if (!match) throw new Error(`rgb: expected #RRGGBB, got "${hex}"`)
  const value = parseInt(match[1], 16)
  return [((value >> 16) & 255) / 255, ((value >> 8) & 255) / 255, (value & 255) / 255]
}

/** How far apart two colours are in brightness, from 1 (the same) to 21 (black on white). */
export function contrast(a: string, b: string): number {
  const light = (hex: string): number => {
    const [r, g, b] = rgb(hex).map((v) => (v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4)))
    return 0.2126 * r + 0.7152 * g + 0.0722 * b
  }
  const [hi, lo] = [light(a), light(b)].sort((x, y) => y - x)
  return (hi + 0.05) / (lo + 0.05)
}

export function mixRgb(a: Rgb, b: Rgb, k: number): Rgb {
  return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k]
}

export function scaleRgb(a: Rgb, k: number): Rgb {
  return [a[0] * k, a[1] * k, a[2] * k]
}

export function css(color: Rgb, alpha = 1): string {
  const c = color.map((v) => Math.round(clamp(v) * 255))
  return `rgba(${c[0]},${c[1]},${c[2]},${alpha})`
}

/** Seeded generator, so a card looks the same in the page, in a still and in the export. */
export function mulberry(seed: number): () => number {
  let state = seed >>> 0
  return () => {
    state = (state + 0x6d2b79f5) >>> 0
    let x = state
    x = Math.imul(x ^ (x >>> 15), x | 1)
    x ^= x + Math.imul(x ^ (x >>> 7), x | 61)
    return ((x ^ (x >>> 14)) >>> 0) / 4294967296
  }
}

/** A fixed 0..1 value for a pair of integers. */
export function hash(a: number, b = 0): number {
  let x = (Math.imul(a | 0, 0x9e3779b1) ^ Math.imul((b | 0) + 0x7f4a7c15, 0x85ebca6b)) >>> 0
  x = Math.imul(x ^ (x >>> 16), 0x45d9f3b) >>> 0
  x = Math.imul(x ^ (x >>> 13), 0xc2b2ae35) >>> 0
  return ((x ^ (x >>> 16)) >>> 0) / 4294967296
}

export const clamp = (x: number, lo = 0, hi = 1): number => Math.min(hi, Math.max(lo, x))
export const lerp = (a: number, b: number, k: number): number => a + (b - a) * k

export function smooth(a: number, b: number, x: number): number {
  const k = clamp((x - a) / (b - a))
  return k * k * (3 - 2 * k)
}

export const outCubic = (k: number): number => 1 - Math.pow(1 - clamp(k), 3)
export const inCubic = (k: number): number => Math.pow(clamp(k), 3)
export const outExpo = (k: number): number => (k >= 1 ? 1 : 1 - Math.pow(2, -10 * clamp(k)))
export const inOutCubic = (k: number): number => {
  const x = clamp(k)
  return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2
}
export const outBack = (k: number): number => {
  const x = clamp(k) - 1
  return 1 + 2.70158 * x * x * x + 1.70158 * x * x
}

/** 0 before a, rises to 1 at b, holds until c, falls to 0 at d. */
export function env(t: number, a: number, b: number, c: number, d: number): number {
  return smooth(a, b, t) * (1 - smooth(c, d, t))
}

export const wrap = (t: number, period = LOOP): number => ((t % period) + period) % period

/** Loop time elapsed since t0, in [0, LOOP). */
export const since = (t: number, t0: number): number => wrap(t - t0)

const rampArea = (k: number): number => k * k * k - (k * k * k * k) / 2

/**
 * A clock whose rate eases from 1 to `rate` over [a, b], holds, and eases back over [c, d].
 * Rain that runs on this clock freezes (rate 0) or rushes (rate above 1) and still loops,
 * as long as every drop's period divides warpSpan().
 */
export function warp(t: number, a: number, b: number, c: number, d: number, rate: number): number {
  const up = (b - a) * rampArea(clamp((t - a) / (b - a)))
  const hold = clamp(t, b, c) - b
  const k = clamp((t - c) / (d - c))
  const down = (d - c) * (k - rampArea(k))
  return t + (rate - 1) * (up + hold + down)
}

export function warpSpan(a: number, b: number, c: number, d: number, rate: number): number {
  return LOOP + (rate - 1) * ((b - a) / 2 + (c - b) + (d - c) / 2)
}
