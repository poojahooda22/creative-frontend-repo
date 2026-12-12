import { useMemo, useRef, useState } from 'react'
import { href } from '../router'
import { IndexChart } from './IndexChart'
import { Section } from './Explore'
import { FNO_WATCHLISTS } from './InvestFno'
import chipApple from './markets/chip-apple.webp'
import chipMeta from './markets/chip-meta.webp'
import chipNvidia from './markets/chip-nvidia.webp'
import flagUs from './markets/flag-us.webp'
import fxAwg from './markets/fx-awg.webp'
import fxChf from './markets/fx-chf.webp'
import fxCny from './markets/fx-cny.webp'
import fxEur from './markets/fx-eur.webp'
import fxGbp from './markets/fx-gbp.webp'
import fxJpy from './markets/fx-jpy.webp'
import { UiIcon, type UiIconName } from './UiIcon'
import { Watchlists } from './Watchlists'
import './page.css'
import './markets.css'

// Markets: demo data copied from the design's "Market" frame.

interface IndexChip {
  slug: string
  label: string
  logo: string
  price: string
  change: string
  trend: 'up' | 'down'
}

const INDEX_CHIPS: readonly IndexChip[] = [
  { slug: 'aapl', label: 'AAPL', logo: chipApple, price: '$21.42', change: '13%', trend: 'up' },
  { slug: 'meta', label: 'META', logo: chipMeta, price: '$21.42', change: '13%', trend: 'up' },
  { slug: 'nvda', label: 'NVDA', logo: chipNvidia, price: '$21.42', change: '13%', trend: 'down' },
  { slug: 'meta-2', label: 'META', logo: chipMeta, price: '$21.42', change: '13%', trend: 'up' },
]
const CHART_SYMBOL = 'nvda'

/** The axis in even steps (the design's own labels are placeholders out of order). */
const Y_LABELS = [2300, 2295, 2290, 2285, 2280, 2275, 2270, 2265]
const RANGES = ['1D', '1M', '3M', '6M', '1Y', 'Lifetime'] as const
type Range = (typeof RANGES)[number]
const TYPES: readonly { id: string; label: string; icon: UiIconName }[] = [
  { id: 'candles', label: 'Candles', icon: 'type-line' },
  { id: 'pie', label: 'Share of volume', icon: 'type-pie' },
  { id: 'bars', label: 'Bars', icon: 'type-bars' },
  { id: 'area', label: 'Area', icon: 'type-area' },
]

interface FxRow {
  pair: string
  flag: string
  today: string
  moves: readonly string[]
}

const FX_COLUMNS = ['Week', 'Month', '6 Months', 'Year', '5 Years', 'Lifetime'] as const

const FOREX: readonly FxRow[] = [
  { pair: 'EUR to USD', flag: fxEur, today: '0.3482', moves: ['+4.36%', '+1.46%', '+1.67%', '-3.58%', '-2.56%', '+1.47'] },
  { pair: 'JPY to USD', flag: fxJpy, today: '0.2037', moves: ['+9.21%', '+7.26%', '+4.69%', '-4.77%', '-1.35%', '-9.25%'] },
  { pair: 'GBP to USD', flag: fxGbp, today: '0.4397', moves: ['+1.58%', '+6.49%', '+5.65%', '-7.61%', '-5.55%', '-7.39%'] },
  { pair: 'CHF to USD', flag: fxChf, today: '0.9077', moves: ['-7.99%', '+4.01%', '+5.50%', '-6.75%', '+2.96', '-7.50%'] },
  { pair: 'AWG to USD', flag: fxAwg, today: '0.2816', moves: ['+3.08%', '+1.89%', '-5.52%', '-3.29%', '-4.43%', '-0.08%'] },
  { pair: 'CNY to USD', flag: fxCny, today: '1.7696', moves: ['-2.86%', '+0.84%', '-5.48%', '-1.92%', '-0.98%', '+2.57%'] },
]

function csv(): string {
  const head = ['Currency', 'Today', ...FX_COLUMNS].join(',')
  return [head, ...FOREX.map((row) => [row.pair, row.today, ...row.moves].join(','))].join('\n')
}

function IndicesCard() {
  const [range, setRange] = useState<Range>('6M')
  const [type, setType] = useState('candles')
  const stripRef = useRef<HTMLUListElement>(null)
  const hasData = range === '6M' && type === 'candles'
  return (
    <section className="midx" aria-labelledby="midx-title">
      <div className="midx__head">
        <h2 className="midx__title" id="midx-title">
          Major Indices
        </h2>
        <ul className="midx__chips" ref={stripRef}>
          {INDEX_CHIPS.map((chip) => (
            <li key={chip.slug}>
              <a className="midx__chip" href={href(`/stocks/${chip.slug.replace(/-\d+$/, '')}`)} aria-current={chip.slug === CHART_SYMBOL ? 'true' : undefined}>
                <img src={chip.logo} alt="" width={21} height={21} />
                <span className="midx__ticker">{chip.label}</span>
                <span className="midx__price">{chip.price}</span>
                <span className={`midx__change imove--${chip.trend}`}>
                  <svg width="8" height="7" viewBox="0 0 8 7" aria-hidden="true" focusable="false">
                    <path d={chip.trend === 'up' ? 'M4 0L8 7H0Z' : 'M4 7L0 0H8Z'} fill="currentColor" />
                  </svg>
                  <span className="sr-only">{chip.trend === 'up' ? 'up ' : 'down '}</span>
                  {chip.change}
                </span>
              </a>
            </li>
          ))}
        </ul>
        <button className="midx__next" type="button" aria-label="More indices" onClick={() => stripRef.current?.scrollBy({ left: 160, behavior: 'smooth' })}>
          <UiIcon name="arrow-right" />
        </button>
      </div>
      <div className="midx__plot">
        <ol className="midx__y" aria-hidden="true">
          {Y_LABELS.map((value) => (
            <li key={value}>{value}</li>
          ))}
        </ol>
        {hasData ? (
          <IndexChart symbol={CHART_SYMBOL} />
        ) : (
          <p className="midx__empty">{range !== '6M' ? `No ${range} data in this demo.` : 'Only the candle view is in this demo.'}</p>
        )}
      </div>
      <div className="midx__foot">
        <div className="midx__ranges" role="group" aria-label="Range">
          {RANGES.map((r) => (
            <button key={r} className="midx__range" type="button" aria-pressed={r === range} onClick={() => setRange(r)}>
              {r}
            </button>
          ))}
        </div>
        <div className="midx__types" role="group" aria-label="Chart type">
          {TYPES.map((t) => (
            <button key={t.id} className="midx__type" type="button" aria-pressed={t.id === type} aria-label={t.label} onClick={() => setType(t.id)}>
              <UiIcon name={t.icon} />
            </button>
          ))}
        </div>
      </div>
    </section>
  )
}

function downloadForex() {
  const url = URL.createObjectURL(new Blob([csv()], { type: 'text/csv' }))
  const link = document.createElement('a')
  link.href = url
  link.download = 'forex.csv'
  link.click()
  URL.revokeObjectURL(url)
}

function ForexTable() {
  return (
    <table className="fx">
      <caption className="sr-only">Currencies against the US dollar</caption>
      <thead>
        <tr>
          <th scope="col">Currency</th>
          <th scope="col">Today</th>
          {FX_COLUMNS.map((c) => (
            <th key={c} scope="col">
              {c}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {FOREX.map((row) => (
          <tr key={row.pair}>
            <th scope="row">
              <span className="fx__pair">
                <img src={row.flag} alt="" width={31} height={23} />
                {row.pair}
              </span>
            </th>
            <td>{row.today}</td>
            {row.moves.map((move, i) => (
              <td key={FX_COLUMNS[i]} className={move.startsWith('-') ? 'imove--down' : 'imove--up'}>
                {move}
              </td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  )
}

// ---------------------------------------------------------------- economic calendar

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'] as const
/** Days the design marks with an event, in December 2022. */
const EVENT_DAYS = new Set(['2022-12-08', '2022-12-14', '2022-12-19', '2022-12-30'])

const key = (year: number, month: number, day: number) => `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`

function Calendar() {
  const [view, setView] = useState({ year: 2022, month: 11 })
  const [range, setRange] = useState<{ start: string; end: string | null }>({ start: '2022-12-22', end: '2022-12-30' })
  const monthName = new Date(view.year, view.month, 1).toLocaleString('en-US', { month: 'long' })
  const cells = useMemo(() => {
    const first = new Date(view.year, view.month, 1).getDay()
    const days = new Date(view.year, view.month + 1, 0).getDate()
    return [...Array.from({ length: first }, () => null), ...Array.from({ length: days }, (_, i) => i + 1)]
  }, [view])
  const rows = Array.from({ length: Math.ceil(cells.length / 7) }, (_, r) => cells.slice(r * 7, r * 7 + 7))

  const step = (delta: number) => {
    const month = view.month + delta
    setView({ year: view.year + Math.floor(month / 12), month: ((month % 12) + 12) % 12 })
  }

  const pick = (day: string) => {
    if (range.end !== null || day < range.start) setRange({ start: day, end: null })
    else setRange({ start: range.start, end: day })
  }

  const inRange = (day: string) => day >= range.start && day <= (range.end ?? range.start)

  return (
    <div className="cal">
      <p className="cal__now">
        Today
        <span className="cal__dot" aria-hidden="true" />
        <span className="cal__time">15:00</span>
        <a className="cal__icon" href={href('/markets/events')} aria-label="All market events">
          <UiIcon name="calendar-check" />
        </a>
      </p>
      <p className="cal__event">
        <img src={flagUs} alt="United States:" width={23} height={23} />
        2-Year Note Auction
      </p>
      <div className="cal__month">
        <p className="cal__title" aria-live="polite">
          {monthName} {view.year}
        </p>
        <button className="cal__step cal__step--back" type="button" aria-label="Previous month" onClick={() => step(-1)}>
          <UiIcon name="chevron-right" />
        </button>
        <button className="cal__step" type="button" aria-label="Next month" onClick={() => step(1)}>
          <UiIcon name="chevron-right" />
        </button>
      </div>
      <table className="cal__grid">
        <caption className="sr-only">
          {monthName} {view.year}. Pick a first and a last day.
        </caption>
        <thead>
          <tr>
            {WEEKDAYS.map((d) => (
              <th key={d} scope="col" abbr={d}>
                {d}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, r) => (
            <tr key={r}>
              {Array.from({ length: 7 }, (_, c) => {
                const day = row[c] ?? null
                if (day === null) return <td key={c} />
                const k = key(view.year, view.month, day)
                const selected = inRange(k)
                const edge = k === range.start || k === range.end
                const before = row[c - 1]
                const after = row[c + 1]
                const prev = typeof before === 'number' && inRange(key(view.year, view.month, before))
                const next = typeof after === 'number' && inRange(key(view.year, view.month, after))
                return (
                  <td key={c} className="cal__cell" data-in={selected || undefined} data-first={selected && !prev ? true : undefined} data-last={selected && !next ? true : undefined}>
                    <button className="cal__day" type="button" aria-pressed={selected} data-edge={edge || undefined} onClick={() => pick(k)}>
                      {day}
                      {EVENT_DAYS.has(k) ? (
                        <>
                          <span className="cal__mark" aria-hidden="true" />
                          <span className="sr-only">, has events</span>
                        </>
                      ) : null}
                    </button>
                  </td>
                )
              })}
            </tr>
          ))}
        </tbody>
      </table>
      <dl className="cal__strip">
        <div>
          <dt>Actual</dt>
          <dd>18:05</dd>
        </div>
        <div>
          <dt>Forecast</dt>
          <dd>
            <UiIcon name="gauge" />
          </dd>
        </div>
        <div>
          <dt>Prior</dt>
          <dd>4.335%</dd>
        </div>
      </dl>
    </div>
  )
}

/** Markets: the major indices chart and currencies; the economic calendar and F&O watchlists beside. */
export function MarketsPage() {
  return (
    <div className="dpage dpage--mkt">
      <div className="dpage__main">
        <div className="mbar">
          <a className="mbar__country" href={href('/markets/countries')}>
            <img src={flagUs} alt="" width={20} height={20} />
            United States
            <UiIcon name="chevron-down" />
          </a>
          <div className="mbar__links">
            <a className="mbar__link" href={href('/markets/map')}>
              <UiIcon name="globe" />
              Geographical View
            </a>
            <button className="mbar__link" type="button" onClick={downloadForex}>
              <UiIcon name="download-circle" />
              Download
            </button>
          </div>
        </div>
        <IndicesCard />
        <Section className="sec--fx" title="Forex & Currencies" more={{ label: 'View all', path: '/markets/forex' }}>
          <div className="fx__wrap">
            <ForexTable />
          </div>
        </Section>
      </div>
      <div className="dpage__side">
        <Section className="sec--cal" title="Economic Calendar" more={{ label: 'Market Events', path: '/markets/events' }}>
          <Calendar />
        </Section>
        <Section className="sec--fwl" title="F&O Watchlists" more={{ label: 'View all', path: '/watchlist' }}>
          <Watchlists initial={FNO_WATCHLISTS} initialOpen="tech-giants" className="wl--rainbow" />
        </Section>
      </div>
    </div>
  )
}
