import { useSyncExternalStore } from 'react'

// Routes live in the URL hash. The build uses a relative base so it can be served from any
// subpath of the portfolio, and a hash route reloads and deep-links without a server rewrite.

/** The dashboard's home: Explore, Stocks. */
export const HOME = '/explore/stocks'

function read(): string {
  const path = window.location.hash.slice(1)
  return path.startsWith('/') ? path : '/'
}

function subscribe(onChange: () => void): () => void {
  window.addEventListener('hashchange', onChange)
  return () => window.removeEventListener('hashchange', onChange)
}

/** The current route, such as '/' or '/explore/stocks'. */
export function useRoute(): string {
  return useSyncExternalStore(subscribe, read, () => '/')
}

/** Goes to a route. `replace` swaps the current history entry instead of adding one. */
export function navigate(path: string, { replace = false }: { replace?: boolean } = {}): void {
  if (replace) window.location.replace(`#${path}`)
  else window.location.hash = path
}

/** The href for a route, for real links that open in a new tab with a modifier key. */
export function href(path: string): string {
  return `#${path}`
}
