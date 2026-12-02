import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.tsx'

const root = document.getElementById('root')
if (!root) throw new Error('main: #root is missing from index.html')

if (new URLSearchParams(location.search).has('capture')) {
  // Recording mode: no viewer, only the functions the capture script calls.
  import('./capture')
    .then((module) => module.installCapture())
    .catch((error: unknown) => {
      window.__filmError = error instanceof Error ? (error.stack ?? error.message) : String(error)
    })
} else {
  createRoot(root).render(
    <StrictMode>
      <App />
    </StrictMode>,
  )
}
