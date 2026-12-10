import { useState } from 'react'
import { ArrowCounterClockwise } from '@phosphor-icons/react'
import { Device } from './ride/Device'
import { RideScreen } from './ride/RideScreen'

export default function App() {
  const [runId, setRunId] = useState(0)
  const replay = () => setRunId((n) => n + 1)

  return (
    <main className="page">
      <Device>
        <RideScreen runId={runId} onRestart={replay} />
      </Device>
      <aside className="about" aria-label="About this piece">
        <p className="about__brand">Orbit</p>
        <h1 className="about__title">Finding your ride</h1>
        <p className="about__text">
          A ride app's two busiest screens, choosing a trip and the wait for a driver, with one change. While Orbit
          searches, light races in along the real streets around your pickup, meets at your dot and rings out. Three
          pings, then the driver's route lights up and the sheet turns into their card.
        </p>
        <p className="about__text">Press Choose Orbit Go AC to request the ride.</p>
        <button type="button" className="about__replay" onClick={replay}>
          <ArrowCounterClockwise size={16} weight="bold" aria-hidden="true" />
          Start over
        </button>
        <p className="about__credits">
          Search motion after Artem's "App ui motion" pin. Map data © OpenStreetMap contributors (ODbL).
        </p>
      </aside>
    </main>
  )
}
