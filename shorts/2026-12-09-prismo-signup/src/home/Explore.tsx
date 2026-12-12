import { useId, type ReactNode } from 'react'
import { href } from '../router'
import type { Member } from '../session'
import { PortfolioCard } from '../showcase/PortfolioCard'
import bars from '../showcase/icons/bars.webp'
import pyramid from '../showcase/icons/pyramid.webp'
import stopwatch from '../showcase/icons/stopwatch.webp'
import { BrandMark } from './BrandMark'
import { COMPANIES, formatChange, formatPrice, MOST_TRADED, SECTORS, TOOLS, type Ticker } from './data'
import backtesting from './icons/backtesting.webp'
import calendar from './icons/events.webp'
import ipo from './icons/ipo.webp'
import { MarketTable } from './MarketTable'
import { Sparkline } from './Sparkline'
import { UiIcon, type UiIconName } from './UiIcon'
import { Watchlists } from './Watchlists'

// The rendered 3D icon for each tool: three from the sign-up panel, three made for this page.
const TOOL_ICONS: Record<string, string> = {
  charts: bars,
  events: calendar,
  intraday: stopwatch,
  ipo,
  strategies: pyramid,
  backtesting,
}

interface SectionProps {
  title: string
  more: { label: string; path: string; icon?: UiIconName }
  className: string
  children: ReactNode
}

/** A titled block with its "See more" link, as every block on the Explore pages has. */
export function Section({ title, more, className, children }: SectionProps) {
  const id = useId()
  return (
    <section className={`sec ${className}`} aria-labelledby={id}>
      <div className="sec__head">
        <h2 className="sec__title" id={id}>
          {title}
        </h2>
        <a className={more.icon ? 'sec__more sec__more--icon' : 'sec__more'} href={href(more.path)}>
          {more.icon ? <UiIcon name={more.icon} /> : null}
          {more.label}
          <span className="sr-only">: {title}</span>
        </a>
      </div>
      {children}
    </section>
  )
}

function TradedCard({ ticker }: { ticker: Ticker }) {
  const company = COMPANIES[ticker]
  const trend = company.change < 0 ? 'down' : 'up'
  return (
    <li className={`traded traded--${company.brand ?? 'plain'}`}>
      <a className="traded__link" href={href(`/stocks/${company.symbol}`)}>
        <span className="traded__strip" aria-hidden="true" />
        <span className="traded__head">
          <BrandMark brand={company.brand} symbol={company.symbol} size={32} />
          <span className="traded__name">{company.name}</span>
        </span>
        <span className="traded__quote">
          <span className="traded__symbol">{company.symbol}</span>
          <span className={`traded__change move--${trend}`}>{formatChange(company.change)}</span>
        </span>
        <span className="traded__value">
          <span className="traded__label">Current Value</span>
          <span className="traded__price">{formatPrice(company.price)}</span>
        </span>
        <Sparkline trend={trend} className="traded__spark" />
      </a>
    </li>
  )
}

interface ExploreProps {
  member: Member
}

/** Explore, Stocks: the dashboard's home after signing up. */
export function Explore({ member }: ExploreProps) {
  return (
    <div className="explore">
      <div className="explore__main">
        <Section className="sec--traded" title="Most traded on Prismo" more={{ label: 'See more', path: '/markets' }}>
          <ul className="traded-row">
            {MOST_TRADED.map((ticker) => (
              <TradedCard key={ticker} ticker={ticker} />
            ))}
          </ul>
        </Section>
        <Section className="sec--tools" title="Products & Tools" more={{ label: 'See more', path: '/tools' }}>
          <ul className="tools">
            {TOOLS.map((tool) => (
              <li key={tool.slug}>
                <a className="tool" href={href(`/tools/${tool.slug}`)}>
                  <img className="tool__icon" src={TOOL_ICONS[tool.slug]} alt="" width="72" height="72" decoding="async" draggable={false} />
                  <span className="tool__label">{tool.label}</span>
                </a>
              </li>
            ))}
          </ul>
        </Section>
        <Section className="sec--sectors" title="Top Sectors" more={{ label: 'See more', path: '/markets/sectors' }}>
          <ul className="sectors">
            {SECTORS.map((sector) => (
              <li key={sector.name}>
                <a className="sector" href={href(`/markets/sectors/${sector.name.toLowerCase().replace(/[^a-z]+/g, '-')}`)}>
                  <span className="sector__dot" style={{ background: sector.colour }} aria-hidden="true" />
                  <span className="sector__name">{sector.name}</span>
                  <span className="sector__count">
                    {sector.count}
                    <span className="sr-only"> stocks</span>
                  </span>
                </a>
              </li>
            ))}
          </ul>
        </Section>
        <Section className="sec--cap" title="Top by Market Cap" more={{ label: 'See more', path: '/markets/market-cap' }}>
          <MarketTable />
        </Section>
      </div>
      <div className="explore__side">
        <Section className="sec--invest" title="Your Investments" more={{ label: 'Dashboard', path: '/investments' }}>
          <PortfolioCard className="pcard--dash" name={member.name} handle={member.handle} />
        </Section>
        <Section className="sec--lists" title="All Watchlists" more={{ label: 'View all', path: '/watchlist' }}>
          <Watchlists />
        </Section>
      </div>
    </div>
  )
}
