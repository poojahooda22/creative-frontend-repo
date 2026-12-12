import { useState } from 'react'
import { href } from '../router'
import { Select, type SelectOption } from './Select'
import { UiIcon } from './UiIcon'
import './page.css'
import './oc.css'

// The option chain, as the design's "Option chain" frame lists it (its rows are not in strike order;
// the STRIKE header sorts them). One row is drawn mid-hover with its OI ($) under the buy and sell
// buttons, so those two figures are unknown here.

interface Side {
  oiPct: string | null
  oiPctMove: string | null
  oi: string | null
  bid: string
  offer: string
  ltp: string
  ltpMove: string
}

interface ChainRow {
  strike: number
  call: Side
  put: Side
}

const side = (oiPct: string | null, oiPctMove: string | null, oi: string | null, bid: string, offer: string, ltp: string, ltpMove: string): Side => ({
  oiPct,
  oiPctMove,
  oi,
  bid,
  offer,
  ltp,
  ltpMove,
})

const ROWS: readonly ChainRow[] = [
  { strike: 10703, call: side(null, null, null, '1396.99', '1141.89', '1545.29', '-35.1'), put: side(null, null, null, '1046.93', '1300.43', '127.64', '+12.61') },
  { strike: 13868, call: side(null, null, null, '1124.32', '1728.07', '355.80', '-18.11'), put: side(null, null, null, '1095.06', '1692.08', '153.50', '+42.06') },
  { strike: 14666, call: side('-2.1', '3.9%', '0.0', '1759.71', '1710.80', '1038.52', '-28.6'), put: side('-1.1', '3.7%', '2.6', '1320.66', '1640.34', '154.16', '+11.35') },
  { strike: 11551, call: side(null, null, null, '1748.22', '1290.84', '858.67', '-36.25'), put: side(null, null, null, '1783.87', '1640.81', '142.35', '+43.14') },
  { strike: 13524, call: side(null, null, null, '1388.09', '1754.16', '632.52', '-36.17'), put: side(null, null, null, '1534.40', '1131.94', '170.21', '+19.71') },
  { strike: 11558, call: side('-4.3', '8.8%', '6.5', '1783.89', '1743.93', '1227.46', '-11.07'), put: side('-4.6', '6.4%', '3.0', '1103.90', '1413.30', '186.66', '+45.82') },
  { strike: 12119, call: side(null, null, '7.8', '1231.87', '1408.94', '1207.92', '-16.4'), put: side(null, null, '0.8', '1428.97', '1347.87', '191.54', '+36.45') },
  { strike: 11150, call: side('-1.0', '2.3%', '6.8', '1701.74', '1605.73', '277.62', '-31.12'), put: side('-1.6', '1.7%', '3.1', '1767.71', '1224.02', '105.79', '+18.28') },
  { strike: 13321, call: side(null, null, null, '1582.46', '1299.12', '465.31', '-13.04'), put: side(null, null, null, '1437.51', '1260.36', '197.05', '+11.56') },
  { strike: 14541, call: side('-2.7', '1.9%', '5.2', '1363.93', '1056.01', '1409.18', '-29.9'), put: side('-2.1', '8.7%', '2.2', '1509.28', '1075.09', '106.23', '+27.57') },
  { strike: 10778, call: side('+1.8', '6.8%', '0.3', '1480.67', '1208.33', '685.36', '-38.3'), put: side('+0.7', '5.2%', '0.6', '1110.26', '1387.78', '125.56', '+29.39') },
  { strike: 12160, call: side('+3.7', '6.2%', '2.9', '1611.15', '1783.46', '1371.56', '-31.88'), put: side('+0.7', '1.9%', '0.1', '1762.03', '1552.31', '150.71', '+11.57') },
  { strike: 12412, call: side(null, null, '6.5', '1671.47', '1281.20', '1471.34', '-41.4'), put: side(null, null, '1.7', '1665.99', '1295.92', '103.83', '+31.36') },
  { strike: 10218, call: side('+2.0', '7.8%', '3.8', '1651.07', '1610.05', '716.31', '-38.31'), put: side('+1.5', '8.6%', '0.6', '1368.70', '1764.20', '180.30', '+41.57') },
  { strike: 12792, call: side('+4.6', '3.3%', '0.3', '1267.57', '1458.64', '1364.23', '-15.9'), put: side('+3.8', '3.9%', '3.1', '1562.32', '1597.37', '106.21', '+33.54') },
  { strike: 11331, call: side('+4.8', '7.0%', '5.8', '1240.77', '1295.16', '309.61', '-47.11'), put: side('+2.4', '3.8%', '0.5', '1378.96', '1439.84', '105.25', '+18.52') },
  { strike: 14629, call: side('+3.4', '3.1%', '5.5', '1249.09', '1162.94', '1764.15', '-48.15'), put: side('+3.8', '4.2%', '1.1', '1439.95', '1506.00', '128.91', '+18.03') },
  { strike: 12986, call: side('+4.9', '7.6%', '4.1', '1258.09', '1120.13', '1308.31', '-41.84'), put: side('+0.1', '8.1%', '4.7', '1549.22', '1341.42', '188.14', '+32.92') },
  { strike: 14345, call: side('+2.3', '6.8%', '1.4', '1072.99', '1020.99', '1065.90', '-33.7'), put: side('+2.7', '8.6%', '0.1', '1204.42', '1730.78', '164.58', '+30.95') },
  { strike: 13490, call: side('+3.4', '4.3%', '4.4', '1322.44', '1578.93', '984.68', '-43.22'), put: side('+2.7', '5.0%', '0.4', '1585.38', '1303.96', '178.66', '+12.05') },
]

type Expiry = '13 Jan' | '20 Jan' | '27 Jan'
const EXPIRIES: readonly SelectOption<Expiry>[] = [
  { value: '13 Jan', label: '13 Jan' },
  { value: '20 Jan', label: '20 Jan' },
  { value: '27 Jan', label: '27 Jan' },
]

type Sort = 'none' | 'asc' | 'desc'

const tone = (value: string) => (value.startsWith('-') ? 'imove--down' : 'imove--up')

function OiPct({ s }: { s: Side }) {
  if (s.oiPct === null) return <>–</>
  return (
    <>
      {s.oiPct} <span className={`oc__move ${tone(s.oiPct)}`}>({s.oiPctMove})</span>
    </>
  )
}

function Ltp({ s }: { s: Side }) {
  return (
    <>
      {s.ltp} <span className={`oc__move ${tone(s.ltpMove)}`}>({s.ltpMove})</span>
    </>
  )
}

interface TradeCellProps {
  value: string | null
  strike: number
  kind: 'CE' | 'PE'
  onTrade: (message: string) => void
}

/** OI ($), which gives way to buy and sell buttons when the row is hovered or focused. */
function TradeCell({ value, strike, kind, onTrade }: TradeCellProps) {
  const name = `NIFTY ${strike} ${kind}`
  return (
    <td className="oc__oi">
      <span className="oc__oi-value">{value ?? '–'}</span>
      <span className="oc__trade">
        <button className="oc__buy" type="button" aria-label={`Buy ${name}`} onClick={() => onTrade(`Demo only, nothing was sent: buy ${name}.`)}>
          BUY
        </button>
        <button className="oc__sell" type="button" aria-label={`Sell ${name}`} onClick={() => onTrade(`Demo only, nothing was sent: sell ${name}.`)}>
          SELL
        </button>
      </span>
    </td>
  )
}

const CALL_HEADS: readonly [string, string][] = [
  ['OI', '(%)'],
  ['OI', '($)'],
  ['Bid', '($/IV)'],
  ['Offer', '($)'],
  ['LTP', '(%)'],
]

const PUT_HEADS: readonly [string, string][] = [
  ['LTP', '(%)'],
  ['Bid', '($/IV)'],
  ['Offer', '($)'],
  ['OI', '($)'],
  ['OI', '(%)'],
]

/** The option chain: calls and puts either side of the strike, sortable by strike, with buy and sell on each row. */
export function OptionChain() {
  const [sort, setSort] = useState<Sort>('none')
  const [expiry, setExpiry] = useState<Expiry>('13 Jan')
  const [note, setNote] = useState('')
  const [infoOpen, setInfoOpen] = useState(false)
  const rows = sort === 'none' ? ROWS : [...ROWS].sort((a, b) => (sort === 'asc' ? a.strike - b.strike : b.strike - a.strike))
  const nextSort: Sort = sort === 'asc' ? 'desc' : 'asc'
  const hasData = expiry === '13 Jan'

  return (
    <div className="dpage dpage--oc">
      <div className="dpage__main">
        <nav className="oc-crumbs" aria-label="Breadcrumb">
          <a href={href('/investments/fno')} aria-label="F&O investments">
            <UiIcon name="briefcase" />
          </a>
          <UiIcon name="chevron-right" />
          <h2 className="oc-crumbs__title">Option Chain</h2>
        </nav>
        <div className="oc-bar">
          <a className="oc-bar__search" href={href('/search')}>
            <UiIcon name="search-sm" />
            NIFTY 17840.85 <span className="imove--up">+1.25%</span>
          </a>
          <div className="oc-bar__tools">
            <div className="oc-bar__expiry">
              <UiIcon name="calendar-sm" />
              <span>Expiry</span>
              <Select className="oc-bar__select" variant="plain" label="Expiry" value={expiry} options={EXPIRIES} onChange={setExpiry} />
            </div>
            <a className="oc-bar__icon" href={href('/tools/charts')} aria-label="Chart">
              <UiIcon name="chart-sm" />
            </a>
            <span className="oc-bar__info-wrap">
              <button className="oc-bar__icon" type="button" aria-label="About the option chain" aria-expanded={infoOpen} aria-controls="oc-info" onClick={() => setInfoOpen(!infoOpen)}>
                <UiIcon name="info" />
              </button>
              <p className="order__tip oc-bar__tip" id="oc-info" hidden={!infoOpen}>
                Calls on the left, puts on the right, each strike in the middle. OI is open interest; LTP is the last traded price.
              </p>
            </span>
          </div>
        </div>
        <p className="oc__note" role="status">
          {note}
        </p>
        <div className="oc">
          {hasData ? (
            <table className="oc__table">
              <caption className="sr-only">NIFTY option chain, {expiry} expiry</caption>
              <colgroup>
                {Array.from({ length: 11 }, (_, i) => (
                  <col key={i} className={`oc__col-${i}`} />
                ))}
              </colgroup>
              <thead>
                <tr className="oc__sides">
                  <th scope="colgroup" colSpan={5}>
                    CALLS
                  </th>
                  <td aria-hidden="true" />
                  <th scope="colgroup" colSpan={5}>
                    PUTS
                  </th>
                </tr>
                <tr className="oc__heads">
                  {CALL_HEADS.map(([label, unit], i) => (
                    <th key={`c${i}`} scope="col">
                      {label} <span className="oc__unit">{unit}</span>
                    </th>
                  ))}
                  <th scope="col" className="oc__strike" aria-sort={sort === 'none' ? undefined : sort === 'asc' ? 'ascending' : 'descending'}>
                    <button className="oc__sort" type="button" onClick={() => setSort(nextSort)}>
                      STRIKE
                      <UiIcon name="sort-strike" />
                      <span className="sr-only">, sort {nextSort === 'asc' ? 'low to high' : 'high to low'}</span>
                    </button>
                  </th>
                  {PUT_HEADS.map(([label, unit], i) => (
                    <th key={`p${i}`} scope="col">
                      {label} <span className="oc__unit">{unit}</span>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {rows.map((row) => (
                  <tr key={row.strike}>
                    <td>
                      <OiPct s={row.call} />
                    </td>
                    <TradeCell value={row.call.oi} strike={row.strike} kind="CE" onTrade={setNote} />
                    <td>{row.call.bid}</td>
                    <td>{row.call.offer}</td>
                    <td>
                      <Ltp s={row.call} />
                    </td>
                    <th scope="row" className="oc__strike">
                      {row.strike}
                    </th>
                    <td>
                      <Ltp s={row.put} />
                    </td>
                    <td>{row.put.bid}</td>
                    <td>{row.put.offer}</td>
                    <TradeCell value={row.put.oi} strike={row.strike} kind="PE" onTrade={setNote} />
                    <td>
                      <OiPct s={row.put} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <p className="oc__empty">No {expiry} expiry in this demo. Pick 13 Jan.</p>
          )}
        </div>
      </div>
    </div>
  )
}
