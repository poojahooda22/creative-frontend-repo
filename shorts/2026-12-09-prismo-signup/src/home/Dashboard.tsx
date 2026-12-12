import { useEffect, useRef, useState } from 'react'
import { X } from '@phosphor-icons/react'
import { HOME, href, navigate } from '../router'
import { dismissWelcome, firstName, useMember, useWelcome, type Member, type Welcome as WelcomeKind } from '../session'
import { COMPANIES, isTicker, TOOLS } from './data'
import { Explore } from './Explore'
import { Fno } from './Fno'
import { FNO_TOOLS } from './fnoData'
import { InvestFno } from './InvestFno'
import { InvestFunds } from './InvestFunds'
import { InvestStocks } from './InvestStocks'
import { MarketsPage } from './MarketsPage'
import { OptionChain } from './OptionChain'
import { MutualFunds } from './MutualFunds'
import { Sidebar } from './Sidebar'
import { hasStockPage, StockPage, stockName } from './StockPage'
import { ToolsPage } from './ToolsPage'
import { TopBar } from './TopBar'
import { WatchlistPage } from './WatchlistPage'
import './home.css'

type Built = 'explore' | 'fno' | 'emf' | 'istocks' | 'ifno' | 'imf' | 'watchlist' | 'stock' | 'markets' | 'chain' | 'tools'

/** The designed pages: the route, the tab title, and the page's heading for screen readers. */
const PAGES: Record<string, { kind: Built; title: string; heading: string }> = {
  [HOME]: { kind: 'explore', title: 'Stocks', heading: 'Explore stocks' },
  '/explore/fno': { kind: 'fno', title: 'F&O', heading: 'Explore futures and options' },
  '/explore/mutual-funds': { kind: 'emf', title: 'Mutual Funds', heading: 'Explore mutual funds' },
  '/investments': { kind: 'istocks', title: 'Investments', heading: 'Your stock investments' },
  '/investments/stocks': { kind: 'istocks', title: 'Investments', heading: 'Your stock investments' },
  '/investments/fno': { kind: 'ifno', title: 'F&O Investments', heading: 'Your futures and options positions' },
  '/investments/mutual-funds': { kind: 'imf', title: 'Mutual Fund Investments', heading: 'Your mutual funds' },
  '/watchlist': { kind: 'watchlist', title: 'Watchlist', heading: 'Your watchlists' },
  '/markets': { kind: 'markets', title: 'Markets', heading: 'Markets' },
  '/investments/fno/option-chain': { kind: 'chain', title: 'Option Chain', heading: 'NIFTY option chain' },
  '/tools': { kind: 'tools', title: 'Tools', heading: 'Tools' },
}

// Screens the links reach that are not designed yet: they open inside the dashboard with a short
// note, so every link goes somewhere real and the routes are ready for the designs.
const IN_DESIGN: Record<string, string> = {
  '/explore/fno/new': 'New position',
  '/explore/fno/order': 'Order',
  '/learn/fno-masterclass': 'F&O Masterclass',
  '/deposit': 'Deposit',
  '/notifications': 'Notifications',
  '/settings': 'Settings',
  '/help': 'Help',
  '/search': 'Search',
  '/learn/masterclass': 'Trading Masterclass',
}

/** Sections whose deeper links open the in-design note rather than sending the visitor home. */
const SECTIONS = new Set(['explore', 'investments', 'mutual-funds', 'markets', 'tools', 'learn', 'watchlist'])

type Page = { kind: Built; title: string; heading: string; slug?: string } | { kind: 'design'; title: string }

/** Every tool a tile links to, by its route slug. */
const TOOL_NAMES = new Map([...TOOLS, ...FNO_TOOLS].map((tool) => [tool.slug, tool.label]))

/** A readable title from a route's last part: 'high-growth' reads 'High growth'. */
function humanize(slug: string): string {
  const words = slug.replace(/-/g, ' ')
  return words.charAt(0).toUpperCase() + words.slice(1)
}

function resolve(route: string): Page | null {
  const built = PAGES[route]
  if (built) return built
  const exact = IN_DESIGN[route]
  if (exact) return { kind: 'design', title: exact }
  const parts = route.split('/').filter(Boolean)
  const [section, item] = parts
  if (section === 'stocks' && item && parts.length === 2) {
    if (hasStockPage(item)) return { kind: 'stock', title: stockName(item), heading: `${stockName(item)} stock`, slug: item }
    if (isTicker(item)) return { kind: 'design', title: COMPANIES[item].name }
    return { kind: 'design', title: item.toUpperCase() }
  }
  if (section === 'tools' && item) return { kind: 'design', title: TOOL_NAMES.get(item) ?? humanize(item) }
  if (section !== undefined && SECTIONS.has(section) && parts.length > 1) return { kind: 'design', title: humanize(parts[parts.length - 1]) }
  return null
}

function PageBody({ kind, member, slug }: { kind: Built; member: Member; slug?: string }) {
  switch (kind) {
    case 'explore':
      return <Explore member={member} />
    case 'fno':
      return <Fno />
    case 'emf':
      return <MutualFunds />
    case 'istocks':
      return <InvestStocks />
    case 'ifno':
      return <InvestFno />
    case 'imf':
      return <InvestFunds />
    case 'watchlist':
      return <WatchlistPage />
    case 'markets':
      return <MarketsPage />
    case 'chain':
      return <OptionChain />
    case 'tools':
      return <ToolsPage />
    case 'stock':
      return <StockPage slug={slug ?? ''} />
  }
}

/** How long the welcome note stays when nobody is reading it. */
const WELCOME_MS = 7000

const GREETINGS: Record<WelcomeKind, (name: string) => [string, string]> = {
  new: (name) => [`Welcome to Prismo, ${name}.`, 'Your account is ready.'],
  back: (name) => [`Welcome back, ${name}.`, 'Here is the market today.'],
  demo: (name) => [`Welcome to Prismo, ${name}.`, 'This is a design demo: no account was made and nothing you typed was sent.'],
}

function Welcome({ name, kind }: { name: string; kind: WelcomeKind }) {
  const [headline, detail] = GREETINGS[kind](name)
  const [paused, setPaused] = useState(false)
  useEffect(() => {
    if (paused) return
    const timer = window.setTimeout(dismissWelcome, WELCOME_MS)
    return () => window.clearTimeout(timer)
  }, [paused])
  return (
    <div className="welcome" onPointerEnter={() => setPaused(true)} onPointerLeave={() => setPaused(false)} onFocus={() => setPaused(true)} onBlur={() => setPaused(false)}>
      <p className="welcome__text">
        <strong>{headline}</strong> {detail}
      </p>
      <button className="welcome__close" type="button" aria-label="Close the welcome note" onClick={dismissWelcome}>
        <X size={16} aria-hidden="true" />
      </button>
    </div>
  )
}

interface DashboardProps {
  route: string
}

/** The signed-in app: sidebar, top bar and the page for the route. */
export default function Dashboard({ route }: DashboardProps) {
  const member = useMember()
  const welcome = useWelcome()
  const [promoOpen, setPromoOpen] = useState(true)
  const headingRef = useRef<HTMLHeadingElement>(null)
  // The live region has to be on the page before the note is put in it, or screen readers miss it.
  const [regionReady, setRegionReady] = useState(false)
  const page = resolve(route)
  const title = page ? page.title : null

  useEffect(() => {
    setRegionReady(true)
  }, [])

  useEffect(() => {
    if (title === null) navigate(HOME, { replace: true })
    else document.title = `${title} · Prismo`
  }, [title])

  // A new route is a new view: move focus to its heading so keyboard and screen-reader users start there.
  useEffect(() => {
    headingRef.current?.focus({ preventScroll: true })
  }, [route])

  if (page === null) return null

  return (
    <div className="dash">
      <a className="skip" href="#dash-main">
        Skip to content
      </a>
      <Sidebar route={route} promoOpen={promoOpen} onDismissPromo={() => setPromoOpen(false)} />
      <div className="dash__body">
        <TopBar member={member} />
        <main className="dash__main" id="dash-main" tabIndex={-1}>
          {page.kind !== 'design' ? (
            <>
              <h1 className="sr-only" ref={headingRef} tabIndex={-1}>
                {page.heading}
              </h1>
              <PageBody kind={page.kind} member={member} slug={page.slug} />
            </>
          ) : (
            <div className="design">
              <h1 className="design__title" ref={headingRef} tabIndex={-1}>
                {page.title}
              </h1>
              <p className="design__body">This screen is still being designed. It will open here when it is ready.</p>
              <a className="design__back" href={href(HOME)}>
                Back to Explore
              </a>
            </div>
          )}
        </main>
      </div>
      <div className="welcome-region" role="status">
        {regionReady && welcome !== null ? <Welcome name={firstName(member.name)} kind={welcome} /> : null}
      </div>
    </div>
  )
}
