import { useMemo } from 'react'
import { BookmarkSimple, ClockCounterClockwise, Export } from '@phosphor-icons/react'
import { AXIS, makeSession, priceToY, VOLUME_PANE, type Candle } from './chartData'

// Geometry in the card's own pixels (531 x 303), measured from the reference.
const W = 531
const H = 303
const FIRST_X = 32
const STEP = 5.87
const BODY = 4.2
const VOLUME_BASE = 241.5
const TIME_X = 36.9
const TIME_GAP = 52.8
const TIMES = ['10:00', '10:30', '11:00', '11:30', '12:00', '12:30', '13:00', '13:30', '14:00', '14:30'] as const
const BUY = { index: 26, y: 160 }
const SELL = { index: 55, y: 97 }

const x = (index: number) => FIRST_X + index * STEP

function linePath(values: number[]): string {
  return values.map((value, i) => `${i === 0 ? 'M' : 'L'}${x(i).toFixed(2)} ${priceToY(value).toFixed(2)}`).join('')
}

const tone = (c: Candle) => (c.close >= c.open ? 'chart__up' : 'chart__down')

interface Ticker {
  symbol: string
  price: string
  change: string
  rising: boolean
  x: number
}

// The first and third chips sit under the portfolio card and the Intraday tile, as in the reference.
const TICKERS: Ticker[] = [
  { symbol: 'AMD', price: '$21.42', change: '1.3%', rising: true, x: 213 },
  { symbol: 'NVDA', price: '$21.42', change: '1.3%', rising: false, x: 321 },
  { symbol: 'TSLA', price: '$21.42', change: '0.8%', rising: true, x: 429 },
]

const RANGES = ['1M', '3M', '6M', '1Y', 'Lifetime'] as const
const RANGE_X = [58, 90, 122, 151.5, 191] as const

/** The candlestick card behind the portfolio card: tickers, price, volume, moving averages, range tabs. */
export function ChartCard() {
  const session = useMemo(() => makeSession(), [])

  return (
    <div className="chart">
      <svg className="chart__svg" viewBox={`0 0 ${W} ${H}`} width={W} height={H} aria-hidden="true" focusable="false">
        {TICKERS.map((t) => (
          <g key={t.symbol} transform={`translate(${t.x} 9)`}>
            <rect className="chart__chip" width="100" height="20" rx="6" />
            <circle className="chart__chip-mark" cx="11" cy="10" r="4" />
            <text className="chart__chip-symbol" x="19" y="12.4">
              {t.symbol}
            </text>
            <text className="chart__chip-price" x="47" y="12.4">
              {t.price}
            </text>
            <path className={t.rising ? 'chart__up' : 'chart__down'} d={t.rising ? 'M73 12.5l2.5-4 2.5 4z' : 'M73 8.5l2.5 4 2.5-4z'} />
            <text className={t.rising ? 'chart__chip-change chart__up' : 'chart__chip-change chart__down'} x="80" y="12.4">
              {t.change}
            </text>
          </g>
        ))}

        {Array.from({ length: 7 }, (_, k) => (
          <text key={k} className="chart__axis" x="9" y={AXIS.topY + k * AXIS.rowGap + 2.4}>
            {AXIS.topPrice - k * AXIS.priceStep}
          </text>
        ))}

        {session.candles.map((c, i) => {
          const h = c.volume * VOLUME_PANE
          return <rect key={`v${i}`} className={`chart__vol ${tone(c)}`} x={x(i) - BODY / 2} y={VOLUME_BASE - h} width={BODY} height={h} />
        })}

        <path className="chart__ma chart__ma--slow" d={linePath(session.slow)} />
        <path className="chart__ma chart__ma--fast" d={linePath(session.fast)} />

        {session.candles.map((c, i) => {
          const top = priceToY(Math.max(c.open, c.close))
          const bottom = priceToY(Math.min(c.open, c.close))
          return (
            <g key={`c${i}`} className={tone(c)}>
              <rect x={x(i) - 0.45} y={priceToY(c.high)} width="0.9" height={priceToY(c.low) - priceToY(c.high)} />
              <rect x={x(i) - BODY / 2} y={top} width={BODY} height={Math.max(1.2, bottom - top)} rx="0.5" />
            </g>
          )
        })}

        <g transform={`translate(${x(BUY.index)} ${BUY.y})`}>
          <path className="chart__tag chart__tag--buy" d="M-13.5 -4.5h11l2.5-3 2.5 3h11v10h-27z" />
          <text className="chart__tag-text" x="0" y="2.9" textAnchor="middle">
            BUY
          </text>
        </g>
        <g transform={`translate(${x(SELL.index)} ${SELL.y})`}>
          <path className="chart__tag chart__tag--sell" d="M-13.5 -5.5h27v10h-11l-2.5 3-2.5-3h-11z" />
          <text className="chart__tag-text" x="0" y="1.9" textAnchor="middle">
            SELL
          </text>
        </g>

        {TIMES.map((time, k) => (
          <text key={time} className="chart__axis chart__axis--time" x={TIME_X + k * TIME_GAP} y="253.5" textAnchor="middle">
            {time}
          </text>
        ))}

        {RANGES.map((range, i) => (
          <g key={range}>
            {range === '6M' ? <rect className="chart__range-pill" x={RANGE_X[i] - 12} y="274" width="24" height="18" rx="6" /> : null}
            <text className={range === '6M' ? 'chart__range chart__range--active' : 'chart__range'} x={RANGE_X[i]} y="285.5" textAnchor="middle">
              {range}
            </text>
          </g>
        ))}
      </svg>
      <div className="chart__tools">
        <ClockCounterClockwise size={11} />
        <Export size={11} />
        <BookmarkSimple size={11} />
      </div>
    </div>
  )
}
