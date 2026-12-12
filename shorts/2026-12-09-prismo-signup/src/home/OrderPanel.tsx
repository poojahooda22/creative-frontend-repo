import { useEffect, useId, useRef, useState, type FormEvent, type KeyboardEvent } from 'react'
import { href } from '../router'
import settings02 from './fno/settings-02-16.svg'
import type { OrderStock } from './investData'
import { Select, type SelectOption } from './Select'
import { UiIcon } from './UiIcon'
import './order.css'

type Side = 'buy' | 'sell'
type Product = 'delivery' | 'mtf' | 'intraday'
type Exchange = 'BSE' | 'NSE'
type OrderType = 'limit' | 'market'
type Validity = 'GTC' | 'DAY' | 'IOC'

const SIDES: readonly { id: Side; label: string }[] = [
  { id: 'buy', label: 'Buy' },
  { id: 'sell', label: 'Sell' },
]

const PRODUCTS: readonly { id: Product; label: string }[] = [
  { id: 'delivery', label: 'Delivery' },
  { id: 'mtf', label: 'MTF' },
  { id: 'intraday', label: 'Intraday' },
]

const EXCHANGES: readonly SelectOption<Exchange>[] = [
  { value: 'BSE', label: 'BSE' },
  { value: 'NSE', label: 'NSE' },
]

const ORDER_TYPES: readonly SelectOption<OrderType>[] = [
  { value: 'limit', label: 'Limit' },
  { value: 'market', label: 'Market' },
]

const VALIDITIES: readonly SelectOption<Validity>[] = [
  { value: 'GTC', label: 'GTC' },
  { value: 'DAY', label: 'Day' },
  { value: 'IOC', label: 'IOC' },
]

const VALIDITY_HELP: Record<Validity, string> = {
  GTC: 'Good till cancelled: the order stays open until it fills or you cancel it.',
  DAY: 'Day: the order is cancelled at the close if it has not filled.',
  IOC: 'Immediate or cancel: whatever cannot fill at once is cancelled.',
}

/** A positive number typed by a person: digits with at most one decimal point. */
function amount(text: string): number | null {
  if (!/^\d+(\.\d+)?$/.test(text.trim())) return null
  const value = Number(text)
  return value > 0 ? value : null
}

interface OrderPanelProps {
  stock: OrderStock
  /** Quantity and price on one line each and no validity field, as the watchlist draws it. */
  compact?: boolean
  /** A page's own look for the panel (the stock page's is shorter, with a cooler buy button). */
  className?: string
}

/** The buy/sell panel beside the holdings, the watchlist and a stock's page. A demo: it never sends an order. */
export function OrderPanel({ stock, compact = false, className }: OrderPanelProps) {
  const [open, setOpen] = useState(true)
  const [side, setSide] = useState<Side>('buy')
  const [product, setProduct] = useState<Product>('delivery')
  const [exchange, setExchange] = useState<Exchange>('BSE')
  const [qty, setQty] = useState('4.00')
  const [orderType, setOrderType] = useState<OrderType>('limit')
  const [price, setPrice] = useState('260')
  const [validity, setValidity] = useState<Validity>('GTC')
  const [errors, setErrors] = useState<{ qty?: string; price?: string }>({})
  const [status, setStatus] = useState('')
  const [helpOpen, setHelpOpen] = useState(false)
  const id = useId()
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([])
  const qtyRef = useRef<HTMLInputElement>(null)
  const priceRef = useRef<HTMLInputElement>(null)
  const reopenRef = useRef<HTMLButtonElement>(null)
  const nameRef = useRef<HTMLHeadingElement>(null)
  // Closing or reopening swaps what is on screen; focus follows once the new part has rendered.
  const moved = useRef(false)

  useEffect(() => {
    if (!moved.current) return
    moved.current = false
    if (open) nameRef.current?.focus()
    else reopenRef.current?.focus()
  }, [open])

  const toggle = (next: boolean) => {
    moved.current = true
    setOpen(next)
  }

  const step = (delta: number) => {
    const current = amount(qty) ?? 0
    const next = Math.max(1, Math.round(current + delta))
    setQty(next.toFixed(2))
    setErrors((e) => ({ ...e, qty: undefined }))
  }

  const onTabKey = (event: KeyboardEvent<HTMLButtonElement>, index: number) => {
    const delta = event.key === 'ArrowRight' ? 1 : event.key === 'ArrowLeft' ? -1 : 0
    if (delta === 0) return
    event.preventDefault()
    const next = (index + delta + SIDES.length) % SIDES.length
    setSide(SIDES[next].id)
    tabRefs.current[next]?.focus()
  }

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const q = amount(qty)
    const p = orderType === 'market' ? 0 : amount(price)
    const next = {
      qty: q === null ? 'Enter a quantity above zero.' : undefined,
      price: p === null ? 'Enter a price above zero.' : undefined,
    }
    setErrors(next)
    if (next.qty) {
      setStatus('')
      qtyRef.current?.focus()
      return
    }
    if (next.price) {
      setStatus('')
      priceRef.current?.focus()
      return
    }
    const at = orderType === 'market' ? 'at market' : `limit $${p}`
    setStatus(`Demo only, nothing was sent: ${side} ${q} ${stock.ticker} on ${exchange}, ${product}, ${at}, ${validity}.`)
  }

  if (!open) {
    return (
      <div className="order order--closed">
        <p className="order__empty">The order panel is closed.</p>
        <button
          ref={reopenRef}
          className="order__reopen"
          type="button"
          onClick={() => toggle(true)}
        >
          New order for {stock.name}
        </button>
      </div>
    )
  }

  const qtyError = `${id}-qty-error`
  const priceError = `${id}-price-error`
  const helpId = `${id}-validity-help`

  const qtyInput = (
    <input
      ref={qtyRef}
      id={`${id}-qty`}
      name="quantity"
      inputMode="decimal"
      autoComplete="off"
      value={qty}
      aria-invalid={errors.qty ? true : undefined}
      aria-describedby={errors.qty ? qtyError : undefined}
      onChange={(event) => {
        setQty(event.target.value)
        setErrors((e) => ({ ...e, qty: undefined }))
      }}
    />
  )
  const minusButton = (
    <button className="order__step" type="button" aria-label="One fewer" onClick={() => step(-1)}>
      <UiIcon name="minus" />
    </button>
  )
  const plusButton = (
    <button className="order__step" type="button" aria-label="One more" onClick={() => step(1)}>
      <UiIcon name="plus" />
    </button>
  )
  const priceInput = (
    <input
      ref={priceRef}
      id={`${id}-price`}
      name="price"
      inputMode="decimal"
      autoComplete="off"
      value={orderType === 'market' ? 'Market' : price}
      disabled={orderType === 'market'}
      aria-invalid={errors.price ? true : undefined}
      aria-describedby={errors.price ? priceError : undefined}
      onChange={(event) => {
        setPrice(event.target.value)
        setErrors((e) => ({ ...e, price: undefined }))
      }}
    />
  )
  const qtyErrorText = errors.qty ? (
    <p className="order__error" id={qtyError}>
      {errors.qty}
    </p>
  ) : null
  const priceErrorText = errors.price ? (
    <p className="order__error" id={priceError}>
      {errors.price}
    </p>
  ) : null

  return (
    <form className={['order', compact ? 'order--compact' : null, className].filter(Boolean).join(' ')} noValidate onSubmit={submit}>
      <div className="order__head">
        <h3 className="order__name" ref={nameRef} tabIndex={-1}>
          {stock.name}
        </h3>
        <button
          className="order__close"
          type="button"
          aria-label={`Close the ${stock.name} order`}
          onClick={() => toggle(false)}
        >
          <UiIcon name="x" />
        </button>
        <p className="order__quote">
          NSE {stock.nse}
          {stock.bse ? (
            <>
              <span className="order__dot" aria-hidden="true" />
              BSE {stock.bse} ({stock.change})
            </>
          ) : (
            ` (${stock.change})`
          )}
        </p>
      </div>
      <div className="order__tabs" role="tablist" aria-label="Order side">
        {SIDES.map((s, index) => (
          <button
            key={s.id}
            ref={(node) => {
              tabRefs.current[index] = node
            }}
            className="order__tab"
            type="button"
            role="tab"
            id={`${id}-tab-${s.id}`}
            aria-selected={side === s.id}
            aria-controls={`${id}-panel`}
            tabIndex={side === s.id ? 0 : -1}
            onClick={() => setSide(s.id)}
            onKeyDown={(event) => onTabKey(event, index)}
          >
            {s.label}
          </button>
        ))}
      </div>
      <div className="order__panel" role="tabpanel" id={`${id}-panel`} aria-labelledby={`${id}-tab-${side}`}>
        <fieldset className="order__products">
          <legend className="sr-only">Product</legend>
          {PRODUCTS.map((p) => (
            <label key={p.id} className="order__chip" data-checked={product === p.id || undefined}>
              <input className="sr-only" type="radio" name={`${id}-product`} value={p.id} checked={product === p.id} onChange={() => setProduct(p.id)} />
              {p.label}
            </label>
          ))}
          <a className="order__chip order__chip--icon" href={href('/settings')} aria-label="Order settings">
            <img src={settings02} alt="" width={16} height={16} />
          </a>
        </fieldset>
        {compact ? (
          <>
            <div className="order__inline">
              <label className="order__label" htmlFor={`${id}-qty`}>
                Qty.
              </label>
              <Select variant="plain" label="Exchange" value={exchange} options={EXCHANGES} onChange={setExchange} />
              <div className="order__input order__input--stepper">
                {minusButton}
                {qtyInput}
                {plusButton}
              </div>
            </div>
            {qtyErrorText}
            <div className="order__inline">
              <label className="order__label" htmlFor={`${id}-price`}>
                Price
              </label>
              <Select variant="plain" label="Order type" value={orderType} options={ORDER_TYPES} onChange={setOrderType} />
              <div className="order__input order__input--center">{priceInput}</div>
            </div>
            {priceErrorText}
          </>
        ) : (
          <>
            <div className="order__field">
              <div className="order__label-row">
                <label className="order__label" htmlFor={`${id}-qty`}>
                  Quantity
                </label>
                <Select variant="plain" label="Exchange" value={exchange} options={EXCHANGES} onChange={setExchange} />
              </div>
              <div className="order__input">
                {qtyInput}
                {minusButton}
                {plusButton}
              </div>
              {qtyErrorText}
            </div>
            <div className="order__field">
              <div className="order__label-row">
                <label className="order__label" htmlFor={`${id}-price`}>
                  Price
                </label>
                <Select variant="plain" label="Order type" value={orderType} options={ORDER_TYPES} onChange={setOrderType} />
              </div>
              <div className="order__input">{priceInput}</div>
              {priceErrorText}
            </div>
          </>
        )}
        {compact ? null : (
        <div className="order__field">
            <div className="order__label-row">
              <span className="order__label" id={`${id}-validity-label`}>
                Order Validity
              </span>
              <button
                className="order__help"
                type="button"
                aria-label="What order validity means"
                aria-expanded={helpOpen}
                aria-controls={helpId}
                onClick={() => setHelpOpen(!helpOpen)}
                onKeyDown={(event) => {
                  if (event.key === 'Escape') setHelpOpen(false)
                }}
                onBlur={() => setHelpOpen(false)}
              >
                <UiIcon name="help" />
              </button>
              <p className="order__tip" id={helpId} hidden={!helpOpen}>
                {VALIDITY_HELP[validity]}
              </p>
            </div>
            <Select variant="field" label="Order validity" value={validity} options={VALIDITIES} onChange={setValidity} />
          </div>
        )}
      </div>
      <p className="order__status" role="status">
        {status}
      </p>
      <p className="order__watch">
        Stock is under watch by exchange
        <UiIcon name="help" className="order__watch-icon" />
      </p>
      <button className={`order__submit order__submit--${side}`} type="submit">
        {side === 'buy' ? 'BUY' : 'SELL'}
        <UiIcon name="flash-20" />
      </button>
    </form>
  )
}
