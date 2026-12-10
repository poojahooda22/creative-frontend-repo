import { useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import { Bell, CalendarBlank, CaretRight, ChatCircleText, DotsThree, Money, Phone, ShareNetwork, Star, User } from '@phosphor-icons/react'
import type { Insets, Phase } from '../map/scene'
import { rupees, TRIP } from './trip'
import carSide from './car-side.webp'

type Heights = Omit<Insets, 'top'>

interface SheetProps {
  phase: Phase
  onChoose: () => void
  onAgain: () => void
  onNote: (text: string) => void
  onHeights: (heights: Heights) => void
}

// The searching sheet is cut off by the screen's bottom edge, as on the rider's screenshot: it
// stands at 61% of the screen and its lower part scrolls.
const SEARCH_SHARE = 517 / 844

function Choose({ onChoose, onNote }: { onChoose: () => void; onNote: (text: string) => void }) {
  return (
    <>
      <h2 className="sheet__title">Choose a trip</h2>
      <hr className="rule rule--top" />
      <div role="radiogroup" aria-label="Ride options">
        <div className="ride" role="radio" aria-checked="true" tabIndex={0}>
          <img className="ride__car" src={carSide} alt="" width={60} height={34} />
          <span className="ride__text">
            <span className="ride__name">
              {TRIP.ride}
              <span className="ride__seats" aria-label={`${TRIP.seats} seats`}>
                <User size={15} weight="fill" aria-hidden="true" />
                {TRIP.seats}
              </span>
            </span>
            <span className="ride__meta">
              {TRIP.arrival} · {TRIP.pickupEta}
            </span>
          </span>
          <span className="ride__fare">{rupees(TRIP.fare)}</span>
        </div>
      </div>
      <hr className="rule" />
      <div className="pay">
        <span className="pay__icon" aria-hidden="true">
          <Money size={20} weight="fill" />
        </span>
        <span className="pay__name">Cash</span>
        <CaretRight size={16} weight="bold" className="pay__more" aria-hidden="true" />
      </div>
      <div className="cta">
        <button type="button" className="cta__main" onClick={onChoose}>
          Choose {TRIP.ride}
        </button>
        <button type="button" className="cta__icon" aria-label="Schedule for later" onClick={() => onNote('Scheduling is not part of this demo.')}>
          <CalendarBlank size={24} weight="regular" aria-hidden="true" />
        </button>
      </div>
    </>
  )
}

function Search({ onNote }: { onNote: (text: string) => void }) {
  const [allowed, setAllowed] = useState(false)
  const [extra, setExtra] = useState<number | null>(null)
  const [confirmed, setConfirmed] = useState<number | null>(null)
  const price = TRIP.fare + (confirmed ?? 0)
  return (
    <>
      <h2 className="sheet__title">Ride requested</h2>
      <p className="sheet__sub">Finding drivers nearby</p>
      <div className="progress" role="progressbar" aria-label="Finding drivers">
        <span className="progress__fill" />
      </div>
      <div className="banner">
        <Bell size={24} weight="regular" className="banner__icon" aria-hidden="true" />
        <p className="banner__text">Get real-time updates via Live activities?</p>
        <button type="button" className="banner__allow" aria-pressed={allowed} onClick={() => setAllowed(true)}>
          {allowed ? 'On' : 'Allow'}
        </button>
      </div>
      <div className="card details">
        <div className="details__text">
          <p className="card__label">{TRIP.ride} details</p>
          <p className="card__title">Meet at the pickup point</p>
          <span className="chip">
            <Money size={14} weight="fill" aria-hidden="true" />
            Cash
          </span>
        </div>
        <button type="button" className="square" aria-label="More ride options" onClick={() => onNote('Ride options are not part of this demo.')}>
          <DotsThree size={24} weight="bold" aria-hidden="true" />
        </button>
      </div>
      <div className="card extra">
        <h3 className="card__title">Add extra to get a faster ride</h3>
        <div className="extra__options" role="group" aria-label="Extra amount">
          {TRIP.extras.map((amount) => (
            <button key={amount} type="button" className="extra__option" aria-pressed={extra === amount} onClick={() => setExtra(extra === amount ? null : amount)}>
              +₹{amount}
            </button>
          ))}
        </div>
        <p className="extra__price">
          <Money size={20} weight="regular" aria-hidden="true" />
          {confirmed ? 'New price:' : 'Current price:'}
          <span>{rupees(price)}</span>
        </p>
        <p className="extra__note">100% of the extra amount goes to your driver.</p>
        <button type="button" className="extra__confirm" disabled={extra === null || extra === confirmed} onClick={() => setConfirmed(extra)}>
          Confirm
        </button>
      </div>
    </>
  )
}

function Found({ onAgain, onNote }: { onAgain: () => void; onNote: (text: string) => void }) {
  const demo = (what: string) => () => onNote(`${what} are not connected in this demo.`)
  return (
    <>
      <h2 className="sheet__title">{TRIP.firstName} is on the way</h2>
      <p className="sheet__sub">
        Arriving in {TRIP.pickupEta} · {TRIP.driverAway} away
      </p>
      <div className="card driver">
        <span className="driver__avatar" aria-hidden="true">
          {TRIP.initials}
        </span>
        <span className="driver__text">
          <span className="driver__name">
            {TRIP.driver}
            <span className="driver__rating">
              <Star size={13} weight="fill" aria-hidden="true" />
              {TRIP.rating}
            </span>
          </span>
          <span className="driver__car">{TRIP.car}</span>
        </span>
        <span className="driver__ids">
          <span className="plate">{TRIP.plate}</span>
          <span className="pin">
            PIN <b>{TRIP.pin}</b>
          </span>
        </span>
      </div>
      <div className="actions">
        <button type="button" className="action" onClick={demo('Calls')}>
          <Phone size={22} weight="regular" aria-hidden="true" />
          Call
        </button>
        <button type="button" className="action" onClick={demo('Messages')}>
          <ChatCircleText size={22} weight="regular" aria-hidden="true" />
          Message
        </button>
        <button type="button" className="action" onClick={demo('Shared trips')}>
          <ShareNetwork size={22} weight="regular" aria-hidden="true" />
          Share trip
        </button>
      </div>
      <button type="button" className="again" onClick={onAgain}>
        Search again
      </button>
    </>
  )
}

/**
 * The bottom sheet. Its three states stay laid out so each one's height is known: the sheet
 * animates its height between them, and the map frames the action in the space above.
 */
export function Sheet({ phase, onChoose, onAgain, onNote, onHeights }: SheetProps) {
  const sheetRef = useRef<HTMLElement>(null)
  const bodies = useRef<Record<Phase, HTMLDivElement | null>>({ choose: null, search: null, found: null })
  const [heights, setHeights] = useState<Heights>({ choose: 330, search: 517, found: 380 })
  const report = useRef(onHeights)
  useLayoutEffect(() => {
    report.current = onHeights
  })

  useLayoutEffect(() => {
    const sheet = sheetRef.current
    const screen = sheet?.parentElement
    if (!sheet || !screen) return
    const measure = () => {
      // The grabber and its 8 px top margin, as .sheet__views' calc(100% - 12px) assumes.
      const chrome = (sheet.querySelector<HTMLElement>('.sheet__grabber')?.offsetHeight ?? 0) + 8
      const height = (p: Phase) => Math.ceil((bodies.current[p]?.offsetHeight ?? 0) + chrome)
      const next = { choose: height('choose'), search: Math.min(height('search'), Math.round(screen.clientHeight * SEARCH_SHARE)), found: height('found') }
      setHeights((prev) => (prev.choose === next.choose && prev.search === next.search && prev.found === next.found ? prev : next))
      report.current(next)
    }
    measure()
    void document.fonts.ready.then(measure)
    const observer = new ResizeObserver(measure)
    observer.observe(screen)
    for (const body of Object.values(bodies.current)) if (body) observer.observe(body)
    return () => observer.disconnect()
  }, [])

  const view = (p: Phase, content: ReactNode) => (
    <div className="sheet__view" data-active={phase === p} inert={phase !== p}>
      <div
        className="sheet__body"
        ref={(el) => {
          bodies.current[p] = el
        }}
      >
        {content}
      </div>
    </div>
  )

  return (
    <section ref={sheetRef} className="sheet" style={{ height: heights[phase] }} aria-label="Ride">
      <div className="sheet__grabber" aria-hidden="true" />
      <div className="sheet__views">
        {view('choose', <Choose onChoose={onChoose} onNote={onNote} />)}
        {view('search', <Search onNote={onNote} />)}
        {view('found', <Found onAgain={onAgain} onNote={onNote} />)}
      </div>
    </section>
  )
}
