import { useCallback, useEffect, useRef, useState, type CSSProperties, type ReactElement, type ReactNode } from 'react'
import { smooth, wrap } from './engine/util'
import { Conductor, type Frame } from './flow/conductor'
import { attempt, momentAt, SHEET, SHEET_LENGTH, TOUR, TOUR_LENGTH, TOUR_TAPS, type Outcome, type Step } from './flow/model'
import { Phone, type Action } from './flow/Phone'

// Three ways to see the flow:
//   (no query)   the app itself: press the buttons
//   ?film=tour   one phone playing the recorded walk-through, for a 2:3 video
//   ?film=sheet  four phones, one state each, for a 4:3 shot
type Mode = 'app' | 'tour' | 'sheet'

declare global {
  interface Window {
    /** Set in the film modes: a recorder stops the clock and asks for exact instants. */
    __flow?: { length: number; seek(t: number): void }
  }
}

const DEVICE_W = 410
const DEVICE_H = 864
const OUTCOMES: readonly (readonly [Outcome, string])[] = [
  ['pays', 'Demo: bank pays'],
  ['timeout', 'Demo: bank times out'],
  ['offline', 'Demo: you go offline'],
]

function readMode(): Mode {
  const film = new URLSearchParams(location.search).get('film')
  if (film === null) return 'app'
  if (film === 'tour' || film === 'sheet') return film
  throw new Error(`?film must be "tour" or "sheet", got "${film}"`)
}

/** How hard the recorded finger is pressing at tour time t. */
function tourPress(t: number): number {
  return TOUR_TAPS.reduce((most, tap) => Math.max(most, smooth(tap - 0.03, tap + 0.07, t) * (1 - smooth(tap + 0.16, tap + 0.36, t))), 0)
}

const tourFrame = (t: number): Frame => {
  const at = wrap(t, TOUR_LENGTH)
  return { moment: momentAt(TOUR, at), press: tourPress(at) }
}

function Device({ children }: { children: ReactNode }): ReactElement {
  return (
    <div className="slot">
      <div className="device">
        <div className="device__screen">{children}</div>
      </div>
    </div>
  )
}

export default function App(): ReactElement {
  const [mode] = useState(readMode)
  const [conductor, setConductor] = useState<Conductor | null>(null)
  const [outcome, setOutcome] = useState<Outcome>('pays')
  const [fit, setFit] = useState(1)
  const stageRef = useRef<HTMLElement>(null)
  const stepsRef = useRef<Step[]>([{ at: -1, phase: 'review' }])

  useEffect(() => {
    const made = new Conductor()
    setConductor(made)
    made.run()
    if (mode !== 'app') window.__flow = { length: mode === 'tour' ? TOUR_LENGTH : SHEET_LENGTH, seek: (t) => made.seek(t) }
    return () => {
      delete window.__flow
      made.dispose()
    }
  }, [mode])

  // The phone is drawn at its real size and scaled to whatever room the stage has.
  useEffect(() => {
    const stage = stageRef.current
    if (!stage) return
    const count = mode === 'sheet' ? SHEET.length : 1
    const measure = (): void => {
      const pad = mode === 'sheet' ? 0.06 : 0.05
      const wide = (stage.clientWidth * (1 - pad * 2)) / (count * DEVICE_W + (count - 1) * 40)
      const tall = (stage.clientHeight * (1 - pad * 2) - (mode === 'sheet' ? 44 : 0)) / DEVICE_H
      setFit(Math.max(0.2, Math.min(wide, tall, 1.15)))
    }
    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(stage)
    return () => observer.disconnect()
  }, [mode])

  // Scaling the phone changes its canvas on screen without changing its layout box, so say so.
  useEffect(() => {
    conductor?.invalidate()
  }, [conductor, fit])

  const liveFrame = useCallback((t: number): Frame => ({ moment: momentAt(stepsRef.current, t), press: 0 }), [])

  const act = (action: Action): void => {
    if (!conductor) return
    const now = conductor.time
    // Whatever was still scheduled is dropped; the press decides what happens from here.
    const kept = stepsRef.current.filter((step) => step.at <= now)
    const next: Step[] = action === 'pay' ? attempt(now, outcome) : action === 'retry' ? attempt(now, 'pays') : [{ at: now, phase: 'review' }]
    stepsRef.current = [...kept, ...next]
  }

  const picker = (
    <label className="demo">
      <span className="visually-hidden">Demo: what happens after you pay</span>
      <select id="demo-outcome" value={outcome} onChange={(event) => setOutcome(event.target.value as Outcome)}>
        {OUTCOMES.map(([value, label]) => (
          <option key={value} value={value}>
            {label}
          </option>
        ))}
      </select>
    </label>
  )

  return (
    <main ref={stageRef} className={`stage stage--${mode}`} style={{ '--fit': fit } as CSSProperties}>
      {conductor && mode === 'app' && (
        <Device>
          <Phone conductor={conductor} frameAt={liveFrame} onAct={act} aside={picker} />
        </Device>
      )}
      {conductor && mode === 'tour' && (
        <Device>
          <Phone conductor={conductor} frameAt={tourFrame} />
        </Device>
      )}
      {conductor &&
        mode === 'sheet' &&
        SHEET.map(({ label, steps }) => (
          <figure key={label} className="state">
            <Device>
              <Phone conductor={conductor} frameAt={(t) => ({ moment: momentAt(steps, wrap(t, SHEET_LENGTH)), press: 0 })} />
            </Device>
            <figcaption>{label}</figcaption>
          </figure>
        ))}
    </main>
  )
}
