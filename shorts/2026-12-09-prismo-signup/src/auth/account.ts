import { isAuthRetryableFetchError, isAuthWeakPasswordError, type AuthError } from '@supabase/supabase-js'
import * as z from 'zod/mini'
import { demoSignIn, demoSignOut, handleFromEmail, mode, nameFromEmail, setWelcome } from '../session'
import { appUrl, supabase, supabaseProject } from './supabase'

/**
 * What the sign-up and log-in forms can do, and what came of it. Every action resolves to an
 * Outcome and never throws for an expected failure: wrong password, taken email, no network. The
 * forms only render outcomes; the session itself follows Supabase's own events (see session.ts).
 */
export type Outcome =
  | { kind: 'done' }
  | { kind: 'confirm-email'; email: string }
  | { kind: 'error'; field: 'name' | 'email' | 'password' | null; message: string }

const OFFLINE = 'Couldn’t reach Prismo. Check your connection and try again.'

function fromError(error: AuthError): Outcome {
  if (isAuthRetryableFetchError(error)) return { kind: 'error', field: null, message: OFFLINE }
  if (isAuthWeakPasswordError(error)) return { kind: 'error', field: 'password', message: error.message }
  switch (error.code) {
    case 'user_already_exists':
      return { kind: 'error', field: 'email', message: 'An account with this email already exists. Log in instead.' }
    case 'invalid_credentials':
      return { kind: 'error', field: 'password', message: 'Email or password is incorrect.' }
    case 'email_not_confirmed':
      return { kind: 'error', field: 'email', message: 'Confirm your email first: open the link we sent you.' }
    case 'email_address_invalid':
      return { kind: 'error', field: 'email', message: 'Enter a valid email address.' }
    case 'over_email_send_rate_limit':
    case 'over_request_rate_limit':
      return { kind: 'error', field: null, message: 'Too many attempts. Wait a minute, then try again.' }
    case 'signup_disabled':
    case 'email_provider_disabled':
      return { kind: 'error', field: null, message: 'Signing up with email is switched off for Prismo right now.' }
    default:
      return { kind: 'error', field: null, message: error.message || 'Something went wrong. Try again.' }
  }
}

interface SignUpInput {
  name: string
  email: string
  password: string
}

export async function signUp({ name, email, password }: SignUpInput): Promise<Outcome> {
  const cleanName = name.trim().replace(/\s+/g, ' ')
  if (!supabase) {
    demoSignIn({ name: cleanName, handle: handleFromEmail(email), email, avatarUrl: null })
    return { kind: 'done' }
  }
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: { data: { full_name: cleanName }, emailRedirectTo: appUrl() },
  })
  if (error) return fromError(error)
  // With email confirmation on, Supabase hides whether an address is taken: it answers with a user
  // that has no identities and no session instead of an error.
  if (data.user && data.user.identities && data.user.identities.length === 0) {
    return { kind: 'error', field: 'email', message: 'An account with this email already exists. Log in instead.' }
  }
  if (!data.session) return { kind: 'confirm-email', email }
  setWelcome('new')
  return { kind: 'done' }
}

interface LogInInput {
  email: string
  password: string
}

export async function logIn({ email, password }: LogInInput): Promise<Outcome> {
  if (!supabase) {
    demoSignIn({ name: nameFromEmail(email), handle: handleFromEmail(email), email, avatarUrl: null })
    return { kind: 'done' }
  }
  const { error } = await supabase.auth.signInWithPassword({ email, password })
  if (error) return fromError(error)
  setWelcome('back')
  return { kind: 'done' }
}

// The project's public auth settings: which sign-in providers are switched on.
const settings = z.object({ external: z.object({ google: z.optional(z.boolean()) }) })

async function googleEnabled(url: string, key: string): Promise<boolean | 'offline'> {
  let response: Response
  try {
    response = await fetch(`${url}/auth/v1/settings`, { headers: { apikey: key } })
  } catch {
    // fetch rejects only when the request never completed.
    return 'offline'
  }
  if (!response.ok) throw new Error(`Supabase auth settings answered ${response.status}.`)
  const parsed = settings.safeParse(await response.json())
  if (!parsed.success) throw new Error('Supabase auth settings came back in an unexpected shape.')
  return parsed.data.external.google === true
}

/** Sends the browser to Google. It comes back with `?code=`, which supabase-js turns into a session. */
export async function signInWithGoogle(): Promise<Outcome> {
  if (!supabase || !supabaseProject) {
    return { kind: 'error', field: null, message: 'Google sign-in is not connected in this demo.' }
  }
  // Ask first: with the provider off, Supabase would leave the visitor on a bare JSON error page.
  const enabled = await googleEnabled(supabaseProject.url, supabaseProject.key)
  if (enabled === 'offline') return { kind: 'error', field: null, message: OFFLINE }
  if (!enabled) return { kind: 'error', field: null, message: 'Google sign-in isn’t switched on for Prismo yet.' }
  const { error } = await supabase.auth.signInWithOAuth({ provider: 'google', options: { redirectTo: appUrl() } })
  if (error) return fromError(error)
  return { kind: 'done' }
}

export async function signOut(): Promise<void> {
  if (!supabase) {
    demoSignOut()
    return
  }
  const { error } = await supabase.auth.signOut()
  // The server could not revoke the session (offline, or it had already expired): still end it here.
  if (error) await supabase.auth.signOut({ scope: 'local' })
}

/** For copy that differs between real accounts and the demo. */
export const realAccounts = mode === 'supabase'
