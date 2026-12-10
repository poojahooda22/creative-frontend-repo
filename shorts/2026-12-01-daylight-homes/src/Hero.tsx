import { useEffect, useRef, useState } from 'react'
import type { ChangeEvent } from 'react'
import type { Stage } from './stage'
import type { DaylightScene } from './scene'
import { DECLINATION, compassPoint, daylight, formatClock, sunPosition } from './sun'
import type { Season } from './sun'
import { FALLBACK, HERO } from './content'
import house from './assets/house.json'

const SEASONS: readonly { id: Season; label: string }[] = [
  { id: 'winter', label: 'Winter' },
  { id: 'spring', label: 'Spring' },
  { id: 'summer', label: 'Summer' },
]

/** Hours kept clear of sunrise and sunset, where shadows run off to the horizon. */
const EDGE = 0.9
/** Seconds the sun takes to cross the sky once when it plays by itself. */
const SWEEP_SECONDS = 32
const STEPS = 1000
const FIRST_HOUR = 8.4

interface Day {
  start: number
  end: number
  declination: number
}

function dayOf(season: Season): Day {
  const declination = DECLINATION[season]
  const { sunrise, sunset } = daylight(house.latitude, declination)
  return { start: sunrise + EDGE, end: sunset - EDGE, declination }
}

type Status = 'loading' | 'ready' | 'failed'

/**
 * Switches for checking the model, read once from the address:
 * `?hour=8.4` holds the sun at that solar hour, and `?match` shows the model alone from the exact
 * camera of the Blender stills, so a screenshot can be compared with a render.
 */
function readSwitches(): { hour: number | null; match: boolean } {
  const params = new URLSearchParams(window.location.search)
  const hour = Number(params.get('hour'))
  return {
    hour: params.has('hour') && Number.isFinite(hour) && hour > 0 && hour < 24 ? hour : null,
    match: params.has('match'),
  }
}

export const SWITCHES = readSwitches()

/** What the buttons and the dial can ask of the running model. */
interface Controls {
  scrub(progress: number): void
  play(playing: boolean): void
  season(season: Season): void
}

export default function Hero() {
  const stageRef = useRef<HTMLDivElement>(null)
  const warmthRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)
  const clockRef = useRef<HTMLOutputElement>(null)
  const whereRef = useRef<HTMLParagraphElement>(null)
  const startRef = useRef<HTMLSpanElement>(null)
  const endRef = useRef<HTMLSpanElement>(null)
  const controls = useRef<Controls | null>(null)
  const [status, setStatus] = useState<Status>('loading')
  const [season, setSeason] = useState<Season>('spring')
  const [playing, setPlaying] = useState(SWITCHES.hour === null)

  useEffect(() => {
    const container = stageRef.current
    if (!container) return
    let stage: Stage | null = null
    let scene: DaylightScene | null = null
    let observer: IntersectionObserver | null = null
    let cancelled = false

    // The state of the day lives here, outside React, because it changes on every frame.
    let day = dayOf('spring')
    let progress = Math.min(1, Math.max(0, ((SWITCHES.hour ?? FIRST_HOUR) - day.start) / (day.end - day.start)))
    let phase = Math.acos(1 - 2 * progress)
    let running = SWITCHES.hour === null && !window.matchMedia('(prefers-reduced-motion: reduce)').matches
    let shownClock = ''

    const show = (): void => {
      const hour = day.start + (day.end - day.start) * progress
      scene?.setSun(hour, day.declination)
      if (inputRef.current) inputRef.current.value = String(Math.round(progress * STEPS))
      const clock = formatClock(hour)
      if (clock === shownClock) return
      shownClock = clock
      const position = sunPosition(hour, house.latitude, day.declination)
      const degrees = Math.round((position.altitude * 180) / Math.PI)
      const where = `Sun ${degrees}° up, in the ${compassPoint(position.azimuth)}`
      if (clockRef.current) clockRef.current.textContent = clock
      if (whereRef.current) whereRef.current.textContent = where
      if (inputRef.current) inputRef.current.setAttribute('aria-valuetext', `${clock}. ${where}`)
      // The paper warms a little when the sun is low.
      if (warmthRef.current) {
        warmthRef.current.style.opacity = String(1 - Math.min(Math.sin(position.altitude) / 0.55, 1))
      }
    }

    const showEnds = (): void => {
      if (startRef.current) startRef.current.textContent = formatClock(day.start)
      if (endRef.current) endRef.current.textContent = formatClock(day.end)
    }

    const onFrame = (delta: number): void => {
      if (!running) return
      // Moving along a cosine slows the sun near each end of the day, where the shadows are longest.
      phase += (delta * Math.PI) / SWEEP_SECONDS
      progress = 0.5 - 0.5 * Math.cos(phase)
      show()
    }

    controls.current = {
      scrub(next) {
        running = false
        progress = Math.min(1, Math.max(0, next))
        show()
      },
      play(next) {
        running = next
        if (next) phase = Math.acos(1 - 2 * progress)
      },
      season(next) {
        day = dayOf(next)
        shownClock = ''
        showEnds()
        show()
      },
    }

    void (async () => {
      try {
        // The 3D code is its own bundle, so the words on the page do not wait for it.
        const [{ Stage: StageClass }, { createScene }] = await Promise.all([import('./stage'), import('./scene')])
        if (cancelled) return
        stage = new StageClass(container, window.matchMedia('(pointer: coarse)').matches ? 1.5 : 2)
        const built = await createScene(stage, onFrame, SWITCHES.match)
        if (cancelled) {
          built.dispose()
          return
        }
        scene = built
        stage.start(built)
        showEnds()
        show()
        setStatus('ready')
        // Nothing is drawn while the model is scrolled out of view.
        observer = new IntersectionObserver(([entry]) => stage?.setRunning(entry.isIntersecting), {
          threshold: 0.02,
        })
        observer.observe(container)
      } catch (error) {
        console.error('Daylight Homes could not start its live model.', error)
        stage?.dispose()
        stage = null
        if (!cancelled) setStatus('failed')
      }
    })()

    return () => {
      cancelled = true
      controls.current = null
      observer?.disconnect()
      stage?.dispose()
    }
  }, [])

  const onScrub = (event: ChangeEvent<HTMLInputElement>): void => {
    setPlaying(false)
    controls.current?.scrub(Number(event.target.value) / STEPS)
  }

  const onPlay = (): void => {
    controls.current?.play(!playing)
    setPlaying(!playing)
  }

  const onSeason = (next: Season): void => {
    setSeason(next)
    controls.current?.season(next)
  }

  return (
    <section className={SWITCHES.match ? 'hero is-match' : 'hero'} aria-labelledby="hero-title">
      <div ref={warmthRef} className="hero__warmth" aria-hidden="true" />
      <div ref={stageRef} className="hero__stage" data-status={status} aria-hidden="true" />
      <p className="visually-hidden">{status === 'failed' ? FALLBACK : HERO.alt}</p>

      <div className="hero__words">
        <h1 id="hero-title">{HERO.title}</h1>
        <p className="hero__body">{HERO.body}</p>
        <div className="hero__actions">
          <a className="button button--ink" href="#homes">
            {HERO.primary}
          </a>
          <a className="link" href="#light">
            {HERO.secondary}
          </a>
        </div>
      </div>

      <div className="dial" data-status={status}>
        <div className="dial__now">
          <button type="button" className="dial__play" onClick={onPlay} disabled={status !== 'ready'}>
            {playing ? 'Pause' : 'Play'}
          </button>
          <output ref={clockRef} className="dial__clock" htmlFor="dial-time">
            {formatClock(FIRST_HOUR)}
          </output>
          <p ref={whereRef} className="dial__where">
            {status === 'failed' ? FALLBACK : 'Sun rising in the east'}
          </p>
        </div>
        <div className="dial__day">
          <input
            ref={inputRef}
            id="dial-time"
            className="dial__track"
            type="range"
            min={0}
            max={STEPS}
            step={1}
            defaultValue={0}
            aria-label="Time of day"
            disabled={status !== 'ready'}
            onChange={onScrub}
          />
          <div className="dial__ends" aria-hidden="true">
            <span ref={startRef}>First light</span>
            <span>Noon</span>
            <span ref={endRef}>Last light</span>
          </div>
        </div>
        <fieldset className="seasons" disabled={status !== 'ready'}>
          <legend className="visually-hidden">Season</legend>
          {SEASONS.map((entry) => (
            <label key={entry.id} className="seasons__option">
              <input
                type="radio"
                name="season"
                value={entry.id}
                checked={season === entry.id}
                onChange={() => onSeason(entry.id)}
              />
              <span>{entry.label}</span>
            </label>
          ))}
        </fieldset>
      </div>
    </section>
  )
}
