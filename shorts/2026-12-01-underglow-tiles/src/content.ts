/** Every visible word of the page. Inlay, its products and its copy are invented for this study. */

export interface Product {
  id: 'checking' | 'savings' | 'lending'
  name: string
  line: string
}

export const BRAND = 'Inlay'

export const HEADLINE = 'Banking, set into your product.'

export const PRODUCTS: readonly Product[] = [
  { id: 'checking', name: 'Checking', line: 'Business accounts with cards and transfers built in.' },
  { id: 'savings', name: 'Savings', line: 'Interest on idle balances, with withdrawals any day.' },
  { id: 'lending', name: 'Lending', line: 'Credit lines sized from real cash flow.' },
]

export const NAV_LINKS: readonly string[] = ['Platform', 'Developers', 'Pricing', 'Company']

export const ACTIONS = {
  console: 'Console',
  signIn: 'Sign in',
  primary: 'Get API keys',
} as const

export const CREDIT = 'A study after Milkinside. Drawn live in three.js.'

export const FALLBACK = 'The tiles need WebGL 2, which this browser did not provide.'
