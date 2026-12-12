// Explore, F&O: the design's own demo figures (Figma file "CREDLY - Fintech", frame "Explore>F&O").
// They illustrate the screen; they are not market data.

export interface FnoTool {
  slug: string
  label: string
}

export const FNO_TOOLS: readonly FnoTool[] = [
  { slug: 'easiest-trades', label: 'Easiest trades' },
  { slug: 'quant-based', label: 'Quant based' },
  { slug: 'learning', label: 'Learning' },
  { slug: 'simulator', label: 'Simulator' },
  { slug: 'strategies', label: 'Strategies' },
  { slug: 'backtesting', label: 'Backtesting' },
]

export interface IndexCard {
  slug: string
  name: string
  price: number
  change: number
  percent: number
}

export const INDEX_CARDS: readonly IndexCard[] = [
  { slug: 'apple', name: 'APPLE', price: 203.65, change: -90.83, percent: -2.71 },
  { slug: 'meta', name: 'META', price: 271.34, change: 49.53, percent: 1.93 },
  { slug: 'amazon', name: 'AMAZON', price: 310.48, change: -60.45, percent: -1.35 },
]

/** The filter each position belongs to; `null` positions show only under "All". */
export type IndexFilter = 'sp500' | 'nasdaq100' | 'russell2000' | 'dowjones'

/** `chip` is the filter chip's width in the design (px), or null when it is only in the menu. */
export const INDEX_FILTERS: readonly { id: IndexFilter; label: string; chip: number | null }[] = [
  { id: 'sp500', label: 'S&P 500', chip: 75 },
  { id: 'nasdaq100', label: 'Nasdaq-100', chip: 95 },
  { id: 'russell2000', label: 'Russell 2000', chip: 98 },
  { id: 'dowjones', label: 'Dow Jones', chip: null },
]

/** The design's width for the "All" chip (px). */
export const ALL_CHIP_WIDTH = 39

interface Quote {
  price: string
  change: string
}

export type Position =
  | { kind: 'future'; id: string; name: string; index: IndexFilter | null; symbol: string; lot: string; price: string; watched: boolean }
  /** The design's lower rows repeat one quote in all three figure columns; they are copied as drawn. */
  | { kind: 'contract'; id: string; name: string; logo: boolean; quotes: readonly [Quote, Quote, Quote]; watched: boolean }

const DRAWN: Quote = { price: '$102.24', change: '+3.02' }

export const POSITIONS: readonly Position[] = [
  { kind: 'future', id: 'es', name: 'S&P 500', index: 'sp500', symbol: 'ES', lot: '$50 x', price: '$127.34', watched: true },
  { kind: 'future', id: 'nq', name: 'Nasdaq-100', index: 'nasdaq100', symbol: 'NQ', lot: '$20 x', price: '$263.67', watched: true },
  { kind: 'future', id: 'ym', name: 'Dow Jones Industrial', index: 'dowjones', symbol: 'YM', lot: '$5 x', price: '$159.13', watched: false },
  { kind: 'future', id: 'rty', name: 'Russell 2000', index: 'russell2000', symbol: 'RTY', lot: '$50 x', price: '$217.59', watched: false },
  { kind: 'future', id: 'cl', name: 'Crude Oil (WTI)', index: null, symbol: 'CL', lot: '1000 x', price: '$571.85', watched: false },
  { kind: 'contract', id: 'bn-1', name: 'BANKNIFTY SEP 2600 PE', logo: false, quotes: [DRAWN, DRAWN, DRAWN], watched: false },
  { kind: 'contract', id: 'bn-2', name: 'BANKNIFTY SEP 2600 PE', logo: true, quotes: [DRAWN, DRAWN, DRAWN], watched: false },
  { kind: 'contract', id: 'bn-3', name: 'BANKNIFTY SEP 2600 PE', logo: true, quotes: [DRAWN, DRAWN, DRAWN], watched: false },
  { kind: 'contract', id: 'bn-4', name: 'BANKNIFTY SEP 2600 PE', logo: true, quotes: [DRAWN, DRAWN, DRAWN], watched: false },
  { kind: 'contract', id: 'bn-5', name: 'BANKNIFTY SEP 2600 PE', logo: true, quotes: [DRAWN, DRAWN, DRAWN], watched: false },
]

export interface Contract {
  id: string
  name: string
  expiry: string
  exchange: string
  price: string
  change: string
  up: boolean
}

export interface ContractList {
  id: string
  name: string
  count: number
  contracts: readonly Contract[]
}

// The open list's third row is drawn hovered, its quote hidden under the actions; that hidden quote
// (₹610.34, +2.28 (0.20%)) is what the row shows when it is not hovered.
export const CONTRACT_LISTS: readonly ContractList[] = [
  { id: 'best-of-banking', name: 'Best of Banking', count: 10, contracts: [] },
  {
    id: 'bank-nifty',
    name: 'Bank Nifty',
    count: 4,
    contracts: [
      { id: 'sep', name: '453488 CE', expiry: 'SEP 23', exchange: 'Nasdaq', price: '₹64,304', change: '23.45 (13.45%)', up: true },
      { id: 'oct', name: '453488 CE', expiry: 'OCT 23', exchange: 'Nasdaq', price: '₹64,304', change: '23.45 (13.45%)', up: false },
      { id: 'nov', name: '453488 CE', expiry: 'NOV 23', exchange: 'Nasdaq', price: '₹610.34', change: '+2.28 (0.20%)', up: true },
      { id: 'dec', name: '453488 CE', expiry: 'DEC 23', exchange: 'Nasdaq', price: '₹64,304', change: '23.45 (13.45%)', up: true },
    ],
  },
  { id: 'high-risk-high-return', name: 'High risk- High return', count: 14, contracts: [] },
  { id: 'auto-stocks', name: 'Auto Stocks', count: 8, contracts: [] },
  { id: 'auto-stocks-2', name: 'Auto Stocks', count: 8, contracts: [] },
]

export const OPEN_CONTRACT_LIST = 'bank-nifty'

/** "-90.83 (-2.71%)": signed as the design writes it, with a plain hyphen. */
export function formatMove(change: number, percent: number): string {
  const sign = change < 0 ? '-' : '+'
  return `${sign}${Math.abs(change).toFixed(2)} (${sign}${Math.abs(percent).toFixed(2)}%)`
}
