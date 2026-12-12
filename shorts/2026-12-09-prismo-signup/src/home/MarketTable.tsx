import { useState } from 'react'
import { CheckCircle, PlusCircle } from '@phosphor-icons/react'
import { BrandMark } from './BrandMark'
import { COMPANIES, formatChange, formatPrice, formatRatio, MARKET_CAP, type Ticker } from './data'
import { Sparkline } from './Sparkline'

/** Top by Market Cap: a real table, with a watch toggle on each row. */
export function MarketTable() {
  const [watched, setWatched] = useState<ReadonlySet<Ticker>>(() => new Set(MARKET_CAP.filter((row) => row.watched).map((row) => row.symbol)))

  const toggle = (ticker: Ticker) => {
    setWatched((current) => {
      const next = new Set(current)
      if (next.has(ticker)) next.delete(ticker)
      else next.add(ticker)
      return next
    })
  }

  return (
    <div className="mtable">
      <table className="mtable__table">
        <caption className="sr-only">Top companies by market capitalisation</caption>
        <colgroup>
          <col className="mtable__col-company" />
          <col className="mtable__col-trend" />
          <col className="mtable__col-pb" />
          <col className="mtable__col-roe" />
          <col className="mtable__col-price" />
          <col className="mtable__col-watch" />
        </colgroup>
        <thead>
          <tr>
            <th scope="col">Company</th>
            <th scope="col">
              <span className="sr-only">Trend</span>
            </th>
            <th scope="col" className="num">
              <abbr title="Price to book">P/B</abbr>
            </th>
            <th scope="col" className="num">
              <abbr title="Return on equity">ROE</abbr>
            </th>
            <th scope="col" className="num">
              Market price
            </th>
            <th scope="col" className="num">
              Watchlist
            </th>
          </tr>
        </thead>
        <tbody>
          {MARKET_CAP.map((row) => {
            const company = COMPANIES[row.symbol]
            const trend = company.change < 0 ? 'down' : 'up'
            const on = watched.has(row.symbol)
            return (
              <tr key={row.symbol}>
                <th scope="row">
                  <span className="mtable__company">
                    <BrandMark brand={company.brand} symbol={company.symbol} size={28} />
                    <span className="mtable__names">
                      <span className="mtable__name">{company.name}</span>
                      <span className="mtable__symbol">{company.symbol}</span>
                    </span>
                  </span>
                </th>
                <td className="mtable__trend">
                  <Sparkline trend={trend} />
                </td>
                <td className="num">{formatRatio(row.priceToBook)}</td>
                <td className="num">{formatRatio(row.returnOnEquity)}</td>
                <td className="num">
                  <span className="mtable__price">{formatPrice(company.price)}</span>
                  <span className={`mtable__change move--${trend}`}>{formatChange(company.change)}</span>
                </td>
                <td className="num">
                  <button
                    className="watch"
                    type="button"
                    aria-pressed={on}
                    aria-label={`Watch ${company.name}`}
                    onClick={() => toggle(row.symbol)}
                  >
                    {on ? <CheckCircle size={22} weight="fill" aria-hidden="true" /> : <PlusCircle size={22} aria-hidden="true" />}
                  </button>
                </td>
              </tr>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}
