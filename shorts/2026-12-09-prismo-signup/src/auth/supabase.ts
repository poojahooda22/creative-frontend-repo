import { createClient, type SupabaseClient } from '@supabase/supabase-js'
import * as z from 'zod/mini'

/**
 * The one Supabase client, or null for the design demo.
 *
 * Accounts live in a Supabase project: email and password sign-up and log-in, and Google through
 * Supabase's OAuth. The client uses the PKCE flow: after Google (or an email link) the browser comes
 * back with `?code=` in the query, which supabase-js exchanges for a session and then removes. The
 * older implicit flow returns tokens after `#` instead and clears the hash, which is where this app
 * keeps its routes, so it must not be used here.
 *
 * Configuration is all or nothing: both values set means real accounts, neither means the demo, and
 * one without the other stops the app with a message saying what is missing.
 */
const config = z.object({
  url: z.url({ protocol: /^https?$/ }),
  key: z.string().check(z.minLength(20)),
})

interface Project {
  client: SupabaseClient
  url: string
  key: string
}

function connect(): Project | null {
  const url = import.meta.env.VITE_SUPABASE_URL?.trim() ?? ''
  const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY?.trim() ?? ''
  if (url === '' && key === '') return null
  const parsed = config.safeParse({ url, key })
  if (!parsed.success) {
    throw new Error(
      'Supabase is half configured. Set both VITE_SUPABASE_URL (the project URL) and VITE_SUPABASE_PUBLISHABLE_KEY (its publishable key) in .env.local, or neither to run the design demo.',
    )
  }
  const client = createClient(parsed.data.url, parsed.data.key, {
    auth: { flowType: 'pkce', persistSession: true, autoRefreshToken: true, detectSessionInUrl: true },
  })
  return { client, url: parsed.data.url, key: parsed.data.key }
}

const project = connect()

export const supabase: SupabaseClient | null = project ? project.client : null

/** The project's address and key, for the one call supabase-js has no method for: its auth settings. */
export const supabaseProject: Omit<Project, 'client'> | null = project ? { url: project.url, key: project.key } : null

/** Where Google and email links send people back to: this page, without its query or route. */
export function appUrl(): string {
  return `${window.location.origin}${window.location.pathname}`
}
