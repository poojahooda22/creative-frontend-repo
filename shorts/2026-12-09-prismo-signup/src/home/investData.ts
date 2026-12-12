// Investments: demo data copied from the design's Investments frames (Stocks, F&O, Mutual Funds).
import type { BrandId } from './BrandMark'

export type Trend = 'up' | 'down'

export interface SummaryFigure {
  label: string
  value: string
}

/** Investments > Stocks: the holdings total and the four figures beside it, as drawn. */
export const STOCK_SUMMARY = {
  count: 23,
  current: '$6,810',
  figures: [
    { label: 'Invested', value: '$2,354.8' },
    { label: 'Total Returns', value: '$455.4' },
    { label: 'Total Returns', value: '$17.9' },
    { label: '1 Day Returns', value: '$8.3' },
  ] satisfies SummaryFigure[],
}

export interface Holding {
  ticker: string
  brand: BrandId | null
  qty: number
  price: string
  invested: string
  current: string
  returns: string
  trend: Trend
}

export const HOLDINGS: readonly Holding[] = [
  { ticker: 'TSLA', brand: 'tesla', qty: 29, price: '$387', invested: '$2023', current: '$9343', returns: '$21.73', trend: 'up' },
  { ticker: 'AMD', brand: 'amd', qty: 4, price: '$660', invested: '$7569', current: '$3603', returns: '$49.81', trend: 'down' },
  { ticker: 'SKYLINE', brand: 'skyline', qty: 39, price: '$858', invested: '$4916', current: '$2282', returns: '$34.15', trend: 'up' },
]

/** The design's pagination line; this demo has the first page only. */
export const HOLDING_PAGES = 10

export interface OrderStock {
  ticker: string
  name: string
  brand: BrandId | null
  nse: string
  /** Left out when only one exchange's price is known. */
  bse?: string
  change: string
}

/** The stock in the order panel, as the design shows it. */
export const ORDER_STOCK: OrderStock = {
  ticker: 'AMD',
  name: 'AMD',
  brand: 'amd',
  nse: '$227.13',
  bse: '$227.27',
  change: '-6.521%',
}

/** The Performance chart's range buttons; the traced series covers six months. */
export const RANGES = ['1D', '1M', '3M', '6M', '1Y'] as const
export type Range = (typeof RANGES)[number]

/** Investments > F&O: the holdings total and figures, as drawn. */
export const FNO_SUMMARY = {
  count: 23,
  current: '$6,810.25',
  figures: [
    { label: 'Invested', value: '$2,354.8' },
    { label: 'Total Returns', value: '$455.4' },
    { label: 'Weekly Returns', value: '$17.9' },
    { label: '1 Day Returns', value: '$8.3' },
  ] satisfies SummaryFigure[],
}

export interface FnoPosition {
  id: string
  name: string
  qty: number
  avg: number
  ltp: number
  /** Profit or loss in dollars, signed, and the move in percent (as drawn, unsigned). */
  pnl: number
  pct: number
}

export interface PositionGroup {
  id: string
  /** The underlying and its level, as the group's header prints it. */
  label: string
  underlying: 'SPX' | 'AAPL' | 'TSLA'
  positions: readonly FnoPosition[]
}

const fpos = (id: string, name: string, qty: number, avg: number, ltp: number, pnl: number, pct: number): FnoPosition => ({ id, name, qty, avg, ltp, pnl, pct })

export const POSITION_GROUPS: readonly PositionGroup[] = [
  {
    id: 'spx',
    label: 'SPX 500 4520.00',
    underlying: 'SPX',
    positions: [
      fpos('spx-sep-4500-put', 'SPX SEP 4500 PUT', 22, 5.2, 47.71, 40.48, 31),
      fpos('spx-sep-4550-call', 'SPX SEP 4550 CALL', 69, 6.3, 70.44, -61.34, 27),
      fpos('spx-sep-4600-put', 'SPX SEP 4600 PUT', 59, 5.2, 37.62, 26.62, 15),
      fpos('spx-sep-4650-call', 'SPX SEP 4650 CALL', 53, 7.8, 36.78, 69.46, 13),
      fpos('spx-sep-4700-put', 'SPX SEP 4700 PUT', 35, 5.69, 26.32, -35.24, 34),
      fpos('spx-sep-4750-call', 'SPX SEP 4750 CALL', 62, 9.52, 76.35, 44.89, 12),
    ],
  },
  {
    id: 'aapl',
    label: 'AAPL 182.50',
    underlying: 'AAPL',
    positions: [
      fpos('aapl-mar-175-put', 'AAPL MAR 175 PUT', 54, 3.76, 65.84, -21.42, 13),
      fpos('aapl-mar-180-call', 'AAPL MAR 180 CALL', 35, 3.39, 40.61, -32.19, 21),
      fpos('aapl-apr-185-put', 'AAPL APR 185 PUT', 20, 5.21, 65.81, 5.32, 1),
      fpos('aapl-apr-190-call', 'AAPL APR 190 CALL', 15, 0.56, 30.27, 35.96, 18),
      fpos('banknifty-sep-2600-pe', 'BANKNIFTY SEP 2600 PE', 50, 82.9, 32.25, 21.73, 26),
    ],
  },
]

/** Investments > Mutual Funds: the value card and the projected return, as drawn. */
export const FUNDS_VALUE = {
  current: '$ 1,365,837',
  today: '+ $2,563 today',
  figures: [
    { label: 'Invested Value', value: '$560,835' },
    { label: 'Total Returns', value: '$805,002' },
    { label: '1D Returns', value: '$2,563' },
  ] satisfies SummaryFigure[],
  projected: '+ 32.67%',
  updated: '2h ago',
}

export interface FundHolding {
  id: string
  name: string
  xirr: string
  sip: boolean
  trend: Trend
  dayPct: string
  dayValue: string
  returns: string
  returnsPct: string
  current: string
  invested: string
}

export const FUND_HOLDINGS: readonly FundHolding[] = [
  { id: 'blackrock-global-allocation-fund', name: 'BlackRock Global Allocation Fund', xirr: '+34.21%', sip: true, trend: 'up', dayPct: '+30.45%', dayValue: '+$143.02', returns: '$1,688.74', returnsPct: '+3.02%', current: '$14,327.34', invested: '$16,468.53' },
  { id: 'schwab-market-index-fund', name: 'Schwab Market Index Fund', xirr: '+27.42%', sip: false, trend: 'down', dayPct: '+26.62%', dayValue: '-$283.62', returns: '$1,826.37', returnsPct: '+5.94%', current: '$15,835.53', invested: '$17,374.73' },
  { id: 'dodge-cox-stock-fund', name: 'Dodge & Cox Stock Fund', xirr: '+15.94%', sip: true, trend: 'up', dayPct: '+24.23%', dayValue: '+$264.84', returns: '$3,836.36', returnsPct: '+6.83%', current: '$27,834.62', invested: '$30,264.83' },
  { id: 'fidelity-total-bond-fund', name: 'Fidelity Total Bond Fund', xirr: '+21.61%', sip: true, trend: 'down', dayPct: '+21.73%', dayValue: '-$268.94', returns: '$5,855.34', returnsPct: '+5.52%', current: '$24,528.56', invested: '$29,327.53' },
  { id: 'vanguard-500-index-fund', name: 'Vanguard 500 Index Fund', xirr: '+14.94%', sip: true, trend: 'up', dayPct: '+17.87%', dayValue: '+$356.94', returns: '$3714.35', returnsPct: '+9.73%', current: '$13,837.92', invested: '$16,363.84' },
]

/** The fund the SIP panel opens on, as the design shows it. */
export const SIP_FUND = 'dodge-cox-stock-fund'

const hold = (ticker: string, brand: BrandId | null, qty: number, price: string, invested: string, current: string, returns: string, trend: Trend): Holding => ({
  ticker,
  brand,
  qty,
  price,
  invested,
  current,
  returns,
  trend,
})

/** Watchlist 1 as the design lists it, repeats included; its "APPL" is Apple's real ticker, AAPL. */
export const WATCHLIST_ROWS: readonly Holding[] = [
  hold('TSLA', 'tesla', 29, '$387', '$2023', '$9343', '$21.73', 'up'),
  hold('NVDA', 'nvidia', 20, '$345', '$7230', '$7576', '$1.85', 'down'),
  hold('AAPL', 'apple', 11, '$710', '$5849', '$1682', '$45.47', 'up'),
  hold('AMD', 'amd', 4, '$660', '$7569', '$3603', '$49.81', 'down'),
  hold('GOOGL', 'google', 8, '$557', '$8631', '$6270', '$91.19', 'up'),
  hold('META', 'meta', 98, '$754', '$8258', '$5052', '$31.92', 'down'),
  hold('SKYLINE', 'skyline', 39, '$858', '$4916', '$2282', '$34.15', 'up'),
  hold('AMSTRO', 'amstro', 73, '$379', '$2375', '$1781', '$58.55', 'down'),
  hold('TSLA', 'tesla', 29, '$387', '$2023', '$9343', '$21.73', 'up'),
  hold('NVDA', 'nvidia', 20, '$345', '$7230', '$7576', '$1.85', 'down'),
  hold('AAPL', 'apple', 11, '$710', '$5849', '$1682', '$45.47', 'up'),
]
