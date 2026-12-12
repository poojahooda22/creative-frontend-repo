import { lazy, Suspense, useEffect, useSyncExternalStore } from 'react'
import { AuthColumn } from './auth/AuthColumn'
import { HOME, navigate, useRoute } from './router'
import { mode, useStatus } from './session'

// The showcase (three.js sky, chart, rendered icons) only appears on wide screens,
// so phones never download it.
const Showcase = lazy(() => import('./showcase/Showcase'))

const loadDashboard = () => import('./home/Dashboard')
const Dashboard = lazy(loadDashboard)

const WIDE = '(min-width: 1024px)'

function subscribeWide(onChange: () => void): () => void {
  const query = window.matchMedia(WIDE)
  query.addEventListener('change', onChange)
  return () => query.removeEventListener('change', onChange)
}

function useWideScreen(): boolean {
  return useSyncExternalStore(
    subscribeWide,
    () => window.matchMedia(WIDE).matches,
    () => false,
  )
}

function prefetchDashboard(): void {
  // A failed prefetch is not an error yet: the dashboard is fetched again when it opens, and fails there visibly.
  loadDashboard().catch(() => undefined)
}

function SignUpPage() {
  const wide = useWideScreen()
  return (
    <div className="page">
      <AuthColumn />
      {wide ? (
        <Suspense fallback={<div className="showcase showcase--loading" aria-hidden="true" />}>
          <Showcase />
        </Suspense>
      ) : null}
    </div>
  )
}

/** A blank screen in the app's colour, while the session is being worked out or a redirect is due. */
function Holding() {
  return <div className="dash-loading" aria-hidden="true" />
}

export default function App() {
  const route = useRoute()
  const status = useStatus()
  const onSignUp = route === '/'

  // Fetch the dashboard while the visitor fills in the form, so Get started opens it without a wait.
  useEffect(() => {
    if (!onSignUp) return
    if ('requestIdleCallback' in window) {
      const handle = window.requestIdleCallback(prefetchDashboard)
      return () => window.cancelIdleCallback(handle)
    }
    // Safari has no idle callback; the DOM types claim every browser does, so use the global timer.
    const timer = setTimeout(prefetchDashboard, 1500)
    return () => clearTimeout(timer)
  }, [onSignUp])

  // Real accounts: the sign-up page is for signed-out visitors and the dashboard for members. This
  // also completes a return from Google, which lands on the sign-up page already signed in.
  const redirect = mode === 'supabase' && status === 'signed-in' && onSignUp ? HOME : mode === 'supabase' && status === 'signed-out' && !onSignUp ? '/' : null
  useEffect(() => {
    if (redirect !== null) navigate(redirect, { replace: true })
  }, [redirect])

  if (status === 'pending' || redirect !== null) return <Holding />
  if (onSignUp) return <SignUpPage />
  return (
    <Suspense fallback={<Holding />}>
      <Dashboard route={route} />
    </Suspense>
  )
}
