// The flight card: confirm check-in (a), then the boarding pass (b). Names, times and seats are mock data.
import { Barcode, CheckBadge, DotText } from '../ui/DotMatrix'
import { PlaneIcon } from '../ui/PlaneIcon'

export function FlightA() {
  return (
    <div className="flight">
      <PlaneIcon className="flight__plane" data-ghost="art" />
      <p className="flight__route" data-ghost="text">
        Flight 418 · Bengaluru to Tokyo
      </p>
      <p className="time">
        <DotText text="06:55" data-ghost="art" />
        <span className="time__word" data-ghost="text">
          departs
        </span>
      </p>
      <dl className="panel rows">
        <div className="row">
          <dt data-ghost="text">Passenger</dt>
          <dd data-ghost="text">Kavya Rao</dd>
        </div>
        <div className="row">
          <dt data-ghost="text">Seat</dt>
          <dd data-ghost="text">22F · Window</dd>
        </div>
        <div className="row">
          <dt data-ghost="text">Bags</dt>
          <dd data-ghost="text">1 cabin · 2 checked</dd>
        </div>
      </dl>
      <button type="button" className="pill pill--light flight__action" data-wave-button>
        Confirm check-in
      </button>
    </div>
  )
}

export function FlightB() {
  return (
    <div className="flight">
      <CheckBadge className="flight__icon" data-ghost="art" />
      <p className="flight__route" data-ghost="text">
        Boarding pass · Kavya Rao
      </p>
      <p className="time">
        <DotText text="06:10" data-ghost="art" />
        <span className="time__word" data-ghost="text">
          boarding
        </span>
      </p>
      <div className="panel pass">
        <dl className="pass__grid">
          <div>
            <dt data-ghost="text">Gate</dt>
            <dd data-ghost="text">C7</dd>
          </div>
          <div>
            <dt data-ghost="text">Seat</dt>
            <dd data-ghost="text">22F</dd>
          </div>
          <div>
            <dt data-ghost="text">Group</dt>
            <dd data-ghost="text">2</dd>
          </div>
        </dl>
        <Barcode className="pass__code" data-ghost="art" />
      </div>
      <button type="button" className="pill pill--dark flight__action flight__action--wide" data-wave-button>
        Add to Wallet
      </button>
    </div>
  )
}
