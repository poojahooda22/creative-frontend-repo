import type { ComponentType, CSSProperties, SVGProps } from 'react'
import { LogoMark } from '../brand/Logo'
import { HOME, href } from '../router'
import { BarLineChart, Bookmark, Briefcase02, Star06, Tool02, XClose } from './figmaIcons'
import masterclassFno from './fno/masterclass-fno.webp'
import masterclassPicture from './masterclass.webp'
import masterclassFunds from './mf/masterclass-funds.webp'

interface Link {
  path: string
  label: string
}

interface Section extends Link {
  icon: ComponentType<SVGProps<SVGSVGElement>>
  /** Every route under this prefix belongs to the section. */
  base: string
  /** Other prefixes that open the section on its first page (a stock's page belongs to Explore, Stocks). */
  also?: readonly string[]
  /** Pages listed under the section while it is open. */
  pages?: readonly Link[]
}

export const INVESTMENTS = '/investments/stocks'

const NAV: readonly Section[] = [
  {
    path: HOME,
    label: 'Explore',
    icon: Star06,
    base: '/explore',
    also: ['/stocks'],
    pages: [
      { path: HOME, label: 'Stocks' },
      { path: '/explore/fno', label: 'F&O' },
      { path: '/explore/mutual-funds', label: 'Mutual Funds' },
    ],
  },
  { path: '/watchlist', label: 'Watchlist', icon: Bookmark, base: '/watchlist' },
  {
    path: INVESTMENTS,
    label: 'Investments',
    icon: Briefcase02,
    base: '/investments',
    pages: [
      { path: INVESTMENTS, label: 'Stocks' },
      { path: '/investments/fno', label: 'F&O' },
      { path: '/investments/mutual-funds', label: 'Mutual Funds' },
    ],
  },
  { path: '/markets', label: 'Markets', icon: BarLineChart, base: '/markets' },
  { path: '/tools', label: 'Tools', icon: Tool02, base: '/tools' },
]

/** Whether a route is inside a section: the section's own page or anything under its prefix. */
function within(route: string, base: string): boolean {
  return route === base || route.startsWith(`${base}/`)
}

/** The page a route belongs to in an open section: the deepest listed page the route sits under. */
function activePage(route: string, base: string, pages: readonly Link[]): number {
  let best = -1
  pages.forEach((page, index) => {
    if (within(route, page.path) && (best < 0 || page.path.length > pages[best].path.length)) best = index
  })
  // The section's bare prefix (such as /investments) shows its first page.
  return best < 0 && route === base ? 0 : best
}

// The tree under an open section, from the design's own lines: one stem down from the section's icon
// and a rounded branch to each entry. Branch heights are measured from the stem's top.
const BRANCHES = [21, 59, 98] as const

function branch(y: number): string {
  return `M0.5 0V${y - 5}C0.5 ${y - 2.24} 2.74 ${y} 5.5 ${y}H11.5`
}

function Tree({ active }: { active: number }) {
  return (
    <svg className="side__stem" width="12" height="99" viewBox="0 0 12 99" fill="none" aria-hidden="true" focusable="false">
      {BRANCHES.map((y) => (
        <path key={y} d={branch(y)} stroke="#70707b" />
      ))}
      {active >= 0 ? <path d={branch(BRANCHES[active])} stroke="#8098f9" /> : null}
    </svg>
  )
}

interface Promo {
  title: string
  body: string
  path: string
  /** The photo framed under a play button, or null for the Stocks card's own baked picture. */
  photo: string | null
  /** How far below the frame's middle the photo's middle sits, as each design frames it (px). */
  photoDy: number
}

/** The course card at the foot of the sidebar: Explore's Stocks and F&O pages have their own. */
const PROMOS: Record<'stocks' | 'fno' | 'funds', Promo> = {
  stocks: {
    title: 'Trading Masterclass',
    body: 'Check out our new expert guided program to manage your assets.',
    path: '/learn/masterclass',
    photo: null,
    photoDy: 0,
  },
  fno: {
    title: 'F&O Masterclass',
    body: 'Check out our new expert guided program to manage your positions.',
    path: '/learn/fno-masterclass',
    photo: masterclassFno,
    photoDy: 30.5,
  },
  funds: {
    title: 'Trading Masterclass',
    body: 'Check out our new expert guided program to manage your funds.',
    path: '/learn/masterclass',
    photo: masterclassFunds,
    photoDy: 0,
  },
}

function promoFor(route: string): Promo {
  if (route === HOME) return PROMOS.stocks
  if (route === '/explore/fno') return PROMOS.fno
  return PROMOS.funds
}

/** The design's play button: a frosted disc with the triangle cut out of it. */
function PlayButton() {
  return (
    <span className="promo__play" aria-hidden="true">
      <svg width="48" height="48" viewBox="8 8 48 48" focusable="false">
        <path
          d="M32 56C45.2548 56 56 45.2548 56 32C56 18.7452 45.2548 8 32 8C18.7452 8 8 18.7452 8 32C8 45.2548 18.7452 56 32 56ZM28.25 40.8033L41.75 33.2576C42.75 32.6987 42.75 31.3013 41.75 30.7424L28.25 23.1967C27.25 22.6378 26 23.3365 26 24.4543V39.5457C26 40.6635 27.25 41.3622 28.25 40.8033Z"
          fillRule="evenodd"
          clipRule="evenodd"
          fill="#0c111d"
          fillOpacity="0.3"
        />
      </svg>
    </span>
  )
}

interface SidebarProps {
  route: string
  promoOpen: boolean
  onDismissPromo: () => void
}

/** The left column: the brand, the sections (the current one open on its page) and a course card. */
export function Sidebar({ route, promoOpen, onDismissPromo }: SidebarProps) {
  const promo = promoFor(route)
  return (
    <div className="side">
      <a className="side__brand" href={href(HOME)} aria-label="Prismo home">
        <LogoMark className="side__mark" />
        <span className="side__name" aria-hidden="true">
          Prismo
        </span>
      </a>
      <nav className="side__nav" aria-label="Sections">
        <ul className="side__list">
          {NAV.map(({ path, label, icon: SectionIcon, base, pages, also }) => {
            const borrowed = also?.some((prefix) => within(route, prefix)) ?? false
            const open = within(route, base) || borrowed
            if (!pages) {
              // The section's own page is the current page; a page under it makes it the current section.
              return (
                <li key={path}>
                  <a
                    className="side__item"
                    href={href(path)}
                    data-active={open ? 'true' : undefined}
                    aria-current={route === path ? 'page' : open ? 'true' : undefined}
                  >
                    <SectionIcon className="side__icon" />
                    {label}
                  </a>
                </li>
              )
            }
            const active = borrowed ? 0 : open ? activePage(route, base, pages) : -1
            return (
              <li key={path} className="side__group">
                <a className="side__item" href={href(path)} data-active={open ? 'true' : undefined}>
                  <SectionIcon className="side__icon" />
                  {label}
                </a>
                {open ? (
                  <>
                    <Tree active={active} />
                    <ul className="side__tree">
                      {pages.map((page, index) => (
                        <li key={page.path}>
                          <a className="side__leaf" href={href(page.path)} aria-current={index === active ? 'page' : undefined}>
                            {page.label}
                          </a>
                        </li>
                      ))}
                    </ul>
                  </>
                ) : null}
              </li>
            )
          })}
        </ul>
      </nav>
      {promoOpen ? (
        <aside className="promo" aria-labelledby="promo-title">
          <h2 className="promo__title" id="promo-title">
            {promo.title}
          </h2>
          <button className="promo__close" type="button" aria-label={`Close ${promo.title}`} onClick={onDismissPromo}>
            <XClose />
          </button>
          <p className="promo__body">{promo.body}</p>
          {promo.photo === null ? (
            // The design's own export: picture, rounded corners and play button in one image.
            <img className="promo__picture" src={masterclassPicture} alt="" width={180} height={136} decoding="async" />
          ) : (
            <span className="promo__frame" style={{ '--photo-dy': `${promo.photoDy}px` } as CSSProperties}>
              <img className="promo__photo" src={promo.photo} alt="" width={182} height={241} decoding="async" />
              <PlayButton />
            </span>
          )}
          <div className="promo__actions">
            <button className="promo__dismiss" type="button" onClick={onDismissPromo}>
              Dismiss
            </button>
            <a className="promo__explore" href={href(promo.path)}>
              Explore
            </a>
          </div>
        </aside>
      ) : null}
    </div>
  )
}
