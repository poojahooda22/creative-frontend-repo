import { useId, useState } from 'react'
import { LogoMark } from '../brand/Logo'
import { href } from '../router'
import { BrandMark } from './BrandMark'
import { Section } from './Explore'
import { HOLDING_PAGES, HOLDINGS, ORDER_STOCK, STOCK_SUMMARY, type Holding } from './investData'
import { OrderPanel } from './OrderPanel'
import { PerformanceChart } from './PerformanceChart'
import { Sparkline } from './Sparkline'
import { UiIcon } from './UiIcon'
import './page.css'
import './invest.css'

/** The Investments pages' head: the holdings count and the DDPI and verification links. */
export function HoldingsHead({ count }: { count: number }) {
  return (
    <div className="ihead">
      <h2 className="ihead__title">
        Holdings
        <span className="ihead__count">
          <span className="sr-only">: </span>
          {count}
        </span>
      </h2>
      <div className="ihead__links">
        <a className="ihead__link" href={href('/investments/ddpi')}>
          <UiIcon name="flash" />
          Activate DDPI
        </a>
        <a className="ihead__link" href={href('/investments/verify-holdings')}>
          <UiIcon name="lock" />
          Verify Holdings
        </a>
      </div>
    </div>
  )
}

function Summary() {
  return (
    <dl className="isum">
      <div className="isum__current">
        <dt className="isum__label">
          <UiIcon name="wallet" className="isum__wallet" />
          Current
        </dt>
        <dd className="isum__total">{STOCK_SUMMARY.current}</dd>
      </div>
      {STOCK_SUMMARY.figures.map((figure, i) => (
        <div key={i} className="isum__figure">
          <dt className="isum__label">{figure.label}</dt>
          <dd className="isum__value">{figure.value}</dd>
        </div>
      ))}
    </dl>
  )
}

export type Sort = 'none' | 'asc' | 'desc'

interface HoldingsTableProps {
  rows: readonly Holding[]
  pages: number
  caption: string
  /** Where the footer's Next goes. */
  nextPath: string
  /** holdings: Investments > Stocks (53 px rows with gaps); watchlist: 61 px rows with rules between. */
  variant?: 'holdings' | 'watchlist'
  /** Pass both to sort from outside the table too (the watchlist's toolbar has a sort button). */
  sort?: Sort
  onSort?: (sort: Sort) => void
}

/** A table of stocks with their trend, quantity and money columns, sortable by company, with a dpage footer. */
export function HoldingsTable({ rows: source, pages, caption, nextPath, variant = 'holdings', sort: outerSort, onSort }: HoldingsTableProps) {
  const [ownSort, setOwnSort] = useState<Sort>('none')
  const sort = outerSort ?? ownSort
  const setSort = onSort ?? setOwnSort
  const captionId = useId()
  // The design's lists can name a stock twice, so each row keeps its place in the list as its key.
  const indexed = source.map((row, index) => ({ row, key: `${row.ticker}-${index}` }))
  const rows = sort === 'none' ? indexed : [...indexed].sort((a, b) => (sort === 'asc' ? 1 : -1) * a.row.ticker.localeCompare(b.row.ticker))
  const nextSort: Sort = sort === 'asc' ? 'desc' : 'asc'
  return (
    <div className={`itable itable--${variant}`}>
      <table className="itable__table" aria-labelledby={captionId}>
        <caption className="sr-only" id={captionId}>
          {caption}, dpage 1 of {pages}
        </caption>
        <colgroup>
          <col className="itable__col-name" />
          <col className="itable__col-chart" />
          <col className="itable__col-qty" />
          <col className="itable__col-price" />
          <col className="itable__col-money" />
          <col className="itable__col-money" />
          <col className="itable__col-returns" />
        </colgroup>
        <thead>
          <tr>
            <th scope="col" aria-sort={sort === 'none' ? undefined : sort === 'asc' ? 'ascending' : 'descending'}>
              <button className="itable__sort" type="button" onClick={() => setSort(nextSort)}>
                Company
                <UiIcon name="chevron-selector" />
                <span className="sr-only">, sort {nextSort === 'asc' ? 'A to Z' : 'Z to A'}</span>
              </button>
            </th>
            <th scope="col">
              <span className="sr-only">Trend</span>
            </th>
            <th scope="col" className="itable__num">
              Qty.
            </th>
            <th scope="col" className="itable__num">
              Mkt. Price
            </th>
            <th scope="col" className="itable__num">
              Invested
            </th>
            <th scope="col" className="itable__num">
              Current
            </th>
            <th scope="col" className="itable__num">
              Returns
            </th>
          </tr>
        </thead>
        <tbody>
          {rows.map(({ row, key }) => (
            <tr key={key}>
              <th scope="row">
                <a className="itable__name" href={href(`/stocks/${row.ticker.toLowerCase()}`)}>
                  <BrandMark brand={row.brand} symbol={row.ticker} size={28} />
                  {row.ticker}
                </a>
              </th>
              <td className="itable__chart">
                <Sparkline trend={row.trend} />
              </td>
              <td className="itable__num">{row.qty}</td>
              <td className="itable__num">{row.price}</td>
              <td className="itable__num">{row.invested}</td>
              <td className={`itable__num imove--${row.trend}`}>{row.current}</td>
              <td className={`itable__num imove--${row.trend}`}>
                <span className="itable__returns">
                  <UiIcon name={row.trend === 'up' ? 'arrow-up' : 'arrow-down'} />
                  <span className="sr-only">{row.trend === 'up' ? 'Up ' : 'Down '}</span>
                  {row.returns}
                </span>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      <nav className="ipager" aria-label={`${caption} pages`}>
        <p className="ipager__where">
          Page 1 of {pages}
        </p>
        <div className="ipager__buttons">
          <button className="ipager__button" type="button" disabled>
            <UiIcon name="arrow-left" />
            Previous
          </button>
          <a className="ipager__button" href={href(nextPath)}>
            Next
            <UiIcon name="arrow-right" />
          </a>
        </div>
      </nav>
    </div>
  )
}

/** The wallet card: the investments card's surface, with circles that grow from one point on the left. */
function WalletCard() {
  return (
    <div className="icard wallet">
      <span className="wallet__pill">
        <LogoMark className="wallet__mark" />
        Wallet
        {/* The design draws a menu chevron but no wallet list to switch to, so this is a label for now. */}
        <UiIcon name="chevron-down" className="wallet__caret" />
      </span>
      <svg className="wallet__art" width="340" height="200" viewBox="0 0 340 200" aria-hidden="true" focusable="false">
        <circle cx="332" cy="100" r="100" fill="#4a5dc8" />
        <circle cx="303" cy="100" r="71" fill="#22c2e0" />
        <circle cx="331.3" cy="100" r="59" fill="#1db4b7" />
        <circle cx="282" cy="100" r="50" fill="#c8bd42" />
        <circle cx="253.5" cy="100" r="21.5" fill="#e96139" />
      </svg>
      <p className="icard__copy wallet__copy">
        <span className="icard__lede">Since yesterday your assets are grown by</span>
        <span className="icard__value">$ 5,837.45</span>
      </p>
    </div>
  )
}

/** Investments, Stocks: holdings, their performance and the table; the wallet and an order panel beside. */
export function InvestStocks() {
  const orderTitle = useId()
  return (
    <div className="dpage dpage--invest">
      <div className="dpage__main">
        <section className="ihold" aria-label="Holdings">
          <HoldingsHead count={STOCK_SUMMARY.count} />
          <Summary />
        </section>
        <PerformanceChart />
        <HoldingsTable rows={HOLDINGS} pages={HOLDING_PAGES} caption="Stock holdings" nextPath="/investments/stocks/page-2" />
      </div>
      <div className="dpage__side">
        <Section className="sec--wallet" title="Prismo Wallet" more={{ label: 'Add Funds', path: '/deposit', icon: 'plus' }}>
          <WalletCard />
        </Section>
        <section className="sec sec--order" aria-labelledby={orderTitle}>
          <div className="sec__head">
            <h2 className="sec__title" id={orderTitle}>
              Buy/Sell Stock
            </h2>
          </div>
          <OrderPanel stock={ORDER_STOCK} />
        </section>
      </div>
    </div>
  )
}
