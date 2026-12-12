/// <reference types="vite/client" />

// The Supabase project the app signs people in with. Both come from .env.local (git-ignored); leave
// both unset to run the design demo, where nothing is sent anywhere.
interface ImportMetaEnv {
  /** The project's URL, such as https://abcdefgh.supabase.co. */
  readonly VITE_SUPABASE_URL?: string
  /** The project's publishable (anon) key. Public by design: it only identifies the project. */
  readonly VITE_SUPABASE_PUBLISHABLE_KEY?: string
}

interface ImportMeta {
  readonly env: ImportMetaEnv
}
