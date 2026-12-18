import { useEffect, useRef, useState } from 'react'
import { CallA, CallB } from './cards/Call'
import { DeployA, DeployB } from './cards/Deploy'
import { FlightA, FlightB } from './cards/Flight'
import { createDirector, type Director } from './demo/director'
import { PALETTES } from './wave/palettes'
import { WaveCard, type WaveCardHandle } from './wave/WaveCard'

declare global {
  interface Window {
    /** For the film: restart the loop from its first frame, and read the loop time. */
    __demo?: { restart(): void; time(): number }
  }
}

// ?film shows the 1000 x 750 stage at 1:1 with no controls, for check/film.mjs.
const film = new URLSearchParams(window.location.search).has('film')
const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches

export default function App() {
  const stage = useRef<HTMLDivElement>(null)
  const flight = useRef<WaveCardHandle>(null)
  const deploy = useRef<WaveCardHandle>(null)
  const call = useRef<WaveCardHandle>(null)
  const director = useRef<Director | null>(null)
  const [playing, setPlaying] = useState(!reduced)

  // Scale the stage to the window; the film shows it at 1:1. Below 700 px the cards stack instead (CSS).
  useEffect(() => {
    const el = stage.current
    if (!el) return
    const fit = () => {
      const k = film ? 1 : Math.min((window.innerWidth - 48) / 1000, (window.innerHeight - 48) / 750)
      el.style.setProperty('--k', String(Math.max(0.2, k)))
    }
    fit()
    window.addEventListener('resize', fit)
    return () => window.removeEventListener('resize', fit)
  }, [])

  useEffect(() => {
    const d = createDirector(() => [flight.current, deploy.current, call.current])
    director.current = d
    if (!reduced) d.play()
    window.__demo = { restart: () => d.restart(), time: () => d.time() }
    let live = true
    void document.fonts.ready.then(() => {
      if (live) document.documentElement.dataset.ready = 'true'
    })
    return () => {
      live = false
      d.stop()
      director.current = null
      delete window.__demo
    }
  }, [])

  const toggle = () => {
    const d = director.current
    if (!d) return
    if (d.playing()) d.stop()
    else d.play()
    setPlaying(d.playing())
  }

  return (
    <main className="page">
      <h1 className="visually-hidden">Dither waves: three cards that change state through a wave of coloured squares</h1>
      <div ref={stage} className="stage">
        <div className="cards">
          <WaveCard ref={flight} className="wave-card--flight" label="Flight" palette={PALETTES.flight} reduced={reduced} a={<FlightA />} b={<FlightB />} />
          <div className="cards__right">
            <WaveCard ref={deploy} className="wave-card--deploy" label="Release" palette={PALETTES.deploy} reduced={reduced} a={<DeployA />} b={<DeployB />} />
            <WaveCard ref={call} className="wave-card--call" label="Call" palette={PALETTES.call} reduced={reduced} a={<CallA />} b={<CallB />} />
          </div>
        </div>
      </div>
      {!film && !reduced && (
        <button type="button" className="toggle" onClick={toggle} aria-pressed={!playing}>
          {playing ? 'Pause demo' : 'Play demo'}
        </button>
      )}
    </main>
  )
}
