import type { BrandId } from './BrandMark'

// The dashboard's demo data. Prices, P/B and ROE are the reference shot's own figures; they are
// illustrations, not market data. Each company is defined once, so a symbol shows the same price
// wherever it appears. (The shot lists Amazon at two prices; the market-cap table's figure is used.)

export interface Company {
  symbol: string
  name: string
  /** Its logo, or null for a monogram of the symbol. */
  brand: BrandId | null
  price: number
  change: number
}

const company = (symbol: string, name: string, brand: BrandId | null, price: number, change: number): Company => ({
  symbol,
  name,
  brand,
  price,
  change,
})

export const COMPANIES = {
  NVDA: company('NVDA', 'Nvidia', 'nvidia', 203.65, 5.63),
  META: company('META', 'Meta', 'meta', 151.74, -4.44),
  TSLA: company('TSLA', 'Tesla Inc', 'tesla', 177.9, 17.63),
  COCO: company('COCO', 'Coca Cola, Inc.', 'cocacola', 102.24, 3.02),
  BMWC: company('BMWC', 'BMW Corp.', 'bmw', 145.75, -2.45),
  UPS: company('UPS', 'UPS Inc.', 'ups', 173.98, 5.93),
  AMZN: company('AMZN', 'Amazon.com, Inc.', 'amazon', 248.34, -4.84),
  MSFT: company('MSFT', 'Microsoft Corp', 'microsoft', 248.16, 0.16),
  MA: company('MA', 'Mastercard Inc', 'mastercard', 374.03, -3.21),
  // Investments > F&O's watchlist lists Apple with the price the shot gives Coca-Cola; it keeps that figure.
  AAPL: company('AAPL', 'Apple Inc.', 'apple', 102.24, 3.02),
  // Only in the collapsed watchlists, which the shot does not open: monograms, no logos.
  NEE: company('NEE', 'NextEra Energy', null, 74.12, 0.84),
  ENPH: company('ENPH', 'Enphase Energy', null, 38.47, -1.12),
  LLY: company('LLY', 'Eli Lilly', null, 781.3, 6.42),
  UNH: company('UNH', 'UnitedHealth', null, 512.08, -3.75),
  PFE: company('PFE', 'Pfizer Inc', null, 26.91, 0.22),
  PLTR: company('PLTR', 'Palantir', null, 129.66, 4.18),
  COIN: company('COIN', 'Coinbase', null, 268.4, -7.95),
  RIVN: company('RIVN', 'Rivian', null, 13.27, -0.41),
  TM: company('TM', 'Toyota Motor', null, 182.55, 1.36),
} satisfies Record<string, Company>

export type Ticker = keyof typeof COMPANIES

export function isTicker(value: string): value is Ticker {
  return Object.hasOwn(COMPANIES, value)
}

export const MOST_TRADED: readonly Ticker[] = ['NVDA', 'META', 'TSLA']

export interface Tool {
  slug: string
  label: string
}

export const TOOLS: readonly Tool[] = [
  { slug: 'charts', label: 'Charts' },
  { slug: 'events', label: 'Events' },
  { slug: 'intraday', label: 'Intraday' },
  { slug: 'ipo', label: 'IPO' },
  { slug: 'strategies', label: 'Strategies' },
  { slug: 'backtesting', label: 'Backtesting' },
]

export interface Sector {
  name: string
  count: number
  /** The dot's colour, sampled from the shot. */
  colour: string
}

export const SECTORS: readonly Sector[] = [
  { name: 'Banking', count: 148, colour: '#795cf4' },
  { name: 'Energy', count: 189, colour: '#ee433e' },
  { name: 'Healthcare', count: 257, colour: '#eb9211' },
  { name: 'FMCG', count: 248, colour: '#0e8e57' },
  { name: 'Automobile', count: 154, colour: '#69c421' },
  { name: 'Software', count: 263, colour: '#3191f9' },
  { name: 'Tele-communication', count: 57, colour: '#7a5bf4' },
  { name: 'Media & Entertainment', count: 101, colour: '#eb49b3' },
]

export interface MarketRow {
  symbol: Ticker
  priceToBook: number
  returnOnEquity: number
  /** On a watchlist when the page opens. */
  watched: boolean
}

export const MARKET_CAP: readonly MarketRow[] = [
  { symbol: 'COCO', priceToBook: 10.25, returnOnEquity: 12.58, watched: true },
  { symbol: 'BMWC', priceToBook: 9.45, returnOnEquity: 21.54, watched: true },
  { symbol: 'UPS', priceToBook: 8.45, returnOnEquity: 15.34, watched: false },
  { symbol: 'AMZN', priceToBook: 11.65, returnOnEquity: 19.27, watched: false },
]

export interface Watchlist {
  id: string
  name: string
  /** How many stocks the list holds. Only the first few are shown when it opens. */
  count: number
  preview: readonly Ticker[]
}

export const WATCHLISTS: readonly Watchlist[] = [
  { id: 'top-10-hot', name: 'Top 10 hot', count: 10, preview: ['NVDA', 'TSLA', 'META'] },
  { id: 'software', name: 'Software', count: 3, preview: ['AMZN', 'MSFT', 'MA'] },
  { id: 'green-energy', name: 'Green energy', count: 7, preview: ['NEE', 'ENPH', 'TSLA'] },
  { id: 'healthcare-trending', name: 'Healthcare trending', count: 5, preview: ['LLY', 'UNH', 'PFE'] },
  { id: 'high-risk-high-return', name: 'High risk- High return', count: 14, preview: ['PLTR', 'COIN', 'RIVN'] },
  { id: 'auto-stocks', name: 'Auto Stocks', count: 8, preview: ['TSLA', 'BMWC', 'TM'] },
]

/** The list the shot shows open. */
export const OPEN_WATCHLIST = 'software'

const usd = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' })
const plain = new Intl.NumberFormat('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })

export function formatPrice(value: number): string {
  return usd.format(value)
}

/** A signed change with a true minus sign: "+5.63", "−4.44". */
export function formatChange(value: number): string {
  return `${value < 0 ? '−' : '+'}${plain.format(Math.abs(value))}`
}

export function formatRatio(value: number): string {
  return plain.format(value)
}
