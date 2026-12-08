import { useEffect, useRef, useState, type ReactElement, type ReactNode } from 'react'
import { PhoneView, type Conductor, type Frame } from './conductor'
import { CHECKING_STEPS, COPY, PAYMENT, PHASES, type PhaseCopy } from './content'
import type { Phase } from './model'

export type Action = NonNullable<PhaseCopy['action']>['does']

interface PhoneProps {
  conductor: Conductor
  /** What this phone shows at a time on the flow clock. */
  frameAt: (t: number) => Frame
  /** Called when the person presses a button. Left out on phones that only play back. */
  onAct?: (action: Action) => void
  /** Something for the right end of the top bar: the demo's outcome picker. */
  aside?: ReactNode
}

/**
 * One phone screen. React draws the markup once; the conductor then moves it every frame by writing
 * styles directly, so nothing here re-renders while the rain falls. Every phase's block is always in
 * the page, stacked in one place, and only the current one can be reached.
 */
export function Phone({ conductor, frameAt, onAct, aside }: PhoneProps): ReactElement {
  const screenRef = useRef<HTMLDivElement>(null)
  const frameRef = useRef(frameAt)
  const [phase, setPhase] = useState<Phase>('review')

  useEffect(() => {
    frameRef.current = frameAt
  }, [frameAt])

  useEffect(() => {
    const screen = screenRef.current
    if (!screen) return
    const view = new PhoneView(screen, conductor.world, (t) => frameRef.current(t), setPhase)
    conductor.add(view)
    return () => {
      conductor.remove(view)
      view.dispose()
    }
  }, [conductor])

  const current = COPY[phase]
  return (
    <div ref={screenRef} className="screen">
      <header className="bar">
        <span className="bar__clock">{PAYMENT.clock}</span>
        <h1 className="bar__title">{PAYMENT.title}</h1>
        <span className="bar__aside">
          {aside ?? (
            <svg className="bar__signal" viewBox="0 0 44 14" aria-hidden="true">
              <rect x="0" y="9" width="3" height="4" rx="1" />
              <rect x="5" y="6.5" width="3" height="6.5" rx="1" />
              <rect x="10" y="4" width="3" height="9" rx="1" />
              <rect x="15" y="1.5" width="3" height="11.5" rx="1" />
              <rect x="24.5" y="2" width="16" height="10" rx="3" fill="none" strokeWidth="1" />
              <rect x="26.5" y="4" width="10" height="6" rx="1.4" />
              <rect x="41.5" y="5.2" width="1.6" height="3.6" rx="0.8" />
            </svg>
          )}
        </span>
      </header>

      <div className="sky">
        <canvas aria-hidden="true" />
      </div>

      <section className="sheet" aria-label="Payment">
        <p className="sum">
          <span className="sum__amount">
            <span className="sum__currency">{PAYMENT.currency}</span>
            {PAYMENT.whole}
            <span className="sum__cents">{PAYMENT.cents}</span>
          </span>
          <span className="sum__to">{PAYMENT.to}</span>
        </p>

        <div className="stack">
          {PHASES.map((name) => {
            const copy = COPY[name]
            return (
              <div key={name} className="block" data-phase={name} inert={name !== phase}>
                <h2 className={`block__heading block__heading--${name}`}>
                  {name === 'paid' && (
                    <svg className="block__tick" viewBox="0 0 24 24" aria-hidden="true">
                      <circle cx="12" cy="12" r="11" />
                      <path data-tick d="M7 12.4l3.4 3.4L17.2 9" pathLength={1} />
                    </svg>
                  )}
                  {copy.heading}
                </h2>
                {name === 'checking' && (
                  <p className="block__steps">
                    {CHECKING_STEPS.map((step) => (
                      <span key={step} data-step>
                        {step}
                      </span>
                    ))}
                  </p>
                )}
                {copy.body && <p className="block__body">{copy.body}</p>}
                {copy.facts.length > 0 && (
                  <dl className="facts">
                    {copy.facts.map(([label, value]) => (
                      <div key={label} className="facts__row">
                        <dt>{label}</dt>
                        <dd>{value}</dd>
                      </div>
                    ))}
                  </dl>
                )}
              </div>
            )
          })}
        </div>

        <div className="actions">
          {PHASES.map((name) => {
            const action = COPY[name].action
            if (!action) return null
            return (
              <button
                key={name}
                type="button"
                className={action.quiet ? 'button button--quiet' : 'button'}
                data-phase={name}
                data-press
                inert={name !== phase}
                onClick={onAct ? () => onAct(action.does) : undefined}
              >
                {action.label}
              </button>
            )
          })}
          <span className="touch" data-touch aria-hidden="true" />
        </div>
      </section>

      <p className="visually-hidden" role="status" aria-live="polite">
        {current.heading}. {current.body}
      </p>
    </div>
  )
}
