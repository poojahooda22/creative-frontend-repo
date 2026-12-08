import type { ReactElement, ReactNode } from 'react'
import './phone.css'

interface PhoneProps {
  className?: string
  /** What the picture of the phone shows, for people who cannot see it. */
  label: string
  children: ReactNode
}

/**
 * A phone seen from the front, drawn in CSS so the app screen inside it stays sharp at any size.
 * Its width comes from `--pw` on the element (set by the scene that places it); everything else
 * follows from that.
 */
export function Phone({ className, label, children }: PhoneProps): ReactElement {
  return (
    <div className={['phone', className].filter(Boolean).join(' ')} role="img" aria-label={label}>
      <div className="phone__glass" aria-hidden="true">
        {children}
      </div>
    </div>
  )
}
