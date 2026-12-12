import { useState } from 'react'
import { href } from '../router'
import { BrandMark, type BrandId } from './BrandMark'
import { Section } from './Explore'
import barLineChart from './fno/bar-line-chart-16.svg'
import link03 from './fno/link-03-16.svg'
import { Sparkline } from './Sparkline'
import calendars from './tools/calendars.webp'
import newsFlow from './tools/news-flow.webp'
import options from './tools/options.webp'
import peerChf from './tools/peer-3.webp'
import peerEur from './tools/peer-0.webp'
import peerGbp from './tools/peer-2.webp'
import peerJpy from './tools/peer-1.webp'
import play from './tools/play.webp'
import screeners from './tools/screeners.webp'
import supercharts from './tools/supercharts.webp'
import tutorial0 from './tools/tutorial-0.webp'
import tutorial1 from './tools/tutorial-1.webp'
import fxCny from './markets/fx-cny.webp'
import { UiIcon } from './UiIcon'
import './page.css'
import './tools.css'

// Tools: demo data copied from the design's "tools" frame.

const TOOLS = [
  { slug: 'screeners', label: 'Screeners', body: 'Find anything with a simple scan.', art: screeners },
  { slug: 'supercharts', label: 'Supercharts', body: 'One terminal to rule them all.', art: supercharts },
  { slug: 'calendars', label: 'Calendars', body: 'Explore the worlds financial events.', art: calendars },
  { slug: 'news-flow', label: 'News Flow', body: 'What’s happening, right now!', art: newsFlow },
  { slug: 'options', label: 'Options', body: 'Build your best strategy', art: options },
] as const

interface Coin {
  ticker: string
  brand: BrandId
  invested: string
  current: string
  trend: 'up' | 'down'
}

const COINS: readonly Coin[] = [
  { ticker: 'TSLA', brand: 'tesla', invested: '$387', current: '$9343', trend: 'up' },
  { ticker: 'AMD', brand: 'amd', invested: '$660', current: '$3603', trend: 'down' },
  { ticker: 'SKYLINE', brand: 'skyline', invested: '$387', current: '$9343', trend: 'up' },
  { ticker: 'NVDA', brand: 'nvidia', invested: '$387', current: '$9343', trend: 'up' },
]

interface Tutorial {
  slug: string
  by: string
  title: string
  tags: readonly string[]
  art: string
}

/** The design cuts the third tutorial off at the frame's foot, so it reuses the first one's people. */
const TUTORIALS: readonly Tutorial[] = [
  { slug: 'ai-revolution-in-fintech', by: 'Ethan R & 3 others', title: 'The AI Revolution in Fintech: Smarter, Faster, Riskier?', tags: ['AI', 'MachineLearning', 'FinancialTech'], art: tutorial0 },
  { slug: 'dark-side-of-fintech', by: 'Jordan M & 3 others', title: 'The Dark Side of Fintech: Unmasking Hidden Risks', tags: ['Fintech', 'DigitalBanking', 'CryptoRegulations'], art: tutorial1 },
  { slug: 'decoding-defi', by: 'Sophia L & 3 others', title: 'Decoding DeFi: The Future of Decentralized Finance', tags: ['DeFi', 'Crypto', 'Blockchain'], art: tutorial0 },
]

interface Peer {
  pair: string
  flag: string
  /** Where the price sits in its 52-week range, 0 to 1, as the design marks it. */
  range: number
}

const PEERS: readonly Peer[] = [
  { pair: 'EUR to USD', flag: peerEur, range: 0.71 },
  { pair: 'JPY to USD', flag: peerJpy, range: 0.29 },
  { pair: 'GBP to USD', flag: peerGbp, range: 0.51 },
  { pair: 'CHF to USD', flag: peerChf, range: 0.72 },
  { pair: 'CNY to USD', flag: fxCny, range: 0.29 },
]

function CardFoot({ path, onRefresh }: { path: string; onRefresh: () => void }) {
  return (
    <div className="tcard__foot">
      <button className="tcard__refresh" type="button" onClick={onRefresh}>
        Refresh
        <UiIcon name="refresh" />
      </button>
      <span className="tcard__tools">
        <a href={href('/tools/charts')} aria-label="Charts">
          <img src={barLineChart} alt="" width={16} height={16} />
        </a>
        <a href={href(path)} aria-label="Link to this tool">
          <img src={link03} alt="" width={16} height={16} />
        </a>
        <a href={href(path)} aria-label="Open">
          <UiIcon name="arrow-up-right" />
        </a>
      </span>
    </div>
  )
}

function Range({ low, high, at, label }: { low: string; high: string; at: number; label: string }) {
  return (
    <div className="erange">
      <div className="erange__labels" aria-hidden="true">
        <span>{label === 'Today' ? 'Today’s Low' : '52W Low'}</span>
        <span>{label === 'Today' ? 'Today’s High' : '52W High'}</span>
      </div>
      <div className="erange__track" role="img" aria-label={`${label}: from ${low} to ${high}, the price ${Math.round(at * 100)}% of the way up`}>
        <span className="erange__mark" style={{ left: `${at * 100}%` }} />
      </div>
      <div className="erange__values" aria-hidden="true">
        <span>{low}</span>
        <span>{high}</span>
      </div>
    </div>
  )
}

type PeerSort = 'none' | 'asc' | 'desc'

/** Tools: the tool shelf, a coin screener and earning ranges, tutorials, and a peer comparison. */
export function ToolsPage() {
  const [refreshed, setRefreshed] = useState('')
  const [saved, setSaved] = useState<ReadonlySet<string>>(new Set())
  const [sort, setSort] = useState<PeerSort>('none')
  const peers = sort === 'none' ? PEERS : [...PEERS].sort((a, b) => (sort === 'asc' ? a.range - b.range : b.range - a.range))
  const refresh = (what: string) => setRefreshed(`${what} is demo data; there is nothing newer to load.`)

  return (
    <div className="dpage dpage--tools">
      <div className="dpage__top">
        <Section className="sec--shelf" title="Tools" more={{ label: 'View all', path: '/tools/all' }}>
          <ul className="shelf hscroll">
            {TOOLS.map((tool) => (
              <li key={tool.slug}>
                <a className="shelf__card" href={href(`/tools/${tool.slug}`)}>
                  <span className="shelf__label">{tool.label}</span>
                  <span className="shelf__body">{tool.body}</span>
                  <img className="shelf__art" src={tool.art} alt="" width={104} height={104} decoding="async" draggable={false} />
                  <UiIcon name="arrow-right" className="shelf__arrow" />
                </a>
              </li>
            ))}
          </ul>
        </Section>
      </div>
      <div className="dpage__main">
        <div className="tools-pair">
          <Section className="sec--coins" title="Crypto Coin Screener" more={{ label: 'View', path: '/tools/crypto-screener' }}>
            <div className="tcard">
              <table className="coins">
                <caption className="sr-only">Crypto coin screener</caption>
                <thead>
                  <tr>
                    <th scope="col">
                      Company <UiIcon name="chevron-selector" />
                    </th>
                    <th scope="col">
                      <span className="sr-only">Trend</span>
                    </th>
                    <th scope="col" className="coins__num">
                      Invested
                    </th>
                    <th scope="col" className="coins__num">
                      Current
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {COINS.map((coin) => (
                    <tr key={coin.ticker}>
                      <th scope="row">
                        <span className="coins__name">
                          <BrandMark brand={coin.brand} symbol={coin.ticker} size={28} />
                          {coin.ticker}
                        </span>
                      </th>
                      <td>
                        <Sparkline trend={coin.trend} />
                      </td>
                      <td className="coins__num">{coin.invested}</td>
                      <td className={`coins__num imove--${coin.trend}`}>{coin.current}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <CardFoot path="/tools/crypto-screener" onRefresh={() => refresh('The screener')} />
            </div>
          </Section>
          <Section className="sec--earn" title="Earning Calculator" more={{ label: 'View', path: '/tools/earning-calculator' }}>
            <div className="tcard">
              <p className="earn__head">
                <span className="earn__name">
                  <BrandMark brand="nvidia" symbol="NVDA" size={20} />
                  NVDA
                </span>
                <span className="earn__quote">
                  $21.42{' '}
                  <span className="imove--down">
                    <svg width="8" height="7" viewBox="0 0 8 7" aria-hidden="true" focusable="false">
                      <path d="M4 7L0 0H8Z" fill="currentColor" />
                    </svg>
                    <span className="sr-only">down </span>
                    13%
                  </span>
                </span>
              </p>
              <Range label="Today" low="1,423.24" high="1,454.35" at={0.18} />
              <Range label="Over 52 weeks" low="1,223.24" high="1,754.35" at={0.66} />
              <CardFoot path="/tools/earning-calculator" onRefresh={() => refresh('The calculator')} />
            </div>
          </Section>
        </div>
        <p className="tools-note" role="status">
          {refreshed}
        </p>
        <Section className="sec--peers" title="Peer Comparison" more={{ label: 'View', path: '/tools/peer-comparison' }}>
          <div className="tcard tcard--peers">
            <table className="peers">
              <caption className="sr-only">Peer comparison of currencies against the US dollar</caption>
              <thead>
                <tr>
                  <th scope="col">Company</th>
                  <th scope="col" aria-sort={sort === 'none' ? undefined : sort === 'asc' ? 'ascending' : 'descending'}>
                    <button className="peers__sort" type="button" onClick={() => setSort(sort === 'asc' ? 'desc' : 'asc')}>
                      52 Week
                      <UiIcon name="sort-strike" />
                    </button>
                  </th>
                  <th scope="col" className="peers__center">
                    Market Price
                  </th>
                  <th scope="col" className="peers__center">
                    P/E Ratio <UiIcon name="sort-strike" />
                  </th>
                  <th scope="col">
                    <span className="sr-only">Save</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {peers.map((peer) => (
                  <tr key={peer.pair}>
                    <th scope="row">
                      <span className="peers__pair">
                        <img src={peer.flag} alt="" width={57} height={38} />
                        {peer.pair}
                      </span>
                    </th>
                    <td>
                      <span className="peers__bar" role="img" aria-label={`${Math.round(peer.range * 100)}% of its 52-week range`}>
                        <span className="peers__mark" style={{ left: `${peer.range * 100}%` }} />
                      </span>
                    </td>
                    <td className="peers__center">
                      882.56
                      <span className="peers__move imove--down">(-0.34%)</span>
                    </td>
                    <td className="peers__center">12.56</td>
                    <td>
                      <button
                        className="peers__save"
                        type="button"
                        aria-pressed={saved.has(peer.pair)}
                        aria-label={`Save ${peer.pair}`}
                        onClick={() => {
                          const next = new Set(saved)
                          if (next.has(peer.pair)) next.delete(peer.pair)
                          else next.add(peer.pair)
                          setSaved(next)
                        }}
                      >
                        <UiIcon name="bookmark" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Section>
      </div>
      <div className="dpage__side">
        <Section className="sec--tutorials" title="Tutorials" more={{ label: 'View all', path: '/learn/tutorials' }}>
          <ul className="tutorials">
            {TUTORIALS.map((t) => (
              <li key={t.slug} className="tutorial">
                <p className="tutorial__by">
                  <UiIcon name="mic" />
                  {t.by}
                </p>
                <h3 className="tutorial__title">
                  <a href={href(`/learn/tutorials/${t.slug}`)}>{t.title}</a>
                </h3>
                <p className="tutorial__tags">{t.tags.map((tag) => `#${tag}`).join(' ')}</p>
                <img className="tutorial__people" src={t.art} alt="" width={260} height={52} decoding="async" />
                <a className="tutorial__play" href={href(`/learn/tutorials/${t.slug}`)} aria-label={`Play ${t.title}`}>
                  <img src={play} alt="" width={54} height={52} />
                </a>
              </li>
            ))}
          </ul>
        </Section>
      </div>
    </div>
  )
}
