import { useEffect, useId, useRef, useState, type CSSProperties, type FormEvent, type KeyboardEvent } from 'react'
import { href } from '../router'
import cardMark from './fno/card-mark.svg'
import { HEALTH_TRACES } from './healthTraces'
import { FUND_HOLDINGS, FUNDS_VALUE, SIP_FUND, type FundHolding } from './investData'
import arrowCircle from './mf/arrow-circle.webp'
import shield from './mf/health-shield.webp'
import mastercardChip from './mf/mastercard-chip.webp'
import { Select, type SelectOption } from './Select'
import { Sparkline } from './Sparkline'
import { UiIcon } from './UiIcon'
import './page.css'
import './invest.css'
import './order.css'
import './imf.css'

function ValueCard() {
  return (
    <div className="mfv">
      <img className="mfv__mark" src={cardMark} alt="" width={33.7} height={27.06} />
      <dl className="mfv__figures">
        {FUNDS_VALUE.figures.map((figure) => (
          <div key={figure.label} className="mfv__figure">
            <dt className="mfv__mono-label">{figure.label}</dt>
            <dd className="mfv__mono">{figure.value}</dd>
          </div>
        ))}
      </dl>
      <p className="mfv__copy">
        <span className="mfv__label">Current Value</span>
        <span className="mfv__value">{FUNDS_VALUE.current}</span>
        <span className="mfv__today">{FUNDS_VALUE.today}</span>
      </p>
    </div>
  )
}

function ProjectedCard() {
  return (
    <div className="mfp">
      <p className="mfp__band">Projected Annual Return</p>
      <p className="mfp__copy">
        <span className="mfv__label">Basis 1Y trend</span>
        <span className="mfp__value">{FUNDS_VALUE.projected}</span>
        <span className="mfp__updated">Last updated {FUNDS_VALUE.updated}</span>
      </p>
      <Sparkline trend="up" size={[205, 101]} className="mfp__spark" />
    </div>
  )
}

interface FundTableProps {
  selected: string
  onSelect: (id: string) => void
}

function FundTable({ selected, onSelect }: FundTableProps) {
  return (
    <div className="mft">
      <table className="mft__table">
        <caption className="sr-only">Your mutual funds</caption>
        <colgroup>
          <col className="mft__col-name" />
          <col className="mft__col-chart" />
          <col className="mft__col-day" />
          <col className="mft__col-money" />
          <col className="mft__col-money" />
          <col className="mft__col-menu" />
        </colgroup>
        <thead>
          <tr>
            <th scope="col" className="mft__title">
              Fund Details
            </th>
            <th scope="col">
              <span className="sr-only">Trend</span>
            </th>
            <th scope="col" className="mft__num">
              Day Change
            </th>
            <th scope="col" className="mft__num">
              Returns
            </th>
            <th scope="col" className="mft__num">
              Current
            </th>
            <th scope="col">
              <span className="sr-only">More</span>
            </th>
          </tr>
        </thead>
        <tbody>
          {FUND_HOLDINGS.map((fund) => (
            <tr key={fund.id} data-selected={fund.id === selected || undefined}>
              <th scope="row">
                <button className="mft__pick" type="button" aria-pressed={fund.id === selected} onClick={() => onSelect(fund.id)}>
                  <span className="mft__name">{fund.name}</span>
                  <span className="mft__sub">
                    XIRR ({fund.xirr})
                    {fund.sip ? (
                      <>
                        <span className="mft__dot" aria-hidden="true" />
                        SIP
                      </>
                    ) : null}
                  </span>
                </button>
              </th>
              <td>
                <Sparkline trend={fund.trend} />
              </td>
              <td className="mft__num">
                <span className="mft__top">{fund.dayPct}</span>
                <span className={`mft__bottom imove--${fund.trend}`}>{fund.dayValue}</span>
              </td>
              <td className="mft__num">
                <span className="mft__top mft__top--big">{fund.returns}</span>
                <span className={`mft__bottom imove--${fund.trend}`}>{fund.returnsPct}</span>
              </td>
              <td className="mft__num">
                <span className="mft__top mft__top--big">{fund.current}</span>
                <span className="mft__bottom mft__bottom--dim">
                  <span className="sr-only">Invested </span>
                  {fund.invested}
                </span>
              </td>
              <td className="mft__menu-cell">
                <a className="mft__menu" href={href(`/mutual-funds/${fund.id}`)} aria-label={`More about ${fund.name}`}>
                  <UiIcon name="dots-vertical" />
                </a>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

function LinkRow({ icon, label, path }: { icon: 'my-sips' | 'import'; label: string; path: string }) {
  return (
    <a className="mfl" href={href(path)}>
      <UiIcon name={icon} />
      <span className="mfl__label">{label}</span>
      <img className="mfl__arrow" src={arrowCircle} alt="" width={40} height={40} />
    </a>
  )
}

/**
 * The health card's light: a bright-blue pulse runs in along every circuit line at one speed, each starting
 * early enough that all of them reach the shield together at 1.25 s; then the shield charges (to 2.45 s).
 */
const PULSE_SPEED = 115
const PULSE_LENGTH = 16
const PULSES_ARRIVE = 1.25
const HEALTH_RUN_MS = 2450
const PULSES = HEALTH_TRACES.map((trace) => ({
  d: trace.d,
  style: {
    '--len': trace.length,
    '--delay': `${(PULSES_ARRIVE - trace.length / PULSE_SPEED).toFixed(3)}s`,
    '--dur': `${((trace.length + PULSE_LENGTH + 4) / PULSE_SPEED).toFixed(3)}s`,
  } as CSSProperties,
}))
/** The charge: the art's own brightness, inside a circle over the inner shield, so the plus lights most. */
const CHARGE_MASK = `url(${shield}), radial-gradient(circle at 50% 45.63%, #000 46px, transparent 70px)`

function HealthCard() {
  // The run plays when the card mounts and again when the pointer or focus arrives, never more than once at
  // a time; each run is under five seconds. A new key remounts the two light layers, restarting their CSS.
  const [run, setRun] = useState(0)
  const started = useRef(0)
  useEffect(() => {
    started.current = performance.now()
  }, [])
  const replay = () => {
    const now = performance.now()
    if (now - started.current < HEALTH_RUN_MS) return
    started.current = now
    setRun((n) => n + 1)
  }
  return (
    <a className="mfh" href={href('/investments/mutual-funds/health')} onPointerEnter={replay} onFocus={replay}>
      <span className="mfh__title">
        <UiIcon name="presentation" />
        Portfolio Health Analysis
      </span>
      <img className="mfh__arrow" src={arrowCircle} alt="" width={40} height={40} />
      <img className="mfh__art" src={shield} alt="" width={324} height={309} decoding="async" />
      <span className="mfh__light" key={run} aria-hidden="true">
        <span className="mfh__art mfh__halo" />
        <svg className="mfh__art mfh__circuit" width={324} height={309} viewBox="0 0 324 309" focusable="false">
          {PULSES.map((pulse) => (
            <path key={pulse.d} d={pulse.d} style={pulse.style} />
          ))}
        </svg>
        <span className="mfh__art mfh__charge" style={{ maskImage: CHARGE_MASK, WebkitMaskImage: CHARGE_MASK }} />
      </span>
    </a>
  )
}

type SipMode = 'monthly' | 'once'

const DAYS: readonly SelectOption<string>[] = Array.from({ length: 28 }, (_, i) => {
  const day = i + 1
  const suffix = day === 1 || day === 21 ? 'st' : day === 2 || day === 22 ? 'nd' : day === 3 || day === 23 ? 'rd' : 'th'
  return { value: String(day), label: `${day}${suffix}` }
})

const PAYMENTS: readonly SelectOption<'card' | 'bank'>[] = [
  { value: 'card', label: '**** *327' },
  { value: 'bank', label: 'Bank account' },
]

function SipPanel({ fund, onClose }: { fund: FundHolding; onClose: () => void }) {
  const [mode, setMode] = useState<SipMode>('monthly')
  const [amount, setAmount] = useState('0.00')
  const [day, setDay] = useState('1')
  const [payment, setPayment] = useState<'card' | 'bank'>('card')
  const [error, setError] = useState('')
  const [status, setStatus] = useState('')
  const id = useId()
  const modes: readonly { id: SipMode; label: string }[] = [
    { id: 'monthly', label: 'Monthly SIP' },
    { id: 'once', label: 'ONE-TIME' },
  ]
  const dayLabel = DAYS.find((d) => d.value === day)?.label ?? '1st'

  const valid = () => {
    const value = Number(amount)
    if (!/^\d+(\.\d+)?$/.test(amount.trim()) || value <= 0) {
      setError('Enter an amount above zero.')
      setStatus('')
      document.getElementById(`${id}-amount`)?.focus()
      return null
    }
    setError('')
    return value
  }

  const start = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const value = valid()
    if (value === null) return
    setStatus(
      mode === 'monthly'
        ? `Demo only, nothing was set up: a $${value.toFixed(2)} SIP into ${fund.name} on the ${dayLabel} of each month.`
        : `Demo only, nothing was bought: $${value.toFixed(2)} of ${fund.name}, once.`,
    )
  }

  const addToCart = () => {
    const value = valid()
    if (value === null) return
    setStatus(`Demo only: $${value.toFixed(2)} of ${fund.name} added to a cart that does not exist yet.`)
  }

  const onTabKey = (event: KeyboardEvent<HTMLButtonElement>) => {
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return
    event.preventDefault()
    const next = mode === 'monthly' ? 'once' : 'monthly'
    setMode(next)
    document.getElementById(`${id}-tab-${next}`)?.focus()
  }

  return (
    <form className="sip" noValidate onSubmit={start}>
      <div className="sip__head">
        <h3 className="sip__name">{fund.name}</h3>
        <button className="order__close sip__close" type="button" aria-label={`Close the ${fund.name} SIP`} onClick={onClose}>
          <UiIcon name="x" size={24} />
        </button>
        <p className="sip__invested">
          Invested
          <span className="sip__dot" aria-hidden="true" />
          <span className="sip__amount">{fund.invested}</span>
        </p>
      </div>
      <div className="sip__tabs" role="tablist" aria-label="How to invest">
        {modes.map((m) => (
          <button
            key={m.id}
            id={`${id}-tab-${m.id}`}
            className="sip__tab"
            type="button"
            role="tab"
            aria-selected={mode === m.id}
            aria-controls={`${id}-panel`}
            tabIndex={mode === m.id ? 0 : -1}
            onClick={() => setMode(m.id)}
            onKeyDown={onTabKey}
          >
            {m.label}
          </button>
        ))}
      </div>
      <div className="sip__fields" role="tabpanel" id={`${id}-panel`} aria-labelledby={`${id}-tab-${mode}`}>
        <div className="sip__row">
          <label className="order__label" htmlFor={`${id}-amount`}>
            {mode === 'monthly' ? 'SIP Amount' : 'Amount'}
          </label>
          <span className="sip__box">
            <UiIcon name="dollar" />
            <input
              id={`${id}-amount`}
              inputMode="decimal"
              autoComplete="off"
              value={amount}
              aria-invalid={error ? true : undefined}
              aria-describedby={error ? `${id}-error` : undefined}
              onChange={(event) => {
                setAmount(event.target.value)
                setError('')
              }}
            />
          </span>
        </div>
        {error ? (
          <p className="order__error sip__error" id={`${id}-error`}>
            {error}
          </p>
        ) : null}
        {mode === 'monthly' ? (
          <div className="sip__row">
            <span className="order__label">Monthly SIP Date</span>
            <Select className="sip__date" variant="field" label="Monthly SIP date" value={day} options={DAYS} onChange={setDay} />
          </div>
        ) : null}
        <div className="sip__pay">
          <div className="order__label-row">
            <span className="order__label">Payment Method</span>
            <UiIcon name="help" />
          </div>
          <Select className="sip__payment" variant="field" label="Payment method" value={payment} options={PAYMENTS} onChange={setPayment} />
          {payment === 'card' ? <img className="sip__card" src={mastercardChip} alt="" width={37} height={27} /> : null}
        </div>
      </div>
      <p className="order__status" role="status">
        {status}
      </p>
      <p className="order__watch sip__note">
        Next monthly SIP installment on {dayLabel} of Feb
        <UiIcon name="help" className="order__watch-icon" />
      </p>
      <div className="sip__buttons">
        <button className="sip__cart" type="button" onClick={addToCart}>
          Add to Cart
          <UiIcon name="cart" />
        </button>
        <button className="sip__start" type="submit">
          {mode === 'monthly' ? 'Start SIP' : 'Invest'}
          <UiIcon name="flash" />
        </button>
      </div>
    </form>
  )
}

/** Investments, Mutual Funds: value and projection, the funds held, SIP links; health and a SIP panel beside. */
export function InvestFunds() {
  const [selected, setSelected] = useState(SIP_FUND)
  const [panelOpen, setPanelOpen] = useState(true)
  const fund = FUND_HOLDINGS.find((f) => f.id === selected) ?? FUND_HOLDINGS[0]
  return (
    <div className="dpage dpage--imf">
      <div className="dpage__main">
        <div className="mf-top">
          <ValueCard />
          <ProjectedCard />
        </div>
        <FundTable
          selected={selected}
          onSelect={(id) => {
            setSelected(id)
            setPanelOpen(true)
          }}
        />
        <LinkRow icon="my-sips" label="My SIPs" path="/investments/mutual-funds/sips" />
        <LinkRow icon="import" label="Import External Funds" path="/investments/mutual-funds/import" />
      </div>
      <div className="dpage__side">
        <HealthCard />
        {panelOpen ? (
          <SipPanel key={fund.id} fund={fund} onClose={() => setPanelOpen(false)} />
        ) : (
          <div className="order order--closed sip--closed">
            <p className="order__empty">Pick a fund in the table to start a SIP.</p>
          </div>
        )}
      </div>
    </div>
  )
}
