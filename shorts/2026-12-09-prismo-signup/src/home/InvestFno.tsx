import { useEffect, useId, useRef, useState } from 'react'
import { href } from '../router'
import type { Watchlist } from './data'
import { Section } from './Explore'
import { Plus } from './figmaIcons'
import settings02 from './fno/settings-02-16.svg'
import { FNO_SUMMARY, POSITION_GROUPS, type FnoPosition, type PositionGroup } from './investData'
import { HoldingsHead } from './InvestStocks'
import { PositionTools } from './PositionTools'
import { Select, type SelectOption } from './Select'
import { UiIcon } from './UiIcon'
import { Watchlists } from './Watchlists'
import './page.css'
import './invest.css'
import './ifno.css'

/** The F&O watchlists beside the positions, from the design; lists it never opens show only their link. */
export const FNO_WATCHLISTS: readonly Watchlist[] = [
  { id: 'top-10-hot', name: 'Top 10 hot', count: 10, preview: ['NVDA', 'TSLA', 'META'] },
  { id: 'tech-giants', name: 'Tech Giants', count: 3, preview: ['AAPL', 'NVDA', 'META'] },
  { id: 'renewable-energy', name: 'Renewable Energy', count: 7, preview: ['NEE', 'ENPH', 'TSLA'] },
  { id: 'biotech-pharma', name: 'Biotech & Pharma', count: 5, preview: ['LLY', 'UNH', 'PFE'] },
  { id: 'high-volatility', name: 'High Volatility Picks', count: 14, preview: ['PLTR', 'COIN', 'RIVN'] },
  { id: 'ev-auto', name: 'EV & Auto Stocks', count: 8, preview: ['TSLA', 'BMWC', 'TM'] },
  { id: 'defense-aerospace', name: 'Defense & Aerospace', count: 8, preview: [] },
]

type Underlying = PositionGroup['underlying']
type Filter = 'all' | Underlying

/** The chips as drawn, with their widths (Figma rounds each label up to whole pixels). */
const FILTERS: readonly { id: Filter; label: string; width: number }[] = [
  { id: 'all', label: 'All', width: 39 },
  { id: 'SPX', label: 'SPX', width: 46 },
  { id: 'AAPL', label: 'AAPL', width: 54 },
  { id: 'TSLA', label: 'TSLA', width: 53 },
]

type Strategy = 'none' | 'covered-call' | 'iron-condor' | 'straddle'

const STRATEGIES: readonly SelectOption<Strategy>[] = [
  { value: 'none', label: 'Select a strategy' },
  { value: 'covered-call', label: 'Covered call' },
  { value: 'iron-condor', label: 'Iron condor' },
  { value: 'straddle', label: 'Straddle' },
]

const money = (value: number) => `$${Math.abs(value).toFixed(2)}`
const plain = (value: number) => value.toFixed(2)

function Summary() {
  return (
    <div className="ifs">
      <dl className="ifs__figures">
        <div className="ifs__current">
          <dt className="ifs__chip">
            <UiIcon name="wallet" />
            Current
          </dt>
          <dd className="ifs__total">{FNO_SUMMARY.current}</dd>
        </div>
        {FNO_SUMMARY.figures.map((figure, i) => (
          <div key={i} className="ifs__figure">
            <dt className="ifs__label">{figure.label}</dt>
            <dd className="ifs__value">{figure.value}</dd>
          </div>
        ))}
      </dl>
      <div className="ifs__actions">
        <a className="ifs__ddpi" href={href('/investments/ddpi')}>
          Activate DDPI
          <UiIcon name="flash-20" />
        </a>
        <a className="ifs__verify" href={href('/investments/verify-holdings')}>
          Verify Holdings
          <UiIcon name="lock" size={24} />
        </a>
      </div>
    </div>
  )
}

function SelectAll({ group, selected, onChange }: { group: PositionGroup; selected: ReadonlySet<string>; onChange: (all: boolean) => void }) {
  const ref = useRef<HTMLInputElement>(null)
  const count = group.positions.filter((p) => selected.has(p.id)).length
  const all = count === group.positions.length
  // A partial selection is neither checked nor unchecked; only script can say so.
  useEffect(() => {
    if (ref.current) ref.current.indeterminate = count > 0 && !all
  }, [count, all])
  return (
    <input ref={ref} className="ipos__check" type="checkbox" checked={all} aria-label={`Select every ${group.underlying} position`} onChange={() => onChange(!all)} />
  )
}

function Group({ group, strategy }: { group: PositionGroup; strategy: Strategy }) {
  const [selected, setSelected] = useState<ReadonlySet<string>>(() => new Set(group.positions.map((p) => p.id)))
  const [note, setNote] = useState('')
  const total = group.positions.reduce((sum, p) => sum + p.pnl, 0)
  const chosen = group.positions.filter((p) => selected.has(p.id))

  const toggle = (position: FnoPosition) => {
    setSelected((current) => {
      const next = new Set(current)
      if (next.has(position.id)) next.delete(position.id)
      else next.add(position.id)
      return next
    })
  }

  const act = (verb: string) => {
    if (chosen.length === 0) {
      setNote('Select a position first.')
      return
    }
    const what = chosen.length === 1 ? chosen[0].name : `${chosen.length} positions`
    setNote(`Demo only, nothing was sent: ${verb} ${what}.`)
  }

  return (
    <section className="ipos__group" aria-label={`${group.label} positions`}>
      <table className="ipos__table">
        <caption className="sr-only">{group.label} positions</caption>
        <colgroup>
          <col className="ipos__col-name" />
          <col className="ipos__col-menu" />
          <col className="ipos__col-qty" />
          <col className="ipos__col-avg" />
          <col className="ipos__col-ltp" />
          <col className="ipos__col-pnl" />
        </colgroup>
        <thead>
          <tr>
            <th scope="col">
              <span className="ipos__name">
                <SelectAll group={group} selected={selected} onChange={(all) => setSelected(all ? new Set(group.positions.map((p) => p.id)) : new Set())} />
                <a className="ipos__underlying" href={href(`/stocks/${group.underlying.toLowerCase()}`)}>
                  {group.label}
                  <UiIcon name="arrow-up-right" />
                </a>
              </span>
            </th>
            <th scope="col">
              <span className="sr-only">More</span>
            </th>
            <th scope="col" className="ipos__num">
              Qty.
            </th>
            <th scope="col" className="ipos__num">
              Avg. Price
            </th>
            <th scope="col" className="ipos__num">
              LTP
            </th>
            <th scope="col" className="ipos__num">
              Total P&amp;L
            </th>
          </tr>
        </thead>
        <tbody>
          {group.positions.map((p) => {
            const trend = p.pnl < 0 ? 'down' : 'up'
            return (
              <tr key={p.id}>
                <th scope="row">
                  <label className="ipos__name">
                    <input className="ipos__check" type="checkbox" checked={selected.has(p.id)} onChange={() => toggle(p)} />
                    {p.name}
                  </label>
                </th>
                <td>
                  <a className="ipos__more" href={href(`/investments/fno/${p.id}`)} aria-label={`More about ${p.name}`}>
                    <UiIcon name="dots" />
                  </a>
                </td>
                <td className="ipos__num">+{p.qty}</td>
                <td className="ipos__num">{plain(p.avg)}</td>
                <td className="ipos__num">{plain(p.ltp)}</td>
                <td className={`ipos__num imove--${trend}`}>
                  <span className="sr-only">{trend === 'up' ? 'Profit ' : 'Loss '}</span>
                  {money(p.pnl)}
                  <span className="ipos__pct">
                    <svg className="ipos__tri" width="8" height="7" viewBox="0 0 8 7" aria-hidden="true" focusable="false">
                      <path d={trend === 'up' ? 'M4 0L8 7H0Z' : 'M4 7L0 0H8Z'} fill="currentColor" />
                    </svg>
                    {p.pct}%
                  </span>
                </td>
              </tr>
            )
          })}
        </tbody>
      </table>
      <div className="ipos__bar">
        <div className="ipos__actions">
          <button className="ipos__action ipos__action--basket" type="button" onClick={() => act('add to the basket')}>
            <UiIcon name="plus-square" />
            Add to Basket
          </button>
          <button
            className="ipos__action ipos__action--group"
            type="button"
            onClick={() => act(strategy === 'none' ? 'group as a strategy' : `group as ${STRATEGIES.find((s) => s.value === strategy)?.label.toLowerCase()}`)}
          >
            <UiIcon name="group" />
            Group as Strategy
          </button>
          <button className="ipos__action ipos__action--exit" type="button" onClick={() => act('exit')}>
            <UiIcon name="log-out" />
            Exit Position
          </button>
        </div>
        <p className="ipos__total">
          Total P&amp;L: <span className={`imove--${total < 0 ? 'down' : 'up'}`}>{(total < 0 ? '-' : '') + Math.abs(total).toFixed(2)}</span>
        </p>
        <p className="ipos__note" role="status">
          {note}
        </p>
      </div>
    </section>
  )
}

function Positions() {
  const [filter, setFilter] = useState<Filter>('all')
  const [strategy, setStrategy] = useState<Strategy>('none')
  const titleId = useId()
  const groups = POSITION_GROUPS.filter((g) => filter === 'all' || g.underlying === filter)
  return (
    <section className="pos ipos" aria-labelledby={titleId}>
      <div className="pos__head">
        <div className="pos__title-row">
          <h2 className="sec__title" id={titleId}>
            My Positions
          </h2>
          <a className="pos__icon pos__add" href={href('/explore/fno/new')} aria-label="Add a position">
            <Plus />
          </a>
        </div>
        <PositionTools ordersPath="/investments/fno/orders" />
      </div>
      <div className="pos__filters">
        <div className="pos__chips" role="group" aria-label="Show positions on">
          {FILTERS.map((f) => (
            <button key={f.id} className="chip" type="button" style={{ minWidth: f.width }} aria-pressed={filter === f.id} onClick={() => setFilter(f.id)}>
              {f.label}
            </button>
          ))}
          <a className="chip chip--icon" href={href('/settings')} aria-label="Filter settings">
            <img src={settings02} alt="" width={16} height={16} />
          </a>
        </div>
        <Select className="ipos__strategy" label="Strategy" value={strategy} options={STRATEGIES} onChange={setStrategy} />
      </div>
      {groups.length === 0 ? (
        <p className="ipos__empty">No {filter} positions.</p>
      ) : (
        groups.map((group) => <Group key={group.id} group={group} strategy={strategy} />)
      )}
    </section>
  )
}

/** Investments, F&O: the holdings summary across the page, positions by underlying, and F&O watchlists. */
export function InvestFno() {
  return (
    <div className="dpage dpage--ifno">
      <div className="dpage__top">
        <HoldingsHead count={FNO_SUMMARY.count} />
        <Summary />
      </div>
      <div className="dpage__main">
        <Positions />
      </div>
      <div className="dpage__side">
        <Section className="sec--fwl" title="F&O Watchlists" more={{ label: 'View all', path: '/watchlist' }}>
          <Watchlists initial={FNO_WATCHLISTS} initialOpen="tech-giants" className="wl--rainbow" />
        </Section>
      </div>
    </div>
  )
}
