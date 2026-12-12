// Explore, Mutual Funds: demo data copied from the design (the Figma file's "Explore>MUTUAL FUNDS").
// The design's "Credly" is this app's Prismo, so Credly's own funds are named for Prismo here.

export type Trend = 'up' | 'down'

export interface PopularFund {
  slug: string
  name: string
  /** One-year return as the design prints it. */
  returns: string
  investors: string
  risk: string
  term: string
  termLabel: string
  /** The brand colour the card's header band fades from. */
  tint: string
  trend: Trend
  /**
   * The fund's line, traced from the design: px from the line box's top-left (224 x 66). The tracer
   * loses the faint first and last few px where the line fades out; those end points are read by eye.
   */
  line: readonly (readonly [number, number])[]
}

export const POPULAR_FUNDS: readonly PopularFund[] = [
  {
    slug: 'blackrock-fund',
    name: 'Blackrock Fund',
    returns: '36.4%',
    investors: '33.5k',
    risk: 'High Risk',
    term: '5Y',
    termLabel: 'Long Term',
    tint: '118 64 62',
    trend: 'up',
    line: [
      [16.5, 57.2], [22, 55], [25, 55.1], [28, 51.8], [29.5, 51.5], [35, 53.8], [40, 58.2], [45.5, 59.2], [49.5, 56.5],
      [52, 56.7], [54, 54.3], [56, 53.8], [58, 55.1], [62, 60], [64.5, 60.8], [67, 59.2], [70.5, 59.1], [77, 51.9],
      [78.5, 51.2], [82, 51.8], [89.5, 45.1], [92.5, 44.4], [98.5, 46.2], [101, 46.2], [112, 37], [114.5, 37],
      [117.5, 39.3], [123, 38.4], [125, 38.7], [135.5, 46.6], [142, 46.8], [146.5, 44.8], [150, 46.7], [154, 51.7],
      [156.5, 51.7], [160, 49.4], [163.5, 41], [165.5, 39.8], [169.5, 39], [178, 26.8], [180, 26.1], [193, 27.9],
      [196, 26.4], [199, 18.5], [201.5, 17.4], [205.5, 13.1], [210, 9.5], [215, 13],
    ],
  },
  {
    slug: 'schwab-index',
    name: 'Schwab Index',
    returns: '36.4%',
    investors: '13.7k',
    risk: 'High Risk',
    term: '5Y',
    termLabel: 'Long Term',
    tint: '58 65 118',
    trend: 'down',
    line: [
      [8, 18], [13.5, 24.2], [21, 35.3], [26, 36.9], [27.5, 37.8], [31.5, 47], [37, 48.7], [41, 43.9], [44.5, 41.8],
      [46.5, 41.8], [49, 43.7], [55.5, 43.7], [66.5, 35.6], [68.5, 35.5], [73.5, 36.5], [76.5, 34], [78, 33.8],
      [80.5, 35], [89.5, 43], [91.5, 43.5], [98, 41.6], [100.5, 41.5], [109, 48.8], [114, 48.8], [121, 56.5],
      [124, 56.2], [126.5, 57.7], [128.5, 57.5], [134.5, 51], [137, 51.2], [139.5, 54], [142, 53.5], [144, 56],
      [145.5, 56.2], [151, 55.3], [156.5, 50.7], [161.5, 48.5], [163.5, 49], [166.5, 52.2], [169, 51.9], [173, 54.2],
      [175, 54.2], [179, 53.1], [180.5, 50.9], [184.5, 49.8], [188.5, 50.6], [191.5, 50], [201.5, 54.3], [210.5, 53.2],
    ],
  },
  {
    slug: 'fidelity-total',
    name: 'Fidelity Total',
    returns: '36.4%',
    investors: '48.4k',
    risk: 'High Risk',
    term: '3Y',
    termLabel: 'Long Term',
    tint: '85 113 63',
    trend: 'up',
    line: [
      [8, 57], [14.5, 56.1], [17, 54.8], [21.5, 55.7], [23, 56.7], [29, 53.4], [30.5, 53.1], [36, 54.2], [39, 54.2],
      [48.5, 49.9], [51, 50.6], [54, 49.8], [59, 50.7], [61, 53.2], [66.5, 54.2], [70.5, 52], [73.5, 52], [76, 49.1],
      [78, 48.5], [79.5, 48.8], [83, 50.6], [88.5, 55.2], [91, 54.8], [94, 56.2], [95.5, 56], [98, 53.5], [100, 53.9],
      [103, 51], [104.5, 50.8], [106, 51.5], [111, 57.4], [113, 57.8], [115.5, 56.2], [118.5, 56.5], [126, 48.5],
      [127.5, 48.3], [130.5, 48.8], [137.5, 42.5], [139.5, 41.3], [141, 41.4], [147, 43.2], [150, 43.1], [160, 34.4],
      [161.5, 33.8], [163, 34], [166, 36.3], [171.5, 35.5], [173.5, 35.8], [184, 43.7], [190.5, 43.7], [193, 41.9],
      [195, 41.8], [198.5, 43.7], [201, 47.4], [202.5, 48.7], [204.5, 48.7],
    ],
  },
]

export interface Collection {
  slug: string
  label: string
}

export const COLLECTIONS: readonly Collection[] = [
  { slug: 'high-return', label: 'High Return' },
  { slug: 'high-growth', label: 'High Growth' },
  { slug: 'tax-saving', label: 'Tax Saving' },
  { slug: 'large-cap', label: 'Large Cap' },
  { slug: 'mid-cap', label: 'Mid Cap' },
  { slug: 'small-cap', label: 'Small Cap' },
]

export interface HouseFund {
  slug: string
  name: string
  returns: string
  period: string
}

export const HOUSE_FUNDS: readonly HouseFund[] = [
  { slug: 'prismo-total-market-index-fund', name: 'Prismo Total Market Index Fund', returns: '16.42%', period: '3Y' },
  { slug: 'prismo-value-fund', name: 'Prismo Value Fund', returns: '17.41%', period: '3Y' },
  { slug: 'prismo-ev-new-age-auto-fund', name: 'Prismo EV & New Age Auto Fund', returns: '14.38%', period: '3Y' },
]

export interface QuickLink {
  slug: string
  label: string
}

export const QUICK_ACCESS: readonly QuickLink[] = [
  { slug: 'nfo', label: 'New Fund Offerings' },
  { slug: 'import', label: 'Import Funds' },
  { slug: 'compare', label: 'Compare Funds' },
  { slug: 'sip-calculator', label: 'SIP Calculator' },
]

export interface WatchedFund {
  name: string
  /** Five-year return, as printed. */
  returns: string
}

export const WATCHED_FUNDS: readonly WatchedFund[] = [
  { name: 'Canada Old Pension Fund', returns: '+30.45%' },
  { name: 'Vanguard 500 Index Fund', returns: '+26.62%' },
  { name: 'Fidelity Contrafund', returns: '+24.23%' },
  { name: 'Growth Fund of America', returns: '+21.73%' },
  { name: 'Dodge & Cox Stock Fund', returns: '+17.87%' },
  { name: 'Schwab Market Index Fund', returns: '+15.38%' },
  { name: 'Fidelity Total Bond Fund', returns: '+15.38%' },
  { name: 'BlackRock Global Allocation Fund', returns: '+15.38%' },
]

/** A route slug from a name: 'Dodge & Cox Stock Fund' becomes 'dodge-cox-stock-fund'. */
export function slugify(name: string): string {
  return name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
}
