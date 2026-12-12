import { useId, useMemo } from 'react'
import {
  CANDLE_PITCH,
  CANDLE_X0,
  CANDLES,
  SIGNALS,
  VOLUME,
  VOLUME_FLOOR,
  VOLUME_PITCH,
  VOLUME_X0,
  type CandleRow,
} from './marketsData'
import { useWidth } from './useWidth'

// Geometry in px, measured from the design's plot (777 x 300; the card shows its first 775 px).
const DESIGN_WIDTH = 775
const HEIGHT = 300
const BODY = 8.8
const BAR = 7.3
/** The time axis: 10:00 is centred 16.6 px in and each half hour is 79.88 px further. */
const TIME_X0 = 16.6
const HALF_HOUR = 79.88
const LABEL_HALF = 17
const FIRST_MINUTE = 10 * 60

/** The faint dashed grid: rows every 20.36 px down to the volume, columns every 35.5 px from x 38. */
const GRID_ROWS = Array.from({ length: 14 }, (_, i) => 1 + i * 20.36)
const GRID_BOTTOM = 266
const GRID_X0 = 38
const GRID_STEP = 35.5

/**
 * The averages, as drawn: simple moving averages of 7 and 25 candles (and 4 and 15 volume bars), fitted to
 * the design's lines within 1.3 px. Each fades from orange through yellow to cyan, the slow one redder at the
 * start. The design's lines enter from earlier in the day, so each window starts filled with a seed level.
 */
type Stops = readonly (readonly [number, string])[]
const AVERAGES: readonly { id: string; period: number; seed: number; stops: Stops }[] = [
  { id: 'fast', period: 7, seed: 80, stops: [[0, '#ff8644'], [0.5, '#ffb85a'], [0.78, '#ffdc5f'], [1, '#2bfaff']] },
  { id: 'slow', period: 25, seed: 68, stops: [[0, '#ff5637'], [0.5, '#ffa055'], [0.78, '#ffdc5f'], [1, '#2dfcff']] },
]
const VOLUME_AVERAGES: readonly { id: string; period: number; seed: number }[] = [
  { id: 'volume-fast', period: 4, seed: 290 },
  { id: 'volume-slow', period: 15, seed: 292 },
]
const VOLUME_STOPS: Stops = [[0, '#ffeea8'], [0.25, '#ffe762'], [0.75, '#dfff77'], [1, '#4fffd8']]

const candleX = (i: number) => CANDLE_X0 + i * CANDLE_PITCH
const barX = (i: number) => VOLUME_X0 + i * VOLUME_PITCH
const close = (row: CandleRow) => (row[0] === 'up' ? row[1] : row[2])

function timeLabel(index: number): string {
  const minutes = FIRST_MINUTE + index * 30
  return `${Math.floor(minutes / 60) % 24}:${String(minutes % 60).padStart(2, '0')}`
}

/** A simple moving average over screen y values (a lower y is a higher price); the window starts at `seed`. */
function sma(values: readonly number[], period: number, seed: number): number[] {
  const window: number[] = Array.from({ length: period }, () => seed)
  let sum = seed * period
  return values.map((value) => {
    sum += value - (window.shift() ?? 0)
    window.push(value)
    return sum / period
  })
}

function polyline(xs: readonly number[], ys: readonly number[]): string {
  return ys.map((y, i) => `${i === 0 ? 'M' : 'L'}${xs[i].toFixed(2)} ${y.toFixed(2)}`).join('')
}

/** The tag the design pins to a candle: 42 x 18.5 px with an 8 px pointer, its text knocked out. */
function tagPath(cx: number, apex: number, side: 'above' | 'below'): string {
  const r = 3
  const left = cx - 21
  const right = cx + 21
  const top = side === 'below' ? apex + 4 : apex - 22.5
  const bottom = top + 18.5
  const pointer =
    side === 'below'
      ? `M${cx - 4} ${top}L${cx} ${apex}L${cx + 4} ${top}`
      : `M${cx + 4} ${bottom}L${cx} ${apex}L${cx - 4} ${bottom}`
  const box = `M${left + r} ${top}H${right - r}Q${right} ${top} ${right} ${top + r}V${bottom - r}Q${right} ${bottom} ${right - r} ${bottom}H${left + r}Q${left} ${bottom} ${left} ${bottom - r}V${top + r}Q${left} ${top} ${left + r} ${top}Z`
  return `${box}${pointer}Z`
}

interface IndexChartProps {
  symbol: string
}

/**
 * The major-indices chart: the design's candles, volume and averages, drawn at the plot's own width.
 * A wider card shows more of the day (the series continues past 14:30) instead of stretching the candles.
 */
export function IndexChart({ symbol }: IndexChartProps) {
  const [ref, measured] = useWidth<HTMLDivElement>()
  const width = measured > 0 ? measured : DESIGN_WIDTH
  const ids = useId().replace(/[^a-zA-Z0-9_-]/g, '')
  const clipId = `midx-clip-${ids}`
  const gradient = (name: string) => `midx-${name}-${ids}`

  const chart = useMemo(() => {
    const candleCount = Math.min(CANDLES.length, Math.ceil((width - CANDLE_X0 + BODY / 2) / CANDLE_PITCH) + 1)
    const candles = CANDLES.slice(0, candleCount)
    const barCount = Math.min(VOLUME.length, Math.ceil((width - VOLUME_X0 + BAR / 2) / VOLUME_PITCH) + 1)
    const bars = VOLUME.slice(0, barCount)
    const cxs = candles.map((_, i) => candleX(i))
    const closes = candles.map(close)
    const bxs = bars.map((_, i) => barX(i))
    const tops = bars.map((bar) => bar[1])
    const labelCount = Math.max(1, Math.floor((width - LABEL_HALF - TIME_X0) / HALF_HOUR) + 1)
    const labels = Array.from({ length: labelCount }, (_, i) => ({ x: TIME_X0 + i * HALF_HOUR, text: timeLabel(i) }))
    const columns = Array.from({ length: Math.max(0, Math.floor((width - GRID_X0) / GRID_STEP) + 1) }, (_, i) => GRID_X0 + i * GRID_STEP)
    return {
      candles,
      bars,
      averages: AVERAGES.map((average) => ({ ...average, d: polyline(cxs, sma(closes, average.period, average.seed)) })),
      volumeAverages: VOLUME_AVERAGES.map((average) => ({ ...average, d: polyline(bxs, sma(tops, average.period, average.seed)) })),
      signals: SIGNALS.filter((signal) => signal.candle < candles.length),
      grid: `${GRID_ROWS.map((y) => `M0 ${y}H${width}`).join('')}${columns.map((x) => `M${x} 0V${GRID_BOTTOM}`).join('')}`,
      labels,
    }
  }, [width])

  const last = chart.labels[chart.labels.length - 1]
  const description = `${symbol.toUpperCase()}, sample intraday candles from 10:00 to ${last.text} with volume below, a buy signal near 11:30 and a sell signal near 13:00.`

  return (
    <div className="midx__canvas" ref={ref}>
      <svg className="midx__svg" width={width} height={HEIGHT} viewBox={`0 0 ${width} ${HEIGHT}`} role="img" aria-label={description}>
        <defs>
          <clipPath id={clipId}>
            <rect width={width} height={HEIGHT} />
          </clipPath>
          {[...AVERAGES, { id: 'volume', stops: VOLUME_STOPS }].map((line) => (
            <linearGradient key={line.id} id={gradient(line.id)} x1="0" y1="0" x2={width} y2="0" gradientUnits="userSpaceOnUse">
              {line.stops.map(([offset, color]) => (
                <stop key={offset} offset={offset} stopColor={color} />
              ))}
            </linearGradient>
          ))}
        </defs>
        <g clipPath={`url(#${clipId})`}>
          <path className="midx__grid" d={chart.grid} />
          {chart.bars.map(([move, top], i) => (
            <rect key={`v${i}`} className={`midx__bar midx__bar--${move}`} x={barX(i) - BAR / 2} y={top} width={BAR} height={VOLUME_FLOOR - top} />
          ))}
          <g className="midx__avg midx__avg--volume" stroke={`url(#${gradient('volume')})`}>
            {chart.volumeAverages.map((line) => (
              <path key={line.id} d={line.d} />
            ))}
          </g>
          {chart.candles.map(([move, top, bottom, high, low], i) => {
            const x = candleX(i)
            return (
              <g key={`c${i}`} className={`midx__candle midx__candle--${move}`}>
                <path d={`M${x} ${high}V${low}`} />
                <rect x={x - BODY / 2} y={top} width={BODY} height={Math.max(bottom - top, 1)} />
              </g>
            )
          })}
          <g className="midx__avg">
            {chart.averages.map((line) => (
              <path key={line.id} d={line.d} stroke={`url(#${gradient(line.id)})`} />
            ))}
          </g>
          {chart.signals.map((signal) => {
            const row = CANDLES[signal.candle]
            const x = candleX(signal.candle)
            const buy = signal.kind === 'buy'
            // As drawn: the buy pointer sits 10 px under the candle's wick, the sell pointer 7.5 px over it.
            const apex = buy ? row[4] + 10 : row[3] - 7.5
            const top = buy ? apex + 4 : apex - 22.5
            return (
              <g key={signal.kind} className={`midx__tag midx__tag--${signal.kind}`}>
                <path d={tagPath(x, apex, buy ? 'below' : 'above')} />
                <text x={x} y={top + 13.5} textAnchor="middle">
                  {buy ? 'BUY' : 'SELL'}
                </text>
              </g>
            )
          })}
        </g>
      </svg>
      <ol className="midx__x" aria-hidden="true">
        {chart.labels.map((label) => (
          <li key={label.x} style={{ left: `${label.x}px` }}>
            {label.text}
          </li>
        ))}
      </ol>
    </div>
  )
}
