import { useId, useRef, useState, type CSSProperties } from 'react'
import { HOME, href } from '../router'
import { COMPANIES, formatChange, formatPrice, isTicker } from './data'
import type { OrderStock } from './investData'
import hdfcLogo from './logos/hdfc.webp'
import flashBadge from './mf/flash-badge.webp'
import { OrderPanel } from './OrderPanel'
import { HDFC_BANK, type StockDetail } from './stockData'
import { UiIcon } from './UiIcon'
import './page.css'
import './order.css'
import './stock.css'

const RANGES = ['24H', '1W', '1M', '1Y', '5Y', 'YTD'] as const
type Range = (typeof RANGES)[number]

// The plot as the design draws it: 792 x 315, the current price at y 62.3 where the line ends.
const PLOT_W = 792
const PLOT_H = 315
const LINE_TOP = 4.5
const NOW: readonly [number, number] = [685.5, 62.3]
// The plot stretches to its box, so the dot and the price label are placed in HTML at the same shares of it.
const NOW_AT = { '--now-x': `${(NOW[0] / PLOT_W) * 100}%`, '--now-y': `${(NOW[1] / PLOT_H) * 100}%` } as CSSProperties

/** What the dpage knows about a stock: HDFC Bank in full, other companies by price only. */
function detailFor(slug: string): StockDetail | null {
  if (slug === HDFC_BANK.slug) return HDFC_BANK
  const symbol = slug.toUpperCase()
  if (!isTicker(symbol)) return null
  const company = COMPANIES[symbol]
  return {
    slug,
    name: company.name,
    sector: 'Stock',
    symbol: `NASDAQ: ${company.symbol}`,
    price: formatPrice(company.price),
    change: formatChange(company.change),
    trend: company.change < 0 ? 'down' : 'up',
    stats: [],
    line: [],
  }
}

export function hasStockPage(slug: string): boolean {
  return detailFor(slug) !== null
}

export function stockName(slug: string): string {
  return detailFor(slug)?.name ?? slug.toUpperCase()
}

function PriceChart({ stock }: { stock: StockDetail }) {
  const [range, setRange] = useState<Range>('24H')
  const [watched, setWatched] = useState(false)
  const [note, setNote] = useState('')
  const cardRef = useRef<HTMLDivElement>(null)
  const fill = `price-fill-${useId().replace(/[^a-zA-Z0-9_-]/g, '')}`
  const hasLine = range === '24H' && stock.line.length > 0
  const points = stock.line.map(([x, y]) => [x, y - LINE_TOP] as const)
  const d = points.map(([x, y], i) => `${i === 0 ? 'M' : 'L'}${x} ${y}`).join('')

  const share = async () => {
    setNote('')
    try {
      if (navigator.share) {
        await navigator.share({ title: `${stock.name} on Prismo`, url: window.location.href })
        setNote('Shared.')
      } else {
        await navigator.clipboard.writeText(window.location.href)
        setNote('Link to this dpage copied.')
      }
    } catch (error: unknown) {
      // Closing the share sheet is not a failure worth reporting.
      if (error instanceof DOMException && error.name === 'AbortError') return
      setNote(`Could not share: ${error instanceof Error ? error.message : 'the browser refused'}.`)
    }
  }

  const fullscreen = async () => {
    try {
      if (document.fullscreenElement) await document.exitFullscreen()
      else await cardRef.current?.requestFullscreen()
    } catch (error: unknown) {
      setNote(`Full screen is not available: ${error instanceof Error ? error.message : 'the browser refused'}.`)
    }
  }

  return (
    <div className="pchart" ref={cardRef}>
      <div className="pchart__top">
        <p className="pchart__symbol">{stock.symbol}</p>
        <button className="pchart__watch" type="button" aria-pressed={watched} onClick={() => setWatched(!watched)}>
          <UiIcon name="plus" size={24} />
          {watched ? 'In watchlist' : 'Add to watchlist'}
        </button>
        <button className="pchart__share" type="button" onClick={share}>
          <UiIcon name="share" />
          Share
        </button>
        <a className="pchart__more" href={href(`/stocks/${stock.slug}/more`)} aria-label={`More about ${stock.name}`}>
          <UiIcon name="dots-vertical" />
        </a>
      </div>
      <div className="pchart__plot" style={NOW_AT}>
        {hasLine ? (
          <svg viewBox={`0 0 ${PLOT_W} ${PLOT_H}`} width={PLOT_W} height={PLOT_H} preserveAspectRatio="none" role="img" aria-label={`${stock.name} over the last 24 hours, now ${stock.price}`}>
            <defs>
              <linearGradient id={fill} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0" stopColor="#a6ef67" stopOpacity="0.32" />
                <stop offset="1" stopColor="#a6ef67" stopOpacity="0" />
              </linearGradient>
            </defs>
            <path d={`${d}V${PLOT_H}H${points[0][0]}Z`} fill={`url(#${fill})`} />
            <path className="pchart__level" d={`M0 ${NOW[1]}H${NOW[0]}`} />
            <path className="pchart__drop" d={`M${NOW[0]} ${NOW[1]}V${PLOT_H}`} />
            <path className="pchart__line" d={`${d}L${NOW[0]} ${NOW[1]}`} />
          </svg>
        ) : (
          <p className="pchart__empty">{stock.line.length === 0 ? `No price chart for ${stock.name} in this demo.` : `No ${range} data in this demo. Pick 24H.`}</p>
        )}
        {hasLine ? (
          <>
            <span className="pchart__dot" aria-hidden="true" />
            <span className="pchart__label" aria-hidden="true">
              {stock.price}
            </span>
          </>
        ) : null}
      </div>
      <div className="pchart__bottom">
        <div className="pchart__ranges" role="group" aria-label="Range">
          {RANGES.map((r) => (
            <button key={r} className="pchart__range" type="button" aria-pressed={r === range} onClick={() => setRange(r)}>
              {r}
            </button>
          ))}
        </div>
        <a className="pchart__tool" href={href('/tools/charts')} aria-label="Candle chart">
          <UiIcon name="candles" />
        </a>
        <button className="pchart__tool" type="button" aria-label="Full screen" onClick={fullscreen}>
          <UiIcon name="expand" />
        </button>
      </div>
      <p className="sr-only" role="status">
        {note}
      </p>
    </div>
  )
}

/** A stock's page: the header and key figures, a delayed-price note and its price chart; an order panel beside. */
export function StockPage({ slug }: { slug: string }) {
  const stock = detailFor(slug)
  const titleId = useId()
  if (!stock) return null
  const order: OrderStock = { ticker: stock.slug.toUpperCase(), name: stock.name, brand: null, nse: stock.price, change: stock.change }
  return (
    <div className="dpage dpage--stock">
      <div className="dpage__main">
        <nav className="crumbs" aria-label="Breadcrumb">
          <ol>
            <li>
              <a href={href(HOME)} aria-label="Home">
                <UiIcon name="home" />
              </a>
            </li>
            <li>
              <UiIcon name="chevron-right" />
              <a href={href('/markets')}>Stocks</a>
            </li>
            <li>
              <UiIcon name="chevron-right" />
              <a href={href(`/stocks/${stock.slug}`)} aria-current="page">
                {stock.name}
              </a>
            </li>
          </ol>
        </nav>
        <section className="shead" aria-labelledby={titleId}>
          <span className="shead__logo" aria-hidden="true">
            {stock.slug === HDFC_BANK.slug ? <img src={hdfcLogo} alt="" width={32} height={32} /> : stock.name.slice(0, 2)}
          </span>
          <h2 className="shead__name" id={titleId}>
            {stock.name}
          </h2>
          <span className="shead__tag">{stock.sector}</span>
          <p className="shead__price">{stock.price}</p>
          <p className={`shead__change imove--${stock.trend}`}>
            {stock.change}
            <svg width="12" height="10" viewBox="0 0 12 10" aria-hidden="true" focusable="false">
              <path d={stock.trend === 'up' ? 'M6 0L12 10H0Z' : 'M6 10L0 0H12Z'} fill="currentColor" />
            </svg>
          </p>
          <dl className="shead__stats">
            {(stock.stats.length > 0 ? stock.stats : ['Market Cap', 'EPS', 'High', 'Stock P/E', 'Prev Close', 'Low'].map((label) => ({ label, value: '—' }))).map(
              (stat) => (
                <div key={stat.label} className="shead__stat">
                  <dt>{stat.label}</dt>
                  <dd>{stat.value}</dd>
                </div>
              ),
            )}
          </dl>
        </section>
        <p className="delayed">
          <img src={flashBadge} alt="" width={40} height={40} />
          <span className="delayed__text">The current prices are delayed, login to your account to see live prices.</span>
          <a className="delayed__login" href={href('/')}>
            LOGIN
          </a>
        </p>
        <h3 className="pchart-title">
          <UiIcon name="line-chart" />
          {stock.name} Price chart
          <UiIcon name="help" />
        </h3>
        <PriceChart stock={stock} />
      </div>
      <div className="dpage__side">
        <OrderPanel stock={order} className="order--stock" />
      </div>
    </div>
  )
}
