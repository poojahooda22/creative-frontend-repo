// Dot-matrix pieces drawn as grids of small squares in SVG, so they share the wave's square dots: times
// and version numbers in a 5 x 7 face, the boarding pass's code strip, the check badge and the live mark.
import type { SVGProps } from 'react'

type SvgProps = Omit<SVGProps<SVGSVGElement>, 'children'>

// 5 x 7 glyphs ('#' lit). Colon and point are one column wide.
const GLYPHS: Record<string, readonly string[]> = {
  '0': ['.###.', '#...#', '#..##', '#.#.#', '##..#', '#...#', '.###.'],
  '1': ['..#..', '.##..', '..#..', '..#..', '..#..', '..#..', '.###.'],
  '2': ['.###.', '#...#', '....#', '...#.', '..#..', '.#...', '#####'],
  '3': ['#####', '...#.', '..#..', '...#.', '....#', '#...#', '.###.'],
  '4': ['...#.', '..##.', '.#.#.', '#..#.', '#####', '...#.', '...#.'],
  '5': ['#####', '#....', '####.', '....#', '....#', '#...#', '.###.'],
  '6': ['..##.', '.#...', '#....', '####.', '#...#', '#...#', '.###.'],
  '7': ['#####', '....#', '...#.', '..#..', '.#...', '.#...', '.#...'],
  '8': ['.###.', '#...#', '#...#', '.###.', '#...#', '#...#', '.###.'],
  '9': ['.###.', '#...#', '#...#', '.####', '....#', '...#.', '.##..'],
  ':': ['.', '.', '#', '.', '#', '.', '.'],
  '.': ['.', '.', '.', '.', '.', '.', '#'],
}

interface Dot {
  x: number
  y: number
}

/** The cell of every '#' in a pattern, shifted by (ox, oy) cells. */
function dotsOf(rows: readonly string[], ox = 0, oy = 0): Dot[] {
  const dots: Dot[] = []
  rows.forEach((row, y) => {
    for (let x = 0; x < row.length; x++) if (row[x] === '#') dots.push({ x: x + ox, y: y + oy })
  })
  return dots
}

/** All the squares as one path: one paint operation however many dots, which matters while they animate. */
function Squares({ dots, pitch, fill = 0.78 }: { dots: readonly Dot[]; pitch: number; fill?: number }) {
  const side = +(pitch * fill).toFixed(2)
  const inset = (pitch - side) / 2
  const d = dots.map((dot) => `M${+(dot.x * pitch + inset).toFixed(2)} ${+(dot.y * pitch + inset).toFixed(2)}h${side}v${side}h-${side}z`).join('')
  return <path d={d} />
}

interface DotTextProps extends SvgProps {
  text: string
  /** Distance between dot centres in px; the glyphs are seven dots tall. */
  pitch?: number
}

/** Digits, colons and points in a 5 x 7 dot face. */
export function DotText({ text, pitch = 3.8, ...rest }: DotTextProps) {
  const dots: Dot[] = []
  let x = 0
  for (const ch of text) {
    const glyph = GLYPHS[ch]
    if (!glyph) throw new Error(`DotText has no glyph for "${ch}"`)
    dots.push(...dotsOf(glyph, x))
    x += glyph[0].length + 1
  }
  const width = (x - 1) * pitch
  return (
    <svg role="img" aria-label={text} width={width} height={7 * pitch} viewBox={`0 0 ${width} ${7 * pitch}`} fill="currentColor" {...rest}>
      <Squares dots={dots} pitch={pitch} fill={0.86} />
    </svg>
  )
}

/** A stable random number in [0, 1) for a cell of the code strip. */
function cellNoise(i: number, j: number, seed: number): number {
  let h = (i * 73856093) ^ (j * 19349663) ^ (seed * 83492791)
  h = Math.imul(h ^ (h >>> 15), 2246822519)
  h = Math.imul(h ^ (h >>> 13), 3266489917)
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296
}

interface BarcodeProps extends SvgProps {
  seed?: number
  cols?: number
  rows?: number
  pitch?: number
}

/** A stacked code strip in the manner of a PDF417 boarding pass: guard bars at each end, data between. */
export function Barcode({ seed = 418, cols = 64, rows = 11, pitch = 4.18, ...rest }: BarcodeProps) {
  const left = [1, 1, 1, 0, 1, 0, 1, 1, 0]
  const right = [0, 1, 1, 0, 1, 0, 1, 1, 1]
  const dots: Dot[] = []
  for (let i = 0; i < cols; i++) {
    for (let j = 0; j < rows; j++) {
      let on: boolean
      if (i < left.length) on = left[i] === 1
      else if (i >= cols - right.length) on = right[i - (cols - right.length)] === 1
      else if (i === left.length || i === cols - right.length - 1) on = false
      // Data in pairs of rows, as the strip's codewords are drawn.
      else on = cellNoise(i, j >> 1, seed) < 0.56
      if (on) dots.push({ x: i, y: j })
    }
  }
  const width = cols * pitch
  const height = rows * pitch
  return (
    <svg role="img" aria-label="Boarding pass code" width={width} height={height} viewBox={`0 0 ${width} ${height}`} fill="currentColor" {...rest}>
      <Squares dots={dots} pitch={pitch} fill={0.8} />
    </svg>
  )
}

// '#' green dot, 'o' a dot left dark to draw the tick.
const CHECK = [
  '..#######..',
  '.#########.',
  '#########o#',
  '########oo#',
  '#######oo##',
  '#oo###oo###',
  '##oo#oo####',
  '###ooo#####',
  '####o######',
  '.#########.',
  '..#######..',
]

/** A round badge of green dots with a tick left dark in it. */
export function CheckBadge(props: SvgProps) {
  const pitch = 4
  const size = CHECK.length * pitch
  return (
    <svg role="img" aria-label="Checked in" width={size} height={size} viewBox={`0 0 ${size} ${size}`} fill="var(--go)" {...props}>
      <Squares dots={dotsOf(CHECK)} pitch={pitch} />
    </svg>
  )
}

const PLUS = ['..#..', '..#..', '#####', '..#..', '..#..']

/** A small plus of green dots: the release is live. */
export function LiveMark(props: SvgProps) {
  const pitch = 2.6
  const size = PLUS.length * pitch
  return (
    <svg aria-hidden="true" width={size} height={size} viewBox={`0 0 ${size} ${size}`} fill="var(--go)" {...props}>
      <Squares dots={dotsOf(PLUS)} pitch={pitch} fill={0.84} />
    </svg>
  )
}
