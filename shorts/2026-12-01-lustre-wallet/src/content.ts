// Every word, name and figure on the page. The brand, the people and the numbers are invented.

export const BRAND = 'lustre'

export const NAV = { waitlist: 'Waitlist' }

export const HERO = {
  badge: 'Over 200 card designs to pick from',
  /** Line one, then the bold phrase (its "o" is drawn as an asterisk), then the rest. */
  lineOne: ['Trade', 'up', 'to'],
  strong: ['a', 'b*lder', 'kind'],
  rest: ['of', 'wallet.'],
  label: 'Trade up to a bolder kind of wallet.',
  features: [
    { icon: 'spark', lines: ['Made to', 'your design'] },
    { icon: 'wheel', lines: ['One tap', 'to pay'] },
    { icon: 'steps', lines: ['Every', 'currency'] },
  ],
} as const

export const WALL = {
  left: ['Take', 'a closer', 'look'],
  right: ['inside', BRAND],
} as const

export type CardKind = 'bars' | 'ring' | 'blocks' | 'cubes' | 'sheets' | 'blush'

export interface WalletCard {
  kind: CardKind
  holder: string
  /** The card number in two parts: the long run and the bold last group. */
  digits: readonly [string, string]
  expiry: string
  /** Large outlined figures printed on some faces. */
  figure: string
}

export const CARDS: Record<CardKind, WalletCard> = {
  bars: { kind: 'bars', holder: 'Devan', digits: ['4821 0937 5560', '1274'], expiry: '08/31', figure: '127' },
  ring: { kind: 'ring', holder: 'Mira', digits: ['6104 2285 7719', '4063'], expiry: '11/30', figure: '4063' },
  blocks: { kind: 'blocks', holder: 'Noor', digits: ['7390 1146 2058', '3090'], expiry: '02/32', figure: '3090' },
  cubes: { kind: 'cubes', holder: 'Mira', digits: ['5527 9034 1186', '7306'], expiry: '04/31', figure: '7306' },
  sheets: { kind: 'sheets', holder: 'Noor', digits: ['7390 1146 2058', '3090'], expiry: '02/32', figure: '30' },
  blush: { kind: 'blush', holder: 'Ines', digits: ['2256 8801 4437', '9015'], expiry: '05/33', figure: '90' },
}

/** The cards the phone swipes through, in order. */
export const CAROUSEL: readonly CardKind[] = ['bars', 'ring', 'blocks']

export const WALLET_SCREEN = {
  send: 'Send',
  receive: 'Receive',
  more: 'More actions',
  heading: 'Quick transfers',
  add: 'Add a person',
  people: [
    { name: 'Ines', tone: 'rose' },
    { name: 'Tobi', tone: 'slate' },
    { name: 'Kai', tone: 'sky' },
  ],
} as const

export const ACTIVITY_SCREEN = {
  time: '9:41',
  heading: 'Activity',
  average: { figure: '$248', label: 'Daily average' },
  change: { figure: '12%', label: 'Less than last week' },
  range: 'This week',
  days: ['M', 'T', 'W', 'T', 'F', 'S', 'S'],
  bars: [0.52, 0.86, 0.44, 0.74, 0.92, 0.58, 0.3],
  plannedHeading: 'Planned payments',
  planned: [
    { name: 'Render Farm', price: '$18.00/m', tone: 'white', mark: 'wheel' },
    { name: 'Tunebox Plus', price: '$8.99/m', tone: 'green', mark: 'waves' },
    { name: 'Shotbook Pro', price: '$5.00/m', tone: 'pink', mark: 'dot' },
    { name: 'Arcade Pass', price: '$3.99/m', tone: 'white', mark: 'play' },
  ],
  listHeading: 'Transactions',
  date: 'Dec 16',
  rows: [
    { name: 'Marisol', note: '10:12 AM · Lustre card', amount: '- $120', tone: 'rose' },
    { name: 'Parcelry', note: '9:40 AM · Lustre card', amount: '- $86.00', tone: 'amber' },
  ],
} as const

export const BALANCE_SCREEN = {
  time: '9:41',
  greeting: ['Good morning,', 'Mira.'],
  label: 'Total balance',
  balance: '$8,420.00',
  send: 'Send',
  receive: 'Receive',
  digits: '6104 2285 77',
} as const

export const BENTO = {
  partners: { figure: '+12', strong: 'banks', rest: 'on board.' },
  studio: { light: 'Card', strong: 'Studio' },
  people: { figure: '+2.4M', light: 'Active', strong: 'wallets' },
  planned: { strong: 'Planned', light: 'Payments' },
  helper: { strong: 'AI', light: 'Concierge' },
  insight: { strong: '3D', light: 'Insights' },
} as const

// "Our" is the reference's own word here: the layout needs three letters beside the mark, and the
// phrase is as plain as a label.
export const WAITLIST = {
  small: 'Our',
  big: 'Waitlist',
} as const

export const MAIL = {
  small: 'Save',
  big: 'your spot',
  label: 'Email address',
  placeholder: 'you@example.com',
  /** The address the page types by itself as a hint. example.com is reserved for examples. */
  demo: 'mira@example.com',
  button: 'Join',
  done: 'You are on the list.',
  invalid: 'Enter an email address like you@example.com.',
} as const

export const CREDIT = {
  text: 'A study in code of a motion concept seen on Pinterest. Brand, words and 3D artwork made for this page.',
} as const
