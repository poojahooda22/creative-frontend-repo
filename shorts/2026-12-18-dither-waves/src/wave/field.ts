// The dither wave for one card, as a pure function of time. A tap first punches a checker of holes into
// the button and breaks it into white squares; then a wave of coloured squares runs out from the button's
// centre: a sparse spray, a dense band that carries the card's palette from its front to its tail, and a
// tail that clears it. Squares that reach the card's border stay there a moment longer. The content
// changes state under the band (see revealRadii) and splits into coloured copies as it passes (ghost).
// Units are the card's own CSS px and seconds since the tap; nothing here touches the DOM.

export type Rgb = readonly [number, number, number]

export interface Box {
  x: number
  y: number
  w: number
  h: number
  r: number
}

export interface WaveShape {
  /** The card's size and corner radius. */
  w: number
  h: number
  r: number
  /** The tapped button, in card px. */
  button: Box
}

/** When the button stops showing as a button and breaks into white squares. */
export const PRESS_END = 0.14
/** When the last square has gone. */
export const WAVE_END = 2.05

const BAYER4 = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((v) => (v + 0.5) / 16)
const WHITE: Rgb = [246, 246, 246]
/** Width of the scattered fringe ahead of the dense front, px. */
const FRINGE = 40

const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v)
const smoothstep = (a: number, b: number, v: number) => {
  const t = clamp01((v - a) / (b - a))
  return t * t * (3 - 2 * t)
}
const easeOutCubic = (t: number) => 1 - (1 - t) ** 3
const easeInOutQuad = (t: number) => (t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2)
const easeInQuad = (t: number) => t * t

/** Signed distance from a point to a rounded rectangle, negative inside. */
export function sdRoundRect(px: number, py: number, b: Box): number {
  const hx = b.w / 2
  const hy = b.h / 2
  const r = Math.min(b.r, hx, hy)
  const qx = Math.abs(px - (b.x + hx)) - hx + r
  const qy = Math.abs(py - (b.y + hy)) - hy + r
  return Math.hypot(Math.max(qx, 0), Math.max(qy, 0)) + Math.min(Math.max(qx, qy), 0) - r
}

/** The button's centre, where the wave starts. */
export function origin(shape: WaveShape) {
  return { x: shape.button.x + shape.button.w / 2, y: shape.button.y + shape.button.h / 2 }
}

/** How far the wave must travel to leave the card: the distance from its origin to the farthest corner. */
export function reach(shape: WaveShape): number {
  const { x, y } = origin(shape)
  return Math.max(Math.hypot(x, y), Math.hypot(shape.w - x, y), Math.hypot(x, shape.h - y), Math.hypot(shape.w - x, shape.h - y))
}

/**
 * The wave's fronts at time tau, as distances from the origin. Timed against the reference film (60 fps,
 * measured every 0.1 s): a sparse spray of squares runs ahead first; the dense band's front crosses a
 * 380 px card between about 0.3 and 0.8 s after the tap, its edge a clean dome; its tail starts clearing
 * from the button slowly and sweeps the rest of the card between about 0.85 and 1.3 s.
 */
export function fronts(tau: number, far: number) {
  return {
    spray: 210 * easeOutCubic(clamp01((tau - 0.06) / 0.35)),
    dense: (far + 40) * easeInOutQuad(clamp01((tau - 0.25) / 0.6)),
    tail: (far + 90) * easeInQuad(clamp01((tau - 0.45) / 0.85)),
  }
}

/**
 * Where each state's content shows during the wave, as radii from the origin. The old state shows outside
 * `old`, just inside the dense front; the new one shows inside `next`, which follows the band's tail
 * (with a soft 40 px edge, see the CSS). Between the two only the squares show, as in the reference,
 * where content never reads through the dense band.
 */
export function revealRadii(tau: number, far: number): { old: number; next: number } {
  const f = fronts(tau, far)
  return { old: Math.max(0, f.dense - 20), next: Math.max(0, Math.min(f.tail + 100, f.dense - 30)) }
}

/** The split's step at rest, CSS px: each coloured layer sits this far beyond the last. */
export const GHOST_STEP = 0.8

export type GhostKind = 'text' | 'art'

/**
 * How content splits into a thin spectral fringe at time tau: `step` is the distance between the coloured
 * layers (CSS px; one blue layer away from the button, then yellow, orange and red towards it), and
 * `strength` how strongly they show. Read from the reference enlarged 3x to 4x at its own 2x scale: text
 * keeps its shape with a fringe of about 1 to 2 CSS px per side, and the layers touch, so an edge reads as
 * one gradient rather than a second copy; only as the wave front passes does the fringe grow into a longer
 * trail. The new state's text fringes lightly and is clean by 1.25 s; its dot-matrix pieces keep a full
 * fringe until about 1.4 s.
 */
export function ghost(tau: number, far: number, d: number, old: boolean, kind: GhostKind): { step: number; strength: number } {
  if (old) {
    // Icons and dot-matrix pieces fringe twice as wide as text, as the reference's plane does.
    const near = (d - fronts(tau, far).dense) / 50
    const scale = kind === 'art' ? 2 : 1
    return { step: scale * GHOST_STEP * (1 + 1.5 * Math.exp(-near * near)) * smoothstep(0.04, 0.18, tau), strength: 1 }
  }
  if (kind === 'art') return { step: GHOST_STEP * (1 - smoothstep(1.2, 1.45, tau)), strength: 1 }
  return { step: GHOST_STEP * (1 - smoothstep(1.0, 1.25, tau)), strength: 0.5 }
}

/** A stable per-cell random number in [0, 1). */
function hash(i: number, j: number, k: number): number {
  let h = (i * 374761393 + j * 668265263 + k * 1442695041) | 0
  h = Math.imul(h ^ (h >>> 13), 1274126177)
  h ^= h >>> 16
  return (h >>> 0) / 4294967296
}

function sample(stops: readonly Rgb[], q: number, out: number[]) {
  const x = clamp01(q) * (stops.length - 1)
  const i = Math.min(stops.length - 2, Math.floor(x))
  const f = x - i
  const a = stops[i]
  const b = stops[i + 1]
  out[0] = a[0] + (b[0] - a[0]) * f
  out[1] = a[1] + (b[1] - a[1]) * f
  out[2] = a[2] + (b[2] - a[2]) * f
}

/**
 * Everything about the grid's cells that stays put during one wave, worked out once per tap: per cell, its
 * distance from the origin (Infinity for cells whose square would cross the card's rounded edge), how
 * many cells in from the border it sits, its distance to the button, its dither threshold and its colour
 * jitter and shade.
 */
export interface CellGrid {
  cols: number
  rows: number
  /** CSS px per cell. */
  cell: number
  far: number
  dist: Float32Array
  ring: Float32Array
  toButton: Float32Array
  bayer: Float32Array
  threshold: Float32Array
  jitter: Float32Array
  shade: Float32Array
}

export function buildGrid(cols: number, rows: number, cell: number, shape: WaveShape): CellGrid {
  const n = cols * rows
  const grid: CellGrid = {
    cols,
    rows,
    cell,
    far: reach(shape),
    dist: new Float32Array(n),
    ring: new Float32Array(n),
    toButton: new Float32Array(n),
    bayer: new Float32Array(n),
    threshold: new Float32Array(n),
    jitter: new Float32Array(n),
    shade: new Float32Array(n),
  }
  const { x: ox, y: oy } = origin(shape)
  const card: Box = { x: 0, y: 0, w: shape.w, h: shape.h, r: shape.r }
  for (let j = 0; j < rows; j++) {
    const cy = (j + 0.5) * cell
    for (let i = 0; i < cols; i++) {
      const k = j * cols + i
      const cx = (i + 0.5) * cell
      const edge = sdRoundRect(cx, cy, card)
      const bayer = BAYER4[(j & 3) * 4 + (i & 3)]
      grid.dist[k] = edge > -cell * 0.5 ? Infinity : Math.sqrt((cx - ox) * (cx - ox) + (cy - oy) * (cy - oy))
      grid.ring[k] = -edge / cell
      grid.toButton[k] = sdRoundRect(cx, cy, shape.button)
      grid.bayer[k] = bayer
      grid.threshold[k] = 0.8 * bayer + 0.2 * hash(i, j, 1)
      grid.jitter[k] = (hash(i, j, 2) - 0.5) * 0.4
      grid.shade[k] = 0.8 + 0.2 * hash(i, j, 3)
    }
  }
  return grid
}

/**
 * Writes one RGBA pixel per grid cell into `data` for time tau. `surface` is the card's own colour, used
 * for the button's holes. Returns how many cells are lit.
 */
export function paintWave(data: Uint8ClampedArray, grid: CellGrid, palette: readonly Rgb[], surface: Rgb, tau: number): number {
  const { cell, far, dist, ring, toButton, bayer, threshold, jitter, shade } = grid
  const f = fronts(tau, far)
  const fade = 1 - smoothstep(1.3, 1.55, tau)
  const spray = 0.3 * (1 - smoothstep(0.35, 0.6, tau))
  const outline = 1 - smoothstep(1.2, 2.3, tau)
  const holes = tau < PRESS_END ? 0.6 * smoothstep(0, 0.12, tau) : 0
  const white = tau >= PRESS_END ? 0.45 * (1 - smoothstep(0.16, 0.42, tau)) : 0
  const spread = 18 + 40 * easeOutCubic(clamp01((tau - 0.1) / 0.3))
  const band = Math.max(1, f.dense - f.tail)
  const rgb = [0, 0, 0]
  let lit = 0
  const n = grid.cols * grid.rows
  for (let k = 0; k < n; k++) {
    const o = k * 4
    data[o + 3] = 0
    const d = dist[k]
    // A square that would cross the card's rounded edge is never lit.
    if (d === Infinity) continue

    // The coloured wave: q runs from the palette's front colour (0) to its tail colour (1).
    let density = 0
    let q = 0
    if (d < f.dense + FRINGE) {
      if (d >= f.dense) {
        // A thin fringe of scattered squares just ahead of the dense front.
        density = 0.3 * (1 - (d - f.dense) / FRINGE)
      } else if (d > f.tail) {
        // Behind the front the band is a wall of squares, thinning only near its tail.
        q = (f.dense - d) / band
        density = 0.35 + 0.57 * smoothstep(0, 140, d - f.tail)
      } else {
        q = 1
        density = 0.35 * (1 - smoothstep(0, 60, f.tail - d))
      }
      density *= fade
    }
    // Before the band, a sparse spray of squares from the button.
    if (spray > 0 && d < f.spray) density = Math.max(density, spray * (1 - d / f.spray))
    // Once the band has passed, the border keeps a dotted outline in the colour that passed there.
    if (outline > 0 && d < f.dense) {
      const r = ring[k]
      const keep = outline * (r < 1.5 ? 1 : r < 2.5 ? 0.5 : r < 3.5 ? 0.22 : 0)
      if (keep > density) {
        density = keep
        q = clamp01(d / far)
      }
    }
    if (threshold[k] < density) {
      sample(palette, q + jitter[k], rgb)
      const s = shade[k]
      data[o] = rgb[0] * s
      data[o + 1] = rgb[1] * s
      data[o + 2] = rgb[2] * s
      data[o + 3] = 255
      lit++
      continue
    }

    // The press: a checker of holes punched into the button, then white squares where it was,
    // scattering outwards and thinning as the wave arrives.
    if (holes > 0) {
      if (bayer[k] < holes && toButton[k] < -cell * 0.3) {
        data[o] = surface[0]
        data[o + 1] = surface[1]
        data[o + 2] = surface[2]
        data[o + 3] = 255
        lit++
      }
    } else if (white > 0) {
      const w = white * (1 - smoothstep(0, spread, Math.max(0, toButton[k])))
      if (bayer[k] > 1 - w) {
        data[o] = WHITE[0]
        data[o + 1] = WHITE[1]
        data[o + 2] = WHITE[2]
        data[o + 3] = 255
        lit++
      }
    }
  }
  return lit
}
