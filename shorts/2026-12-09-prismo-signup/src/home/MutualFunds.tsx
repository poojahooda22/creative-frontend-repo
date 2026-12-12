import { useId, type CSSProperties } from 'react'
import { LogoMark } from '../brand/Logo'
import { href } from '../router'
import { Section } from './Explore'
import cardMark from './fno/card-mark.svg'
import { COLLECTIONS, HOUSE_FUNDS, POPULAR_FUNDS, QUICK_ACCESS, slugify, WATCHED_FUNDS, type PopularFund } from './mfData'
import colHighGrowth from './mf/col-high-growth.webp'
import colHighReturn from './mf/col-high-return.webp'
import colLargeCap from './mf/col-large-cap.webp'
import colMidCap from './mf/col-mid-cap.webp'
import colSmallCap from './mf/col-small-cap.webp'
import colTaxSaving from './mf/col-tax-saving.webp'
import gauge from './mf/gauge.webp'
import logoBlackrock from './mf/logo-blackrock.webp'
import logoFidelity from './mf/logo-fidelity.webp'
import logoSchwab from './mf/logo-schwab.webp'
import quickCompare from './mf/quick-compare.webp'
import quickImport from './mf/quick-import.webp'
import quickNfo from './mf/quick-nfo.webp'
import quickSip from './mf/quick-sip-calculator.webp'
import sipArrow from './mf/sip-arrow.webp'
import sipCalendar from './mf/sip-calendar.webp'
import { Sparkline } from './Sparkline'
import './page.css'
import './mf.css'

// Every picture below was cut from the design's own 2x render, so each keeps the drawn shape.
const LOGOS: Record<string, string> = {
  'blackrock-fund': logoBlackrock,
  'schwab-index': logoSchwab,
  'fidelity-total': logoFidelity,
}

const COLLECTION_ART: Record<string, string> = {
  'high-return': colHighReturn,
  'high-growth': colHighGrowth,
  'tax-saving': colTaxSaving,
  'large-cap': colLargeCap,
  'mid-cap': colMidCap,
  'small-cap': colSmallCap,
}

/** Each illustration was cut from a 110 x 90 box centred on its tile, 3.5 px below the tile's top (fno.css .tool--placed). */
const COLLECTION_PLACE = {
  '--art-top': '3.5px',
  '--art-w': '110px',
  '--art-h': '90px',
  '--art-dx': '0px',
  '--label-top': '97.9px',
} as CSSProperties

const QUICK_ICONS: Record<string, string> = {
  nfo: quickNfo,
  import: quickImport,
  compare: quickCompare,
  'sip-calculator': quickSip,
}

/** The fund's line over a dotted baseline; it fades in from the left, as drawn, and spans the card. Decorative. */
function FundLine({ fund }: { fund: PopularFund }) {
  const gradient = `fund-line-${useId().replace(/[^a-zA-Z0-9_-]/g, '')}`
  const d = fund.line.map(([x, y], i) => `${i === 0 ? 'M' : 'L'}${x} ${y}`).join('')
  return (
    <svg
      className={`pfund__line pfund__line--${fund.trend}`}
      width="224"
      height="66"
      viewBox="0 0 224 66"
      preserveAspectRatio="none"
      fill="none"
      aria-hidden="true"
      focusable="false"
    >
      <defs>
        <linearGradient id={gradient} x1="0" y1="0" x2="224" y2="0" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="currentColor" stopOpacity="0" />
          <stop offset="0.45" stopColor="currentColor" stopOpacity="0.55" />
          <stop offset="1" stopColor="currentColor" />
        </linearGradient>
      </defs>
      <path className="pfund__base" d="M7.5 36H220" />
      <path d={d} stroke={`url(#${gradient})`} strokeWidth="1.2" strokeLinejoin="round" strokeLinecap="round" />
    </svg>
  )
}

function PopularFundCard({ fund }: { fund: PopularFund }) {
  return (
    <li>
      <a className="pfund" href={href(`/mutual-funds/${fund.slug}`)} style={{ '--tint': fund.tint } as CSSProperties}>
        <span className="pfund__band" aria-hidden="true" />
        <span className="pfund__logo">
          <img src={LOGOS[fund.slug]} alt="" width={28} height={28} />
        </span>
        <span className="pfund__name">{fund.name}</span>
        <span className="pfund__returns">
          {fund.returns}
          <span className="sr-only"> return</span>
        </span>
        <FundLine fund={fund} />
        <span className="pfund__stats">
          <span className="pfund__stat">
            <span className="pfund__value">{fund.investors}</span>
            <span className="pfund__label">Investors</span>
          </span>
          <span className="pfund__stat">
            <img className="pfund__gauge" src={gauge} alt="" width={36} height={26} />
            <span className="pfund__label">{fund.risk}</span>
          </span>
          <span className="pfund__stat">
            <span className="pfund__value">{fund.term}</span>
            <span className="pfund__label">{fund.termLabel}</span>
          </span>
        </span>
      </a>
    </li>
  )
}

/** The rainbow bars on the investments card: each fades in from the card's foot. */
const BARS = ['red', 'orange', 'green', 'cyan', 'blue'] as const

function FundsCard() {
  return (
    <div className="icard icard--funds">
      <img className="icard__mark" src={cardMark} alt="" width={33.7} height={27.06} />
      <p className="icard__current">
        <span className="icard__current-value">$244,281</span>
        <span className="icard__current-label">Current</span>
      </p>
      <span className="icard__bars" aria-hidden="true">
        {BARS.map((bar) => (
          <span key={bar} className={`icard__bar icard__bar--${bar}`} />
        ))}
      </span>
      <p className="icard__copy">
        <span className="icard__lede">Since last week your assets are grown by</span>
        <span className="icard__value">$ 5,837.45</span>
        <span className="icard__today">+ $563 today</span>
      </p>
    </div>
  )
}

/** Explore, Mutual Funds: popular funds, collections, the house funds and quick tools; investments and watched funds beside. */
export function MutualFunds() {
  return (
    <div className="dpage dpage--emf">
      <div className="dpage__main">
        <Section className="sec--pfunds" title="Popular Funds" more={{ label: 'All mutual funds', path: '/mutual-funds' }}>
          <ul className="pfunds">
            {POPULAR_FUNDS.map((fund) => (
              <PopularFundCard key={fund.slug} fund={fund} />
            ))}
          </ul>
        </Section>
        <Section className="sec--collections" title="Collections" more={{ label: 'See more', path: '/mutual-funds/collections' }}>
          <ul className="tools">
            {COLLECTIONS.map((collection) => (
              <li key={collection.slug}>
                <a className="tool tool--placed" href={href(`/mutual-funds/collections/${collection.slug}`)} style={COLLECTION_PLACE}>
                  <img className="tool__art" src={COLLECTION_ART[collection.slug]} alt="" width={110} height={90} decoding="async" draggable={false} />
                  <span className="tool__label">{collection.label}</span>
                </a>
              </li>
            ))}
          </ul>
        </Section>
        <Section className="sec--hfunds" title="Funds by Prismo" more={{ label: 'See more', path: '/mutual-funds/prismo' }}>
          <ul className="hfunds">
            {HOUSE_FUNDS.map((fund) => (
              <li key={fund.slug}>
                <a className="hfund" href={href(`/mutual-funds/${fund.slug}`)}>
                  <span className="hfund__logo" aria-hidden="true">
                    <LogoMark className="hfund__mark" />
                  </span>
                  <span className="hfund__name">{fund.name}</span>
                  <span className="hfund__label">Total Returns</span>
                  <span className="hfund__returns">
                    {fund.returns} <span className="hfund__period">({fund.period})</span>
                  </span>
                  <Sparkline trend="up" className="hfund__spark" />
                </a>
              </li>
            ))}
          </ul>
        </Section>
        <Section className="sec--quick" title="Quick Access" more={{ label: 'See more', path: '/mutual-funds/tools' }}>
          <ul className="quick">
            {QUICK_ACCESS.map((link) => (
              <li key={link.slug}>
                <a className="quick__link" href={href(`/mutual-funds/${link.slug}`)}>
                  <span className="quick__icon" aria-hidden="true">
                    <span className="mask-icon" style={{ '--icon': `url(${QUICK_ICONS[link.slug]})` } as CSSProperties} />
                  </span>
                  <span className="quick__label">{link.label}</span>
                </a>
              </li>
            ))}
          </ul>
        </Section>
      </div>
      <div className="dpage__side">
        <Section className="sec--finvest" title="Your Investments" more={{ label: 'Dashboard', path: '/investments/mutual-funds' }}>
          <FundsCard />
        </Section>
        <a className="sips" href={href('/investments/mutual-funds/sips')}>
          <span className="mask-icon sips__icon" style={{ '--icon': `url(${sipCalendar})` } as CSSProperties} aria-hidden="true" />
          <span className="sips__label">View &amp; Manage your SIPs</span>
          <img className="sips__arrow" src={sipArrow} alt="" width={32} height={32} />
        </a>
        <Section className="sec--wfunds" title="All Watchlists" more={{ label: 'View all', path: '/watchlist' }}>
          <table className="ftable">
            <caption className="sr-only">
              Watched funds and their five-year returns
            </caption>
            <thead>
              <tr>
                <th scope="col">Fund Name</th>
                <th scope="col" className="ftable__num">
                  5Y Returns
                </th>
              </tr>
            </thead>
            <tbody>
              {WATCHED_FUNDS.map((fund) => (
                <tr key={fund.name}>
                  <th scope="row">
                    <a className="ftable__link" href={href(`/mutual-funds/${slugify(fund.name)}`)}>
                      {fund.name}
                    </a>
                  </th>
                  <td className="ftable__num ftable__returns">{fund.returns}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </Section>
      </div>
    </div>
  )
}
