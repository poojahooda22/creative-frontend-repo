export const TAU = Math.PI * 2

export type Rgb = [number, number, number]

/** '#RRGGBB' to 0..1 sRGB. The shaders output these numbers unchanged, so a brand hex stays exact on screen. */
export function rgb(hex: string): Rgb {
  const match = /^#([0-9a-f]{6})$/i.exec(hex)
  if (!match) throw new Error(`rgb: expected #RRGGBB, got "${hex}"`)
  const value = parseInt(match[1], 16)
  return [((value >> 16) & 255) / 255, ((value >> 8) & 255) / 255, (value & 255) / 255]
}

export function mixRgb(a: Rgb, b: Rgb, k: number): Rgb {
  return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k]
}

/** Seeded generator, so the rain is the same in the page, in a still and in the recording. */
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

const clamp = (x: number): number => Math.min(1, Math.max(0, x))

export function smooth(a: number, b: number, x: number): number {
  const k = clamp((x - a) / (b - a))
  return k * k * (3 - 2 * k)
}

export const outCubic = (k: number): number => 1 - Math.pow(1 - clamp(k), 3)

export const wrap = (t: number, period: number): number => ((t % period) + period) % period
