import { useSyncExternalStore } from 'react'
import type { User } from '@supabase/supabase-js'
import * as z from 'zod/mini'
import { supabase } from './auth/supabase'

/**
 * Who is signed in, for the whole app: one store, read through the hooks below.
 *
 * With a Supabase project configured, Supabase owns the session. supabase-js keeps it in local
 * storage and announces every change (the first load, sign-in, sign-out, token refresh), and this
 * store mirrors those announcements. Nothing here writes a session itself; the actions in
 * auth/account.ts ask Supabase, and the store follows.
 *
 * Without a project it is the design demo: nothing is sent anywhere, the name typed at sign-up lives
 * in this tab's session storage, and anyone opening the dashboard directly sees a sample member.
 */

export interface Member {
  name: string
  handle: string
  email: string | null
  /** A profile photo, from Google; absent for email accounts, which show initials. */
  avatarUrl: string | null
}

export type Mode = 'supabase' | 'demo'

/** Waiting for Supabase's first answer, then signed in or out. The demo is always signed in. */
export type Status = 'pending' | 'signed-in' | 'signed-out'

/** The greeting the dashboard shows once after signing in: a new account, a return, or the demo. */
export type Welcome = 'new' | 'back' | 'demo'

interface SessionState {
  status: Status
  member: Member | null
  welcome: Welcome | null
  /** A sign-in that failed on its way back to the app (Google or an email link), for the sign-up page. */
  problem: string | null
}

/** Who the dashboard shows in the demo when it is opened without signing up: the sign-up page's card owner. */
export const SAMPLE_MEMBER: Member = { name: 'Rhea Kapur', handle: 'rhea.trades', email: null, avatarUrl: null }

export const mode: Mode = supabase ? 'supabase' : 'demo'

const DEMO_KEY = 'prismo.member'
const storedMember = z.object({
  name: z.string().check(z.minLength(1)),
  handle: z.string().check(z.minLength(1)),
  email: z.nullable(z.string()),
  avatarUrl: z.nullable(z.string()),
})

let state: SessionState = supabase
  ? { status: 'pending', member: null, welcome: null, problem: takeCallbackError() }
  : { status: 'signed-in', member: readDemoMember(), welcome: null, problem: null }
const listeners = new Set<() => void>()

function emit(next: SessionState): void {
  state = next
  for (const listener of listeners) listener()
}

function subscribe(onChange: () => void): () => void {
  listeners.add(onChange)
  return () => listeners.delete(onChange)
}

// ---------------------------------------------------------------- Supabase mode

if (supabase) {
  // A return from Google or from an email link carries `?code=`; its first session is a fresh sign-in.
  let arrivingFromRedirect = new URLSearchParams(window.location.search).has('code')
  supabase.auth.onAuthStateChange((_event, session) => {
    if (!session) {
      emit({ ...state, status: 'signed-out', member: null, welcome: null })
      return
    }
    let welcome = state.welcome
    if (arrivingFromRedirect) {
      welcome = isNewAccount(session.user) ? 'new' : 'back'
      arrivingFromRedirect = false
    }
    emit({ ...state, status: 'signed-in', member: memberFrom(session.user), welcome })
  })
  // The exchange of a `?code=` fails visibly here, for example when the link is opened in another browser.
  void supabase.auth.initialize().then(({ error }) => {
    if (error && state.problem === null) emit({ ...state, problem: describeCallbackFailure(error.message) })
  })
}

function textField(metadata: Record<string, unknown>, key: string): string | null {
  const value = metadata[key]
  return typeof value === 'string' && value.trim() !== '' ? value.trim() : null
}

/** The member a Supabase user shows as: the name given at sign-up or by Google, else one made from the email. */
function memberFrom(user: User): Member {
  const metadata: Record<string, unknown> = user.user_metadata
  const email = user.email ?? null
  return {
    name: textField(metadata, 'full_name') ?? textField(metadata, 'name') ?? nameFromEmail(email ?? ''),
    handle: handleFromEmail(email ?? ''),
    email,
    avatarUrl: textField(metadata, 'avatar_url') ?? textField(metadata, 'picture'),
  }
}

/** Google creates the account on the first sign-in; its two timestamps then fall within a minute. */
function isNewAccount(user: User): boolean {
  if (!user.last_sign_in_at) return true
  return Math.abs(Date.parse(user.last_sign_in_at) - Date.parse(user.created_at)) < 60_000
}

/**
 * Google (or Supabase) reports a failed or cancelled sign-in as `?error=...&error_description=...`.
 * Read it once, then take it out of the address bar so a reload does not show it again.
 */
function takeCallbackError(): string | null {
  const params = new URLSearchParams(window.location.search)
  const description = params.get('error_description') ?? params.get('error')
  if (description === null) return null
  for (const key of ['error', 'error_code', 'error_description']) params.delete(key)
  const query = params.toString()
  window.history.replaceState(window.history.state, '', `${window.location.pathname}${query ? `?${query}` : ''}${window.location.hash}`)
  return describeCallbackFailure(description)
}

function describeCallbackFailure(description: string): string {
  if (/access_denied|cancel/i.test(description)) return 'Google sign-in was cancelled. Try again, or sign up with your email.'
  if (/code verifier/i.test(description)) return 'That link was opened in a different browser. Open it where you signed up, or log in here.'
  return `Signing in did not finish: ${description}`
}

// ---------------------------------------------------------------- demo mode

function readDemoMember(): Member {
  let raw: string | null
  try {
    raw = window.sessionStorage.getItem(DEMO_KEY)
  } catch {
    // Storage is blocked in some private windows and by some site-data settings; the sample stands in.
    return SAMPLE_MEMBER
  }
  if (raw === null) return SAMPLE_MEMBER
  let value: unknown
  try {
    value = JSON.parse(raw)
  } catch {
    // Not ours or corrupted: ignore it like an empty slot.
    return SAMPLE_MEMBER
  }
  const parsed = storedMember.safeParse(value)
  return parsed.success ? parsed.data : SAMPLE_MEMBER
}

/** Demo only: remember the member for this tab and greet them on the dashboard. */
export function demoSignIn(member: Member): void {
  try {
    window.sessionStorage.setItem(DEMO_KEY, JSON.stringify(member))
  } catch {
    // Blocked storage: the member lasts until the page reloads, which is all the demo needs.
  }
  emit({ ...state, status: 'signed-in', member, welcome: 'demo' })
}

/** Demo only: forget the member; the sample stands in again. */
export function demoSignOut(): void {
  try {
    window.sessionStorage.removeItem(DEMO_KEY)
  } catch {
    // Blocked storage held nothing to remove.
  }
  emit({ ...state, member: SAMPLE_MEMBER, welcome: null })
}

// ---------------------------------------------------------------- shared

/** Set by a successful sign-up or log-in, for the dashboard's greeting. */
export function setWelcome(welcome: Welcome): void {
  emit({ ...state, welcome })
}

export function dismissWelcome(): void {
  if (state.welcome !== null) emit({ ...state, welcome: null })
}

export function dismissProblem(): void {
  if (state.problem !== null) emit({ ...state, problem: null })
}

export function useStatus(): Status {
  return useSyncExternalStore(subscribe, () => state.status, () => 'pending')
}

/** The signed-in member. Only signed-in views call it; the app renders none while signed out. */
export function useMember(): Member {
  const member = useSyncExternalStore(subscribe, () => state.member, () => null)
  if (member === null) throw new Error('useMember() was called while nobody is signed in.')
  return member
}

export function useWelcome(): Welcome | null {
  return useSyncExternalStore(subscribe, () => state.welcome, () => null)
}

export function useAuthProblem(): string | null {
  return useSyncExternalStore(subscribe, () => state.problem, () => null)
}

/** A handle from an email's local part: lower case letters, digits, dots and underscores. */
export function handleFromEmail(email: string): string {
  const local = email.trim().split('@')[0] ?? ''
  const handle = local
    .toLowerCase()
    .replace(/[^a-z0-9._]/g, '')
    .slice(0, 24)
  return handle || 'member'
}

/** A display name from an email's local part: "maya.rao" becomes "Maya Rao". */
export function nameFromEmail(email: string): string {
  const local = email.trim().split('@')[0] ?? ''
  const words = local.split(/[._\-+\d]+/).filter((word) => word.length > 0)
  if (words.length === 0) return 'Prismo member'
  return words.map((word) => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase()).join(' ')
}

/** Up to two initials, the first letters of the first and the last word, whole characters even outside ASCII. */
export function initials(name: string): string {
  const words = name.trim().split(/\s+/).filter((word) => word.length > 0)
  if (words.length === 0) return 'P'
  const first = Array.from(words[0])[0] ?? ''
  const last = words.length > 1 ? (Array.from(words[words.length - 1])[0] ?? '') : ''
  return (first + last).toUpperCase()
}

/** The first word of a name, for a greeting. */
export function firstName(name: string): string {
  return name.trim().split(/\s+/)[0] ?? name
}
