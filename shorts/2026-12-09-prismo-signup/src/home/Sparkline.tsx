import { useId } from 'react'

export type Trend = 'up' | 'down'

interface Shape {
  width: number
  height: number
  /** The marked point: a ring on the line at a local high. */
  ring: readonly [number, number]
  points: readonly (readonly [number, number])[]
}

// The shot draws every sparkline with one of two shapes, chosen by the sign of the day's change.
// Both were traced column by column from the shot (two copies of each, averaged), simplified and
// converted to px at the design's scale, measured from the line's top-left corner.
const SHAPES: Record<Trend, Shape> = {
  up: {
    width: 73.5,
    height: 33.9,
    ring: [48.2, 6.0],
    points: [
      [0, 33.9], [2.9, 31.2], [4.8, 31.1], [8.6, 29.1], [12.4, 28.7], [19.1, 18.7], [23.9, 16.5], [25.8, 16.6],
      [27.7, 17.9], [31.5, 23.6], [33.4, 24.4], [35.3, 22.6], [38.2, 17.5], [42, 13.4], [44.9, 8.9], [48.2, 6],
      [52.5, 8.6], [56.3, 12.9], [60.2, 10.9], [63, 11.9], [64.9, 11.7], [69.7, 7.3], [73.5, 0],
    ],
  },
  down: {
    width: 71.6,
    height: 32,
    ring: [46.8, 10.1],
    points: [
      [0, 0.7], [1.9, 0], [3.8, 1.4], [5.7, 7.4], [6.7, 7.2], [9.5, 2.6], [11.5, 7.9], [13.4, 9.3], [16.2, 4.1],
      [20.1, 0], [22, 5], [23.9, 5.3], [26.7, 11], [27.7, 9.5], [30.6, 15.3], [31.5, 16], [33.4, 14.3], [36.3, 17.4],
      [39.2, 14.3], [40.1, 14.4], [41.1, 16.2], [46.8, 10.1], [50.6, 26.7], [56.3, 25.6], [57.3, 23.9], [60.2, 28.2],
      [63, 28.2], [64, 31.9], [66.8, 29.4], [68.8, 31], [70.7, 30.6], [71.6, 32],
    ],
  },
}

/** How far below the line's lowest point the fill fades out. */
const FILL_DEPTH = 7

interface SparklineProps {
  trend: Trend
  className?: string
  /** Draw the same shape at another size [width, height], px; the line and ring keep their weight. */
  size?: readonly [number, number]
}

/** A small price line with a soft fill below it. Decorative: the price and change are printed beside it. */
export function Sparkline({ trend, className, size }: SparklineProps) {
  const gradient = `spark-${useId().replace(/[^a-zA-Z0-9_-]/g, '')}`
  const shape = SHAPES[trend]
  const sx = size ? size[0] / shape.width : 1
  const sy = size ? size[1] / shape.height : 1
  const width = shape.width * sx
  const height = shape.height * sy
  const ring = [shape.ring[0] * sx, shape.ring[1] * sy] as const
  const line = shape.points.map(([x, y], i) => `${i === 0 ? 'M' : 'L'}${(x * sx).toFixed(2)} ${(y * sy).toFixed(2)}`).join('')
  const area = `${line}V${height + FILL_DEPTH * sy}H0Z`
  return (
    <svg
      className={`spark spark--${trend}${className ? ` ${className}` : ''}`}
      width={width}
      height={height}
      viewBox={`0 0 ${width} ${height}`}
      overflow="visible"
      aria-hidden="true"
      focusable="false"
    >
      <defs>
        <linearGradient id={gradient} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="currentColor" stopOpacity="0.2" />
          <stop offset="0.55" stopColor="currentColor" stopOpacity="0.06" />
          <stop offset="1" stopColor="currentColor" stopOpacity="0" />
        </linearGradient>
      </defs>
      <path d={area} fill={`url(#${gradient})`} />
      <path className="spark__line" d={line} />
      <circle className="spark__halo" cx={ring[0]} cy={ring[1]} r="7.4" />
      <circle className="spark__ring" cx={ring[0]} cy={ring[1]} r="3.7" />
    </svg>
  )
}
