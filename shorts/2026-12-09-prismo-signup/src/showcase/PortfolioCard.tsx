import { LogoMark } from '../brand/Logo'

// The holographic ribbon on the card's right edge: two slanted bands, measured from the reference
// in card pixels (343 x 200). Each band's colour runs along its length.
function Ribbon() {
  return (
    <svg className="pcard__ribbon" viewBox="0 0 343 200" width="343" height="200" aria-hidden="true" focusable="false">
      <defs>
        <linearGradient id="ribbon-warm" x1="281.6" y1="125" x2="339.3" y2="69.7" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#f26a2b" />
          <stop offset="0.38" stopColor="#f5b43f" />
          <stop offset="0.62" stopColor="#e9e65a" />
          <stop offset="0.82" stopColor="#7fe39a" />
          <stop offset="1" stopColor="#2fe6ee" />
        </linearGradient>
        <linearGradient id="ribbon-cool" x1="305.4" y1="154.6" x2="339.3" y2="117.2" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#6a32f0" />
          <stop offset="0.55" stopColor="#5a52f2" />
          <stop offset="1" stopColor="#3f8ff2" />
        </linearGradient>
      </defs>
      <path d="M281.6 105.3L339.3 49.3V90.1L281.6 144.4Z" fill="url(#ribbon-warm)" />
      <path d="M305.4 135.9L339.3 98.6V135.9L305.4 173.3Z" fill="url(#ribbon-cool)" />
    </svg>
  )
}

interface PortfolioCardProps {
  name: string
  handle: string
  className?: string
}

/** The portfolio card: on the sign-up panel in front of the chart, and on the dashboard. Its numbers are placeholders. */
export function PortfolioCard({ name, handle, className }: PortfolioCardProps) {
  return (
    <div className={className ? `pcard ${className}` : 'pcard'}>
      <div className="pcard__sheen" />
      <LogoMark className="pcard__mark" />
      <div className="pcard__owner">
        <span className="pcard__name">{name}</span>
        <span className="pcard__handle">@{handle}</span>
      </div>
      <div className="pcard__figures">
        <span className="pcard__period">Jan ’24–25</span>
        <span className="pcard__label">Portfolio Value</span>
        <span className="pcard__value">$ 5,837.45</span>
        <span className="pcard__change">+ $563 today</span>
      </div>
      <Ribbon />
    </div>
  )
}
