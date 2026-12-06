import { useEffect, useId, useRef, useState } from 'react'
import type { FormEvent, ReactElement } from 'react'
import capsuleLeft from '../assets/clay/capsule-left.webp'
import capsuleRight from '../assets/clay/capsule-right.webp'
import hangingCards from '../assets/hero/hang.webp'
import { MAIL } from '../content.ts'
import { Scene } from '../story/Scene.tsx'
import type { SceneFlags } from '../story/useStory.ts'
import type { Pace } from '../story/timing.ts'
import { Asterisk } from '../ui/marks.tsx'
import { Nav } from '../ui/Nav.tsx'
import { RollLabel } from '../ui/RollLabel.tsx'
import '../styles/mail.css'

/** Milliseconds between the letters of the address the page types as a hint. */
const TYPE_EVERY = 70

type Result = 'idle' | 'done' | 'invalid'

interface MailProps {
  flags: SceneFlags
  /** Reduced motion: no typed hint. */
  still: boolean
  pace: Pace
  onWaitlist: () => void
}

/** Scene five: the sign-up. A real form; the typed address is only a hint laid over an empty field. */
export function Mail({ flags, still, pace, onWaitlist }: MailProps): ReactElement {
  const { on } = flags
  const fieldId = useId()
  const statusId = useId()
  const inputRef = useRef<HTMLInputElement>(null)
  const [value, setValue] = useState('')
  const [hint, setHint] = useState('')
  const [touched, setTouched] = useState(false)
  const [result, setResult] = useState<Result>('idle')

  // The hint: after a pause the example address is typed over the empty field, letter by letter.
  // It stops for good the moment the visitor uses the field.
  useEffect(() => {
    if (!on || still || touched) {
      setHint('')
      return
    }
    let typed = 0
    let timer = window.setTimeout(function type() {
      typed += 1
      setHint(MAIL.demo.slice(0, typed))
      if (typed < MAIL.demo.length) timer = window.setTimeout(type, TYPE_EVERY)
    }, pace.typeAfter)
    return () => window.clearTimeout(timer)
  }, [on, still, touched, pace])

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const field = inputRef.current
    if (!field) return
    if (field.value.trim() === '' || !field.checkValidity()) {
      setResult('invalid')
      field.focus()
      return
    }
    // A study, not a product: there is no list to join, so the address goes nowhere.
    setResult('done')
  }

  const showHint = hint !== '' && value === ''
  return (
    <Scene name="mail" label="Join the waitlist" flags={flags}>
      <div className="mail__ground" />
      <Nav tone="light" onWaitlist={onWaitlist} />
      <img className="mail__cards" src={hangingCards} alt="" decoding="async" />
      <span className="mail__capsule mail__capsule--right">
        <img src={capsuleRight} alt="" decoding="async" />
      </span>
      <span className="mail__capsule mail__capsule--left">
        <img src={capsuleLeft} alt="" decoding="async" />
      </span>
      <div className="sheet">
        <h2 className="mail__words">
          <span>{MAIL.small}</span>
          <span className="is-strong">{MAIL.big}</span>
        </h2>
        <form className="mail__form" onSubmit={submit} noValidate data-ready={showHint || value !== ''}>
          <label className="visually-hidden" htmlFor={fieldId}>
            {MAIL.label}
          </label>
          <span className="mail__field">
            <input
              id={fieldId}
              ref={inputRef}
              type="email"
              name="email"
              autoComplete="email"
              inputMode="email"
              placeholder={showHint ? '' : MAIL.placeholder}
              value={value}
              aria-describedby={statusId}
              aria-invalid={result === 'invalid'}
              onFocus={() => setTouched(true)}
              onChange={(event) => {
                setTouched(true)
                setValue(event.target.value)
                if (result !== 'idle') setResult('idle')
              }}
            />
            {showHint && (
              <span className="mail__hint" aria-hidden="true">
                {hint}
              </span>
            )}
          </span>
          <span className="mail__slot" aria-hidden="true">
            <Asterisk className="mail__star" />
          </span>
          <button className="mail__button roll" type="submit">
            <RollLabel text={MAIL.button} />
          </button>
          <p className="mail__status" id={statusId} role="status" data-result={result}>
            {result === 'done' ? MAIL.done : result === 'invalid' ? MAIL.invalid : ''}
          </p>
        </form>
      </div>
    </Scene>
  )
}
