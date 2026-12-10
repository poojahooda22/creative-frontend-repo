import type { ReactElement } from 'react'
import { BRAND, NAV } from '../content.ts'
import { BrandMark } from './marks.tsx'
import { RollLabel } from './RollLabel.tsx'

interface NavProps {
  /** Dark scenes get the light version. */
  tone: 'light' | 'dark'
  /** Every scene carries the bar in its own colours so the curtain uncovers the right one. Only
   *  the first is announced and reachable by keyboard; the rest are copies for the eye. */
  primary?: boolean
  className?: string
  onWaitlist: () => void
}

export function Nav({ tone, primary = false, className, onWaitlist }: NavProps): ReactElement {
  return (
    <header className={['nav', `nav--${tone}`, className].filter(Boolean).join(' ')} aria-hidden={primary ? undefined : true}>
      <span className="nav__brand">
        <BrandMark className="nav__mark" />
        {BRAND}
      </span>
      <button className="nav__button roll" type="button" tabIndex={primary ? undefined : -1} onClick={onWaitlist}>
        <RollLabel text={NAV.waitlist} />
      </button>
    </header>
  )
}
