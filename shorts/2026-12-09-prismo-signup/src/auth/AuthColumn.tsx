import { useEffect, useRef, useState, type FormEvent, type RefObject } from 'react'
import { flushSync } from 'react-dom'
import { EnvelopeSimple } from '@phosphor-icons/react'
import { LogoMark } from '../brand/Logo'
import { HOME, navigate } from '../router'
import { dismissProblem, useAuthProblem } from '../session'
import { logIn, signInWithGoogle, signUp, type Outcome } from './account'
import { Field } from './Field'
import { GoogleMark } from './GoogleMark'
import { logInSchema, PASSWORD_RULE, signUpSchema, validate, type FieldErrors, type LogInField, type SignUpField } from './schema'

type View = 'signup' | 'login'

const TITLES: Record<View, string> = { signup: 'Sign up · Prismo', login: 'Log in · Prismo' }

/** The left half: brand, the sign-up or log-in form, and the footer. */
export function AuthColumn() {
  const [view, setView] = useState<View>('signup')
  // Focus moves to the new heading only after the reader switches forms, never on first load.
  const [switched, setSwitched] = useState(false)

  useEffect(() => {
    document.title = TITLES[view]
  }, [view])

  const switchTo = (next: View) => {
    setSwitched(true)
    setView(next)
  }

  return (
    <div className="auth">
      <div className="auth__brand">
        <LogoMark className="auth__mark" />
        <span className="auth__name">Prismo</span>
      </div>
      <main className="auth__main">
        <div className="auth__box">
          {view === 'signup' ? (
            <SignUpForm key="signup" focusHeading={switched} onSwitch={() => switchTo('login')} />
          ) : (
            <LogInForm key="login" focusHeading={switched} onSwitch={() => switchTo('signup')} />
          )}
        </div>
      </main>
      <footer className="auth__footer">
        <p>© Prismo 2026</p>
        <p className="auth__help">
          <EnvelopeSimple size={16} weight="regular" aria-hidden="true" />
          help@prismo.app
        </p>
      </footer>
    </div>
  )
}

interface FormProps {
  focusHeading: boolean
  onSwitch: () => void
}

function useHeadingFocus(when: boolean): RefObject<HTMLHeadingElement | null> {
  const ref = useRef<HTMLHeadingElement>(null)
  useEffect(() => {
    if (when) ref.current?.focus()
  }, [when])
  return ref
}

/** Focuses the first field, in form order, that has an error. */
function focusFirstInvalid<K extends string>(order: readonly K[], errors: FieldErrors<K>, refs: Record<K, RefObject<HTMLInputElement | null>>): void {
  const first = order.find((key) => errors[key] !== undefined)
  if (first !== undefined) refs[first].current?.focus()
}

/**
 * Runs one account action for a form: marks the form busy, ignores repeat submits while it runs,
 * puts a server error on its field (focused, its text committed first so it is announced) or in
 * the form's alert, and opens the dashboard when it succeeds.
 */
function useAccountAction<K extends string>(order: readonly K[], refs: Record<K, RefObject<HTMLInputElement | null>>, setErrors: (errors: FieldErrors<K>) => void) {
  const [pending, setPending] = useState(false)
  const [failure, setFailure] = useState('')
  const running = useRef(false)

  const run = async (action: () => Promise<Outcome>): Promise<Outcome | null> => {
    if (running.current) return null
    running.current = true
    setPending(true)
    setFailure('')
    dismissProblem()
    const outcome = await action()
    running.current = false
    setPending(false)
    if (outcome.kind === 'done') {
      navigate(HOME, { replace: true })
    } else if (outcome.kind === 'error') {
      const field = order.find((key) => key === outcome.field)
      if (field === undefined) {
        setFailure(outcome.message)
      } else {
        const errors: FieldErrors<K> = {}
        errors[field] = outcome.message
        flushSync(() => setErrors(errors))
        refs[field].current?.focus()
      }
    }
    return outcome
  }

  return { pending, failure, run }
}

/** The Google button: off to Google in Supabase mode, a note in the demo. */
function GoogleButton({ label, onNote }: { label: string; onNote: (note: string) => void }) {
  const [opening, setOpening] = useState(false)
  const onClick = async () => {
    if (opening) return
    setOpening(true)
    onNote('')
    dismissProblem()
    const outcome = await signInWithGoogle()
    // On success the browser is already leaving for Google, so the button stays busy.
    if (outcome.kind === 'error') {
      onNote(outcome.message)
      setOpening(false)
    }
  }
  return (
    <button className="btn btn--secondary" type="button" onClick={onClick} aria-disabled={opening || undefined}>
      <GoogleMark />
      {opening ? 'Opening Google…' : label}
    </button>
  )
}

/** A failed sign-in from Google or an email link, or a server error with no field of its own. */
function FormAlert({ message }: { message: string }) {
  return (
    <p className="auth__alert" role="alert">
      {message}
    </p>
  )
}

const SIGN_UP_ORDER = ['name', 'email', 'password'] as const

function SignUpForm({ focusHeading, onSwitch }: FormProps) {
  const [values, setValues] = useState<Record<SignUpField, string>>({ name: '', email: '', password: '' })
  const [errors, setErrors] = useState<FieldErrors<SignUpField>>({})
  const [submitted, setSubmitted] = useState(false)
  const [note, setNote] = useState('')
  const [confirmEmail, setConfirmEmail] = useState<string | null>(null)
  const problem = useAuthProblem()
  const headingRef = useHeadingFocus(focusHeading)
  const doneRef = useHeadingFocus(confirmEmail !== null)
  const refs = {
    name: useRef<HTMLInputElement>(null),
    email: useRef<HTMLInputElement>(null),
    password: useRef<HTMLInputElement>(null),
  }
  const { pending, failure, run } = useAccountAction(SIGN_UP_ORDER, refs, setErrors)

  const update = (key: SignUpField) => (value: string) => {
    const next = { ...values, [key]: value }
    setValues(next)
    // After the first submit, each edit re-checks the form so a fixed field clears at once.
    if (submitted) {
      const result = validate(signUpSchema, next)
      setErrors(result.ok ? {} : result.errors)
    }
  }

  const onSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (pending) return
    setSubmitted(true)
    const result = validate(signUpSchema, values)
    if (!result.ok) {
      // Commit the error text first, so the focused field is announced with it.
      flushSync(() => setErrors(result.errors))
      focusFirstInvalid(SIGN_UP_ORDER, result.errors, refs)
      return
    }
    setErrors({})
    const outcome = await run(() => signUp(result.values))
    if (outcome?.kind === 'confirm-email') setConfirmEmail(outcome.email)
  }

  if (confirmEmail !== null) {
    return (
      <div className="auth__done">
        <h1 className="auth__title" ref={doneRef} tabIndex={-1}>
          Check your email
        </h1>
        <p className="auth__lede">
          We sent a link to <strong className="auth__strong">{confirmEmail}</strong>. Open it in this browser to finish signing up.
        </p>
        <button className="btn btn--secondary auth__back" type="button" onClick={() => setConfirmEmail(null)}>
          Back to sign up
        </button>
      </div>
    )
  }

  const alert = failure || problem
  return (
    <>
      <header className="auth__header">
        <h1 className="auth__title" ref={headingRef} tabIndex={-1}>
          Sign up
        </h1>
        <p className="auth__lede">Start your 30-day free trial.</p>
      </header>
      <form className="auth__form" onSubmit={onSubmit} noValidate aria-busy={pending || undefined}>
        <div className="auth__fields">
          <Field
            id="signup-name"
            name="name"
            label="Name"
            type="text"
            autoComplete="name"
            placeholder="Enter your name"
            value={values.name}
            onChange={update('name')}
            error={errors.name}
            inputRef={refs.name}
          />
          <Field
            id="signup-email"
            name="email"
            label="Email"
            type="email"
            autoComplete="email"
            placeholder="Enter your email"
            value={values.email}
            onChange={update('email')}
            error={errors.email}
            inputRef={refs.email}
          />
          <Field
            id="signup-password"
            name="password"
            label="Password"
            type="password"
            autoComplete="new-password"
            placeholder="Create a password"
            value={values.password}
            onChange={update('password')}
            hint={PASSWORD_RULE}
            error={errors.password}
            inputRef={refs.password}
          />
        </div>
        {alert ? <FormAlert message={alert} /> : null}
        <div className="auth__actions">
          <button className="btn btn--primary" type="submit" aria-disabled={pending || undefined}>
            {pending ? 'Creating your account…' : 'Get started'}
          </button>
          <GoogleButton label="Sign up with Google" onNote={setNote} />
        </div>
        <p className="auth__status" role="status">
          {note}
        </p>
      </form>
      <p className="auth__switch">
        Already have an account?{' '}
        <button className="link" type="button" onClick={onSwitch}>
          Log in
        </button>
      </p>
    </>
  )
}

const LOG_IN_ORDER = ['email', 'password'] as const

function LogInForm({ focusHeading, onSwitch }: FormProps) {
  const [values, setValues] = useState<Record<LogInField, string>>({ email: '', password: '' })
  const [errors, setErrors] = useState<FieldErrors<LogInField>>({})
  const [submitted, setSubmitted] = useState(false)
  const [note, setNote] = useState('')
  const problem = useAuthProblem()
  const headingRef = useHeadingFocus(focusHeading)
  const refs = { email: useRef<HTMLInputElement>(null), password: useRef<HTMLInputElement>(null) }
  const { pending, failure, run } = useAccountAction(LOG_IN_ORDER, refs, setErrors)

  const update = (key: LogInField) => (value: string) => {
    const next = { ...values, [key]: value }
    setValues(next)
    if (submitted) {
      const result = validate(logInSchema, next)
      setErrors(result.ok ? {} : result.errors)
    }
  }

  const onSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (pending) return
    setSubmitted(true)
    const result = validate(logInSchema, values)
    if (!result.ok) {
      flushSync(() => setErrors(result.errors))
      focusFirstInvalid(LOG_IN_ORDER, result.errors, refs)
      return
    }
    setErrors({})
    await run(() => logIn(result.values))
  }

  const alert = failure || problem
  return (
    <>
      <header className="auth__header">
        <h1 className="auth__title" ref={headingRef} tabIndex={-1}>
          Log in
        </h1>
        <p className="auth__lede">Welcome back. Enter your details.</p>
      </header>
      <form className="auth__form" onSubmit={onSubmit} noValidate aria-busy={pending || undefined}>
        <div className="auth__fields">
          <Field
            id="login-email"
            name="email"
            label="Email"
            type="email"
            autoComplete="email"
            placeholder="Enter your email"
            value={values.email}
            onChange={update('email')}
            error={errors.email}
            inputRef={refs.email}
          />
          <Field
            id="login-password"
            name="password"
            label="Password"
            type="password"
            autoComplete="current-password"
            placeholder="Enter your password"
            value={values.password}
            onChange={update('password')}
            error={errors.password}
            inputRef={refs.password}
          />
        </div>
        {alert ? <FormAlert message={alert} /> : null}
        <div className="auth__actions">
          <button className="btn btn--primary" type="submit" aria-disabled={pending || undefined}>
            {pending ? 'Logging in…' : 'Log in'}
          </button>
          <GoogleButton label="Log in with Google" onNote={setNote} />
        </div>
        <p className="auth__status" role="status">
          {note}
        </p>
      </form>
      <p className="auth__switch">
        Don’t have an account?{' '}
        <button className="link" type="button" onClick={onSwitch}>
          Sign up
        </button>
      </p>
    </>
  )
}
