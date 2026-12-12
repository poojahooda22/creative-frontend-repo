import { useId, useRef, useState, type CSSProperties, type PointerEvent } from 'react'
import { href } from '../router'
import { BrandMark } from './BrandMark'
import { Section } from './Explore'
import { CheckCircle, ChevronDown, ChevronUp, DotsHorizontal, Plus, PlusCircle, Trash01 } from './figmaIcons'
import {
  ALL_CHIP_WIDTH,
  CONTRACT_LISTS,
  FNO_TOOLS,
  formatMove,
  INDEX_CARDS,
  INDEX_FILTERS,
  OPEN_CONTRACT_LIST,
  POSITIONS,
  type Contract,
  type ContractList,
  type IndexFilter,
  type Position,
} from './fnoData'
import candlesAmazon from './fno/candles-amazon.svg'
import candlesApple from './fno/candles-apple.svg'
import candlesMeta from './fno/candles-meta.svg'
import cardMark from './fno/card-mark.svg'
import expandIcon from './fno/expand.svg'
import cardArcs from './fno/icard-arcs.svg'
import settings02 from './fno/settings-02-16.svg'
import sparkUp from './fno/spark-up.svg'
import backtesting from './fno/tool-backtesting.svg'
import easiestTrades from './fno/tool-easiest-trades.svg'
import learning from './fno/tool-learning.svg'
import quantBased from './fno/tool-quant-based.svg'
import simulator from './fno/tool-simulator.svg'
import strategies from './fno/tool-strategies.svg'
import { NewListDialog, type NewListDialogHandle } from './NewListDialog'
import { PositionTools } from './PositionTools'
import { Select, type SelectOption } from './Select'
import './fno.css'

// ---------------------------------------------------------------- products and tools

/**
 * Each tile's illustration, exported from the design and placed where the design draws it: top edge
 * and size in px, and its centre's offset from the tile's centre (the tiles are 118.3 px wide there).
 */
const TOOL_ART: Record<string, { src: string; top: number; width: number; height: number; dx: number; labelTop?: number }> = {
  'easiest-trades': { src: easiestTrades, top: 25.61, width: 63.67, height: 48.77, dx: 0 },
  'quant-based': { src: quantBased, top: 15.5, width: 69, height: 69, dx: -0.5 },
  learning: { src: learning, top: 24.37, width: 68.33, height: 51.26, dx: -0.5 },
  simulator: { src: simulator, top: 20.53, width: 72.2, height: 61.41, dx: 1.23 },
  strategies: { src: strategies, top: 24.54, width: 51, height: 50.91, dx: -0.5 },
  // The design sets this one label 1.75 px lower than the others.
  backtesting: { src: backtesting, top: 20, width: 64.33, height: 53.23, dx: -0.5, labelTop: 88.75 },
}

function ToolTiles() {
  return (
    <ul className="tools">
      {FNO_TOOLS.map((tool) => {
        const art = TOOL_ART[tool.slug]
        const style = {
          '--art-top': `${art.top}px`,
          '--art-w': `${art.width}px`,
          '--art-h': `${art.height}px`,
          '--art-dx': `${art.dx}px`,
          '--label-top': `${art.labelTop ?? 87}px`,
        } as CSSProperties
        return (
          <li key={tool.slug}>
            <a className="tool tool--placed" href={href(`/tools/${tool.slug}`)} style={style}>
              <img className="tool__art" src={art.src} alt="" width={art.width} height={art.height} decoding="async" draggable={false} />
              <span className="tool__label">{tool.label}</span>
            </a>
          </li>
        )
      })}
    </ul>
  )
}

// ---------------------------------------------------------------- indices

const CANDLES: Record<string, string> = { apple: candlesApple, meta: candlesMeta, amazon: candlesAmazon }

function IndexCards() {
  return (
    <ul className="idx">
      {INDEX_CARDS.map((card) => {
        const trend = card.change < 0 ? 'down' : 'up'
        return (
          <li key={card.slug} className="idx__card">
            <h3 className="idx__name">{card.name}</h3>
            <a className="idx__expand" href={href(`/markets/indices/${card.slug}`)} aria-label={`Open the ${card.name} chart`}>
              <img src={expandIcon} alt="" width={16} height={16} />
            </a>
            {/* Decorative: the price and the day's move are printed below it. */}
            <img className="idx__chart" src={CANDLES[card.slug]} alt="" width={220.667} height={105} decoding="async" draggable={false} />
            <p className="idx__price">${card.price.toFixed(2)}</p>
            <p className={`idx__move fmove--${trend}`}>{formatMove(card.change, card.percent)}</p>
          </li>
        )
      })}
    </ul>
  )
}

// ---------------------------------------------------------------- positions

type Filter = 'all' | IndexFilter

const FILTER_OPTIONS: readonly SelectOption<Filter>[] = [
  { value: 'all', label: 'All Indices' },
  ...INDEX_FILTERS.map((f) => ({ value: f.id, label: f.label })),
]

function matches(position: Position, filter: Filter): boolean {
  if (filter === 'all') return true
  return position.kind === 'future' && position.index === filter
}

function Quote({ price, change }: { price: string; change: string }) {
  return (
    <>
      <span className="pos__quote">{price}</span>
      <span className="pos__quote-move fmove--up">{change}</span>
    </>
  )
}

function Positions() {
  const [filter, setFilter] = useState<Filter>('all')
  const [watched, setWatched] = useState<ReadonlySet<string>>(() => new Set(POSITIONS.filter((row) => row.watched).map((row) => row.id)))
  const titleId = useId()
  const rows = POSITIONS.filter((row) => matches(row, filter))

  const toggle = (id: string) => {
    setWatched((current) => {
      const next = new Set(current)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }

  return (
    <section className="sec pos" aria-labelledby={titleId}>
      <div className="pos__head">
        <div className="pos__title-row">
          <h2 className="sec__title" id={titleId}>
            My F&amp;O Positions
          </h2>
          <a className="pos__icon pos__add" href={href('/explore/fno/new')} aria-label="Add a position">
            <Plus />
          </a>
        </div>
        <PositionTools ordersPath="/investments/fno" />
      </div>
      <div className="pos__filters">
        <div className="pos__chips" role="group" aria-label="Show positions on">
          <button className="chip" type="button" style={{ minWidth: ALL_CHIP_WIDTH }} aria-pressed={filter === 'all'} onClick={() => setFilter('all')}>
            All
          </button>
          {INDEX_FILTERS.map((f) =>
            f.chip === null ? null : (
              <button key={f.id} className="chip" type="button" style={{ minWidth: f.chip }} aria-pressed={filter === f.id} onClick={() => setFilter(f.id)}>
                {f.label}
              </button>
            ),
          )}
          <a className="chip chip--icon" href={href('/settings')} aria-label="Filter settings">
            <img src={settings02} alt="" width={16} height={16} />
          </a>
        </div>
        <Select className="chip--select" label="Index" value={filter} options={FILTER_OPTIONS} onChange={setFilter} />
      </div>
      <div className="pos__table-wrap">
        <table className="pos__table">
          <caption className="sr-only">My futures and options positions</caption>
          <colgroup>
            <col className="pos__col-name" />
            <col />
            <col className="pos__col-symbol" />
            <col className="pos__col-fig" />
            <col className="pos__col-fig" />
            <col className="pos__col-watch" />
          </colgroup>
          <thead>
            <tr>
              <th scope="col" className="pos__th-name">
                Company
              </th>
              <th scope="col">
                <span className="sr-only">Trend</span>
              </th>
              <th scope="col" className="num">
                Symbol
              </th>
              <th scope="col" className="num">
                Lot Size
              </th>
              <th scope="col" className="pos__th-gap">
                Market price
              </th>
              <th scope="col" className="pos__th-gap">
                Watchlist
              </th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => {
              const on = watched.has(row.id)
              return (
                <tr key={row.id}>
                  <th scope="row">
                    <span className="pos__name">
                      {row.kind === 'contract' && row.logo ? <BrandMark brand="cocacola" symbol="KO" size={28} /> : null}
                      {row.name}
                    </span>
                  </th>
                  <td className="pos__trend">
                    <img src={sparkUp} alt="" width={74} height={37} />
                  </td>
                  {row.kind === 'future' ? (
                    <>
                      <td className="num">{row.symbol}</td>
                      <td className="num">{row.lot}</td>
                      <td className="num">{row.price}</td>
                    </>
                  ) : (
                    row.quotes.map((quote, i) => (
                      <td key={i} className="num pos__stack">
                        <Quote {...quote} />
                      </td>
                    ))
                  )}
                  <td className="pos__watch">
                    <button className="watch" type="button" aria-pressed={on} aria-label={`Watch ${row.name}`} onClick={() => toggle(row.id)}>
                      {on ? <CheckCircle /> : <PlusCircle />}
                    </button>
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
    </section>
  )
}

// ---------------------------------------------------------------- your investments

/** The investments card: last week's growth over the design's four overlapping half-discs. */
function InvestCard() {
  return (
    <div className="icard">
      <img className="icard__mark" src={cardMark} alt="" width={33.7} height={27.06} />
      {/* The design draws a menu chevron here but no second view to switch to, so it is a label for now. */}
      <span className="icard__view">
        <span className="icard__view-text">Profit</span>
        {/* The design's 16 px chevron (its chevron-up turned over), 1.4 px stroke. */}
        <svg className="icard__view-caret" width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true" focusable="false">
          <path d="M4 6L8 10L12 6" stroke="#d1d1d6" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </span>
      <img className="icard__arcs" src={cardArcs} alt="" width={164} height={65} />
      <p className="icard__copy">
        <span className="icard__lede">Since last week your assets are grown by</span>
        <span className="icard__value">$ 5,837.45</span>
        <span className="icard__today">+ $563 today</span>
      </p>
    </div>
  )
}

// ---------------------------------------------------------------- watchlists

function ContractRow({ contract, list, onRemove }: { contract: Contract; list: ContractList; onRemove: (contract: Contract) => void }) {
  const [shown, setShown] = useState(false)
  const label = `${contract.name}, ${contract.expiry}`
  // Touch and pen have no hover: a tap on the row shows its actions (taps on the actions pass through).
  // A mouse already has hover, and keyboards reveal them on focus.
  const onRowTap = (event: PointerEvent<HTMLLIElement>) => {
    if (event.pointerType === 'mouse') return
    if (event.target instanceof Element && event.target.closest('a, button')) return
    setShown(!shown)
  }
  return (
    <li className="cl__item" data-actions={shown ? 'true' : undefined} onPointerUp={onRowTap}>
      <DotsHorizontal className="cl__grip" />
      <div className="cl__body">
        <span className="cl__names">
          <span className="cl__name">{contract.name}</span>
          <span className="cl__meta">
            {contract.expiry} • {contract.exchange}
          </span>
        </span>
        <span className="cl__quote">
          <span className="cl__price">{contract.price}</span>
          <span className={`cl__move fmove--${contract.up ? 'up' : 'down'}`}>{contract.change}</span>
        </span>
        <span className="cl__actions">
          <a className="cl__act cl__act--buy" href={href('/explore/fno/order')} aria-label={`Buy ${label}`}>
            B
          </a>
          <a className="cl__act cl__act--sell" href={href('/explore/fno/order')} aria-label={`Sell ${label}`}>
            S
          </a>
          <button className="cl__act cl__act--remove" type="button" aria-label={`Remove ${label} from ${list.name}`} onClick={() => onRemove(contract)}>
            <Trash01 />
          </button>
        </span>
      </div>
    </li>
  )
}

/** All Watchlists: lists of contracts, one open at a time, as in the design, and a button that makes a list. */
function ContractLists() {
  const [lists, setLists] = useState<readonly ContractList[]>(CONTRACT_LISTS)
  const [open, setOpen] = useState<string | null>(OPEN_CONTRACT_LIST)
  const [note, setNote] = useState('')
  const dialogRef = useRef<NewListDialogHandle>(null)
  const toggleRefs = useRef(new Map<string, HTMLButtonElement>())
  const baseId = useId()

  const create = (name: string) => {
    const id = `${baseId}-${lists.length}`
    setLists([...lists, { id, name, count: 0, contracts: [] }])
    setOpen(id)
  }

  const remove = (list: ContractList, contract: Contract) => {
    setLists(lists.map((l) => (l.id === list.id ? { ...l, count: l.count - 1, contracts: l.contracts.filter((c) => c.id !== contract.id) } : l)))
    setNote(`Removed ${contract.name}, ${contract.expiry} from ${list.name}.`)
    // The removed row took focus with it: hand it to the list's own toggle.
    toggleRefs.current.get(list.id)?.focus()
  }

  return (
    <div className="cl">
      <ul className="cl__lists">
        {lists.map((list) => {
          const isOpen = open === list.id
          const panelId = `${baseId}-${list.id}-panel`
          return (
            <li key={list.id} className="cl__list" data-open={isOpen ? 'true' : undefined}>
              <h3 className="cl__heading">
                <button
                  ref={(el) => {
                    if (el) toggleRefs.current.set(list.id, el)
                    else toggleRefs.current.delete(list.id)
                  }}
                  className="cl__toggle"
                  type="button"
                  aria-expanded={isOpen}
                  aria-controls={panelId}
                  onClick={() => setOpen(isOpen ? null : list.id)}
                >
                  <span className="cl__titles">
                    <span className="cl__title">{isOpen ? `${list.name} (${list.count})` : list.name}</span>
                    {isOpen ? null : <span className="cl__count">{list.count === 1 ? '1 item' : `${list.count} items`}</span>}
                  </span>
                  {isOpen ? <ChevronUp className="cl__caret" /> : <ChevronDown className="cl__caret" />}
                </button>
              </h3>
              <div className="cl__panel" id={panelId} hidden={!isOpen}>
                {list.contracts.length > 0 ? (
                  <ul className="cl__items">
                    {list.contracts.map((contract) => (
                      <ContractRow key={contract.id} contract={contract} list={list} onRemove={(c) => remove(list, c)} />
                    ))}
                  </ul>
                ) : list.count > 0 ? (
                  <a className="cl__all" href={href('/watchlist')}>
                    View all {list.count}
                    <span className="sr-only"> in {list.name}</span>
                  </a>
                ) : (
                  <p className="cl__empty">No contracts yet.</p>
                )}
              </div>
            </li>
          )
        })}
      </ul>
      <p className="sr-only" role="status">
        {note}
      </p>
      <button className="cl__create" type="button" onClick={() => dialogRef.current?.open()}>
        <PlusCircle className="cl__create-icon" />
        Create new watchlist
      </button>
      <NewListDialog ref={dialogRef} onCreate={create} />
    </div>
  )
}

// ---------------------------------------------------------------- page

/** Explore, F&O: tools, index cards and the member's positions, with investments and watchlists beside. */
export function Fno() {
  return (
    <div className="fno">
      <div className="fno__main">
        <Section className="sec--ftools" title="Products & Tools" more={{ label: 'See more', path: '/tools' }}>
          <ToolTiles />
        </Section>
        <Section className="sec--findices" title="Indices" more={{ label: 'All Indices', path: '/markets/indices' }}>
          <IndexCards />
        </Section>
        <Positions />
      </div>
      <div className="fno__side">
        <Section className="sec--finvest" title="Your Investments" more={{ label: 'Dashboard', path: '/investments' }}>
          <InvestCard />
        </Section>
        <Section className="sec--flists" title="All Watchlists" more={{ label: 'View all', path: '/watchlist' }}>
          <ContractLists />
        </Section>
      </div>
    </div>
  )
}
