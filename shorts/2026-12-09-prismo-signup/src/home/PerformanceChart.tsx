import { useId, useMemo, useState, type KeyboardEvent, type PointerEvent } from 'react'
import { href } from '../router'
import { RANGES, type Range } from './investData'
import { AVERAGES, CANDLES, DOT_X, type Candle } from './performanceData'
import { UiIcon } from './UiIcon'
import { useWidth } from './useWidth'

// The chart's frame, in px: as wide as the card (799 in the design), 354 px tall below the header rule.
// The plot keeps the design's 74 px axis gutter on the left and 29 px on the right at every width.
const DESIGN_WIDTH = 799
const HEIGHT = 354
const PLOT_LEFT = 74
const RIGHT_GUTTER = 29
const PLOT_TOP = 40
const PLOT_BOTTOM = 302

// The y axis as the design labels it: 2,350 sits at y 61.5 and each 50 drops 76 px.
const AXIS = [2350, 2300, 2250, 2200] as const
const Y_2350 = 61.5
const PX_PER_UNIT = 76 / 50

function priceAt(y: number): number {
  return 2350 - (y - Y_2350) / PX_PER_UNIT
}

function format(price: number): string {
  return price.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
}

/** How many of the traced candles each range shows; the series covers six months. */
const WINDOW: Partial<Record<Range, number>> = { '1M': 8, '3M': 22, '6M': CANDLES.length }

interface Ohlc {
  open: number
  high: number
  low: number
  close: number
}

function ohlc(candle: Candle): Ohlc {
  const top = priceAt(candle.top)
  const bottom = priceAt(candle.bottom)
  return {
    open: candle.trend === 'up' ? bottom : top,
    close: candle.trend === 'up' ? top : bottom,
    high: priceAt(candle.high),
    low: priceAt(candle.low),
  }
}

/** A smooth path through points (Catmull-Rom turned into cubic Béziers), as the design draws its averages. */
function smooth(points: readonly (readonly [number, number])[]): string {
  if (points.length === 0) return ''
  let d = `M${points[0][0]} ${points[0][1]}`
  for (let i = 0; i < points.length - 1; i += 1) {
    const p0 = points[Math.max(0, i - 1)]
    const p1 = points[i]
    const p2 = points[i + 1]
    const p3 = points[Math.min(points.length - 1, i + 2)]
    const c1x = p1[0] + (p2[0] - p0[0]) / 6
    const c1y = p1[1] + (p2[1] - p0[1]) / 6
    const c2x = p2[0] - (p3[0] - p1[0]) / 6
    const c2y = p2[1] - (p3[1] - p1[1]) / 6
    d += `C${c1x.toFixed(2)} ${c1y.toFixed(2)} ${c2x.toFixed(2)} ${c2y.toFixed(2)} ${p2[0].toFixed(2)} ${p2[1].toFixed(2)}`
  }
  return d
}

/** The traced series runs from the design's plot left (74) to its plot right (770). */
const TRACED_LEFT = PLOT_LEFT
const TRACED_RIGHT = DESIGN_WIDTH - RIGHT_GUTTER

/** The x mapping for a window of the last `count` candles onto a plot ending at `plotRight`, edge to edge. */
function useWindow(count: number, plotRight: number) {
  return useMemo(() => {
    const shown = CANDLES.slice(CANDLES.length - count)
    const full = count >= CANDLES.length
    const x0 = full ? TRACED_LEFT : shown[0].x - 10
    const x1 = full ? TRACED_RIGHT : shown[shown.length - 1].x + 10
    const k = (plotRight - PLOT_LEFT) / (x1 - x0)
    const map = (x: number) => PLOT_LEFT + (x - x0) * k
    return { shown, k, map, x0, x1 }
  }, [count, plotRight])
}

function csv(candles: readonly Candle[]): string {
  const rows = candles.map((candle, index) => {
    const v = ohlc(candle)
    return [index + 1, v.open, v.high, v.low, v.close].map((n, i) => (i === 0 ? String(n) : n.toFixed(2))).join(',')
  })
  return ['candle,open,high,low,close', ...rows].join('\n')
}

export function PerformanceChart() {
  const [range, setRange] = useState<Range>('6M')
  const [active, setActive] = useState<number | null>(null)
  // Only keyboard steps are announced; announcing every pointer move would flood a screen reader.
  const [announce, setAnnounce] = useState(false)
  const titleId = useId()
  const descId = useId()
  const clipId = `perf-clip-${useId().replace(/[^a-zA-Z0-9_-]/g, '')}`
  const count = WINDOW[range] ?? 0
  const [plotRef, measured] = useWidth<HTMLDivElement>()
  const width = measured > 0 ? measured : DESIGN_WIDTH
  const plotRight = width - RIGHT_GUTTER
  const { shown, k, map, x0, x1 } = useWindow(Math.max(count, 1), plotRight)
  const hasData = count > 0
  const bodyWidth = (w: number) => Math.min(w * k, 22)

  const lines = AVERAGES.map((average) => {
    const points = DOT_X.map((x, i) => [map(x), average.y[i]] as const).filter((_, i) => DOT_X[i] >= x0 - 20 && DOT_X[i] <= x1 + 20)
    return { ...average, points }
  })

  const first = shown[0]
  const last = shown[shown.length - 1]
  const summary = hasData
    ? `Portfolio value, ${range}: ${shown.length} candles, from about ${format(ohlc(first).open)} to ${format(ohlc(last).close)}. Use the left and right arrow keys to read each candle.`
    : ''

  const move = (index: number) => {
    setAnnounce(true)
    setActive(Math.max(0, Math.min(shown.length - 1, index)))
  }

  const pick = (r: Range) => {
    setRange(r)
    setActive(null)
  }

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (!hasData) return
    const current = active ?? shown.length - 1
    if (event.key === 'ArrowLeft') move(current - 1)
    else if (event.key === 'ArrowRight') move(current + 1)
    else if (event.key === 'Home') move(0)
    else if (event.key === 'End') move(shown.length - 1)
    else if (event.key === 'Escape') setActive(null)
    else return
    event.preventDefault()
  }

  const onPointerMove = (event: PointerEvent<HTMLDivElement>) => {
    if (!hasData) return
    const box = event.currentTarget.getBoundingClientRect()
    const x = ((event.clientX - box.left) / box.width) * width
    let best = 0
    shown.forEach((candle, i) => {
      if (Math.abs(map(candle.x) - x) < Math.abs(map(shown[best].x) - x)) best = i
    })
    setAnnounce(false)
    setActive(best)
  }

  const download = () => {
    const url = URL.createObjectURL(new Blob([csv(shown)], { type: 'text/csv' }))
    const link = document.createElement('a')
    link.href = url
    link.download = `portfolio-${range}.csv`
    link.click()
    URL.revokeObjectURL(url)
  }

  const focus = active !== null && hasData ? shown[active] : null
  const focusValues = focus ? ohlc(focus) : null
  const tipLeft = focus ? map(focus.x) : 0

  return (
    <section className="perf" aria-labelledby={titleId}>
      <div className="perf__head">
        <h2 className="perf__title" id={titleId}>
          Performance
        </h2>
        <div className="perf__tools">
          <div className="perf__ranges" role="group" aria-label="Range">
            {RANGES.map((r) => (
              <button key={r} type="button" className="perf__range" aria-pressed={r === range} onClick={() => pick(r)}>
                {r}
              </button>
            ))}
          </div>
          <a className="perf__icon" href={href('/investments/stocks/statement')} aria-label="Pick dates">
            <UiIcon name="calendar" />
          </a>
          <button className="perf__icon" type="button" aria-label={`Download the ${range} candles as CSV`} onClick={download} disabled={!hasData}>
            <UiIcon name="download" />
          </button>
        </div>
      </div>
      <div
        className="perf__plot"
        ref={plotRef}
        tabIndex={hasData ? 0 : -1}
        role={hasData ? 'group' : undefined}
        aria-label={hasData ? `Performance chart, ${range}` : undefined}
        aria-describedby={hasData ? descId : undefined}
        onKeyDown={onKeyDown}
        onPointerMove={onPointerMove}
        onPointerLeave={() => setActive(null)}
      >
        <svg className="perf__svg" viewBox={`0 0 ${width} ${HEIGHT}`} width={width} height={HEIGHT} aria-hidden="true" focusable="false">
          <defs>
            <clipPath id={clipId}>
              <rect x={PLOT_LEFT - 6} y={0} width={plotRight - PLOT_LEFT + 12} height={HEIGHT} />
            </clipPath>
          </defs>
          {AXIS.map((value, i) => (
            <text key={value} className="perf__axis" x={21} y={Y_2350 + i * 76} dominantBaseline="central">
              {value.toLocaleString('en-US')}
            </text>
          ))}
          <path className="perf__floor" d={`M${PLOT_LEFT} ${PLOT_BOTTOM}H${plotRight}`} />
          {hasData ? (
            <g clipPath={`url(#${clipId})`}>
              {shown.map((candle) => {
                const x = map(candle.x)
                const w = bodyWidth(candle.w)
                return (
                  <g key={candle.x} className={`perf__candle perf__candle--${candle.trend}`}>
                    <path d={`M${x} ${candle.high}V${candle.low}`} />
                    <rect x={x - w / 2} y={candle.top} width={w} height={Math.max(candle.bottom - candle.top, 1)} />
                  </g>
                )
              })}
              <path className="perf__ref" d={`M${PLOT_LEFT} 142.5H${plotRight}`} />
              {lines.map((line) => (
                <g key={line.id}>
                  <path d={smooth(line.points)} fill="none" stroke={line.line} strokeWidth="2" strokeLinecap="round" />
                  {line.points.map(([x, y]) => (
                    <circle key={x} cx={x} cy={y} r="2.75" fill={line.dot} />
                  ))}
                </g>
              ))}
              {focus ? <path className="perf__cross" d={`M${tipLeft} ${PLOT_TOP - 20}V${PLOT_BOTTOM}`} /> : null}
            </g>
          ) : null}
        </svg>
        {!hasData ? <p className="perf__empty">No {range} data in this demo. Pick 1M, 3M or 6M.</p> : null}
        {focus && focusValues ? (
          <div className="perf__tip" style={{ left: `${(tipLeft / width) * 100}%` }} data-side={tipLeft > width / 2 ? 'left' : 'right'}>
            <span>O {format(focusValues.open)}</span>
            <span>H {format(focusValues.high)}</span>
            <span>L {format(focusValues.low)}</span>
            <span>C {format(focusValues.close)}</span>
          </div>
        ) : null}
        <p className="sr-only" id={descId}>
          {summary}
        </p>
        <p className="sr-only" role="status">
          {announce && focus && focusValues && active !== null
            ? `Candle ${active + 1} of ${shown.length}: open ${format(focusValues.open)}, high ${format(focusValues.high)}, low ${format(focusValues.low)}, close ${format(focusValues.close)}.`
            : ''}
        </p>
      </div>
    </section>
  )
}
