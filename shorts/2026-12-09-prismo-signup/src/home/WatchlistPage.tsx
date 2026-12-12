import { useId, useRef, useState, type KeyboardEvent } from 'react'
import { href } from '../router'
import { BrandMark } from './BrandMark'
import { COMPANIES, formatChange, formatPrice, type Ticker } from './data'
import { Section } from './Explore'
import { HoldingsTable, type Sort } from './InvestStocks'
import { ORDER_STOCK, WATCHLIST_ROWS } from './investData'
import { NewListDialog, type NewListDialogHandle } from './NewListDialog'
import { OrderPanel } from './OrderPanel'
import { Sparkline } from './Sparkline'
import { UiIcon } from './UiIcon'
import './page.css'
import './invest.css'
import './watchlist.css'

/** Stocks like the one in the order panel, as the design lists them. */
const SIMILAR: readonly Ticker[] = ['NVDA', 'META']

function SimilarCard({ ticker }: { ticker: Ticker }) {
  const company = COMPANIES[ticker]
  const [added, setAdded] = useState(false)
  const trend = company.change < 0 ? 'down' : 'up'
  return (
    <li className="similar">
      <a className="similar__link" href={href(`/stocks/${company.symbol.toLowerCase()}`)}>
        <span className="similar__head">
          <BrandMark brand={company.brand} symbol={company.symbol} size={32} />
          <span className="similar__name">{company.name}</span>
        </span>
        <span className="similar__label">Current Value</span>
        <span className="similar__value">
          {formatPrice(company.price)}
          <span className={`similar__change imove--${trend}`}>{formatChange(company.change)}</span>
        </span>
        <Sparkline trend={trend} className="similar__spark" />
      </a>
      <button
        className="similar__add"
        type="button"
        aria-pressed={added}
        aria-label={added ? `Remove ${company.name} from Watchlist 1` : `Add ${company.name} to Watchlist 1`}
        onClick={() => setAdded(!added)}
      >
        <UiIcon name="plus-circle" />
      </button>
    </li>
  )
}

/** Watchlist: the lists as tabs, the open list's table, an order panel and similar stocks. */
export function WatchlistPage() {
  const [tabs, setTabs] = useState<readonly string[]>(['Watchlist 1', 'Watchlist 2', 'Watchlist 3', 'Watchlist 4'])
  const [active, setActive] = useState(0)
  const [sort, setSort] = useState<Sort>('none')
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([])
  const dialogRef = useRef<NewListDialogHandle>(null)
  const id = useId()

  const onTabKey = (event: KeyboardEvent<HTMLButtonElement>, index: number) => {
    const delta = event.key === 'ArrowRight' ? 1 : event.key === 'ArrowLeft' ? -1 : 0
    if (delta === 0) return
    event.preventDefault()
    const next = (index + delta + tabs.length) % tabs.length
    setActive(next)
    tabRefs.current[next]?.focus()
  }

  return (
    <div className="dpage dpage--wl">
      <div className="dpage__top wlp">
        <h2 className="wlp__title">All Watchlists</h2>
        <div className="wlp__bar">
          <div className="wlp__tabs">
            <div role="tablist" aria-label="Watchlists" className="wlp__tablist">
              {tabs.map((tab, index) => (
                <button
                  key={`${tab}-${index}`}
                  ref={(node) => {
                    tabRefs.current[index] = node
                  }}
                  id={`${id}-tab-${index}`}
                  className="chip wlp__tab"
                  type="button"
                  role="tab"
                  aria-selected={index === active}
                  aria-controls={`${id}-panel`}
                  tabIndex={index === active ? 0 : -1}
                  onClick={() => setActive(index)}
                  onKeyDown={(event) => onTabKey(event, index)}
                >
                  {tab}
                </button>
              ))}
            </div>
            <button className="chip chip--icon" type="button" aria-label="New watchlist" onClick={() => dialogRef.current?.open()}>
              <UiIcon name="plus" />
            </button>
          </div>
          <div className="wlp__tools">
            <a className="wlp__add" href={href('/search')}>
              <UiIcon name="plus" />
              Add new
            </a>
            <button
              className="wlp__tool"
              type="button"
              aria-label={sort === 'asc' ? 'Sort Z to A' : 'Sort A to Z'}
              onClick={() => setSort(sort === 'asc' ? 'desc' : 'asc')}
            >
              <UiIcon name="sort" />
            </button>
            <a className="wlp__tool" href={href('/watchlist/filter')} aria-label="Filter">
              <UiIcon name="filter" />
            </a>
          </div>
        </div>
      </div>
      <div className="dpage__main" role="tabpanel" id={`${id}-panel`} aria-labelledby={`${id}-tab-${active}`}>
        {active === 0 ? (
          <HoldingsTable rows={WATCHLIST_ROWS} pages={10} caption={tabs[0]} nextPath="/watchlist/page-2" variant="watchlist" sort={sort} onSort={setSort} />
        ) : (
          <p className="wlp__empty">No stocks in {tabs[active]} yet. Add one with Add new.</p>
        )}
      </div>
      <div className="dpage__side">
        <OrderPanel stock={ORDER_STOCK} compact />
        <Section className="sec--similar" title="Similar stocks" more={{ label: 'See more', path: '/markets' }}>
          <ul className="similars">
            {SIMILAR.map((ticker) => (
              <SimilarCard key={ticker} ticker={ticker} />
            ))}
          </ul>
        </Section>
      </div>
      <NewListDialog
        ref={dialogRef}
        onCreate={(name) => {
          setTabs([...tabs, name])
          setActive(tabs.length)
        }}
      />
    </div>
  )
}
