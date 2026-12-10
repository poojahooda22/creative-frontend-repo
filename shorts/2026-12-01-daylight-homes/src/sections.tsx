import { useState } from 'react'
import { DECLINATION, daylight, formatClock, formatSpan, sunPosition } from './sun'
import type { Season } from './sun'
import { CLOSING, HOMES, HOMES_TITLE, LIGHT, QUESTIONS, QUESTIONS_TITLE } from './content'
import type { Home } from './content'
import { useReveal } from './useReveal'
import house from './assets/house.json'

interface HomeCardProps {
  home: Home
}

function HomeCard({ home }: HomeCardProps) {
  const [evening, setEvening] = useState(false)
  const ref = useReveal<HTMLElement>()
  const light = evening ? home.evening : home.morning
  return (
    <article ref={ref} className="home reveal">
      <div className="home__picture">
        <img
          className="home__image"
          src={home.morning.image}
          alt={`Scale model of ${home.name} in morning sun`}
          width={1120}
          height={900}
          loading="lazy"
          decoding="async"
          data-shown={!evening}
          aria-hidden={evening}
        />
        <img
          className="home__image"
          src={home.evening.image}
          alt={`Scale model of ${home.name} in evening sun`}
          width={1120}
          height={900}
          loading="lazy"
          decoding="async"
          data-shown={evening}
          aria-hidden={!evening}
        />
      </div>
      <div className="home__text">
        <div className="home__head">
          <h3>{home.name}</h3>
          <p className="home__price">{home.price}</p>
        </div>
        <p className="home__place">
          {home.place}. {home.size}.
        </p>
        <p className="home__line">{light.line}</p>
        <div className="hours" role="group" aria-label={`Hour shown for ${home.name}`}>
          <button type="button" aria-pressed={!evening} onClick={() => setEvening(false)}>
            {formatClock(home.morning.hour)}
          </button>
          <button type="button" aria-pressed={evening} onClick={() => setEvening(true)}>
            {formatClock(home.evening.hour)}
          </button>
        </div>
      </div>
    </article>
  )
}

export function Homes() {
  const ref = useReveal<HTMLHeadingElement>()
  return (
    <section id="homes" className="homes" aria-labelledby="homes-title">
      <h2 ref={ref} id="homes-title" className="reveal">
        {HOMES_TITLE}
      </h2>
      <div className="homes__list">
        {HOMES.map((home) => (
          <HomeCard key={home.id} home={home} />
        ))}
      </div>
    </section>
  )
}

const SEASON_ROWS: readonly { id: Season; label: string }[] = [
  { id: 'winter', label: 'Winter, 21 December' },
  { id: 'spring', label: 'Spring, 20 March' },
  { id: 'summer', label: 'Summer, 21 June' },
]

/** Chart area of the sun paths, in the drawing's own units. */
const CHART = { width: 640, height: 300, left: 44, right: 16, top: 18, bottom: 36, firstHour: 4, lastHour: 20, top90: 80 }

function chartX(hour: number): number {
  const span = CHART.width - CHART.left - CHART.right
  return CHART.left + ((hour - CHART.firstHour) / (CHART.lastHour - CHART.firstHour)) * span
}

function chartY(degrees: number): number {
  const span = CHART.height - CHART.top - CHART.bottom
  return CHART.height - CHART.bottom - (degrees / CHART.top90) * span
}

/** The sun's height through the day as a drawn line, from sunrise to sunset. */
function sunPath(season: Season): string {
  const declination = DECLINATION[season]
  const { sunrise, sunset } = daylight(house.latitude, declination)
  const points: string[] = []
  const steps = 48
  for (let i = 0; i <= steps; i++) {
    const hour = sunrise + ((sunset - sunrise) * i) / steps
    const degrees = Math.max(0, (sunPosition(hour, house.latitude, declination).altitude * 180) / Math.PI)
    points.push(`${i === 0 ? 'M' : 'L'}${chartX(hour).toFixed(1)} ${chartY(degrees).toFixed(1)}`)
  }
  return points.join(' ')
}

export function Light() {
  const ref = useReveal<HTMLElement>()
  const rows = SEASON_ROWS.map((row) => ({ ...row, ...daylight(house.latitude, DECLINATION[row.id]) }))
  return (
    <section ref={ref} id="light" className="light reveal" aria-labelledby="light-title">
      <div className="light__words">
        <h2 id="light-title">{LIGHT.title}</h2>
        <p>{LIGHT.body}</p>
      </div>
      <figure className="light__chart">
        <svg viewBox={`0 0 ${CHART.width} ${CHART.height}`} role="img" aria-labelledby="chart-title">
          <title id="chart-title">
            Height of the sun through the day in winter, spring and summer. The summer sun climbs to{' '}
            {Math.round(rows[2].noonAltitude)} degrees, the winter sun to {Math.round(rows[0].noonAltitude)}.
          </title>
          {[0, 20, 40, 60].map((degrees) => (
            <g key={degrees}>
              <line className="chart__grid" x1={CHART.left} x2={CHART.width - CHART.right} y1={chartY(degrees)} y2={chartY(degrees)} />
              <text className="chart__label" x={CHART.left - 10} y={chartY(degrees) + 4} textAnchor="end">
                {degrees}°
              </text>
            </g>
          ))}
          {[6, 9, 12, 15, 18].map((hour) => (
            <text key={hour} className="chart__label" x={chartX(hour)} y={CHART.height - 12} textAnchor="middle">
              {formatClock(hour)}
            </text>
          ))}
          {rows.map((row) => (
            <g key={row.id}>
              <path className="chart__path" data-season={row.id} d={sunPath(row.id)} />
              <text className="chart__name" x={chartX(12)} y={chartY(row.noonAltitude) - 9} textAnchor="middle">
                {row.label.split(',')[0]}
              </text>
            </g>
          ))}
        </svg>
      </figure>
      <table className="light__table">
        <thead>
          <tr>
            {LIGHT.columns.map((column) => (
              <th key={column} scope="col">
                {column}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.id}>
              <th scope="row">{row.label}</th>
              <td>{formatClock(row.sunrise)}</td>
              <td>{formatClock(row.sunset)}</td>
              <td>{formatSpan(row.sunset - row.sunrise)}</td>
              <td>{Math.round(row.noonAltitude)}°</td>
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  )
}

export function Questions() {
  const ref = useReveal<HTMLElement>()
  return (
    <section ref={ref} id="questions" className="questions reveal" aria-labelledby="questions-title">
      <h2 id="questions-title">{QUESTIONS_TITLE}</h2>
      <div className="questions__list">
        {QUESTIONS.map((entry, index) => (
          <details key={entry.question} name="questions" open={index === 0}>
            <summary>{entry.question}</summary>
            <p>{entry.answer}</p>
          </details>
        ))}
      </div>
    </section>
  )
}

export function Closing() {
  const ref = useReveal<HTMLElement>()
  const home = HOMES[0]
  return (
    <section ref={ref} className="closing reveal" aria-labelledby="closing-title">
      <div className="closing__words">
        <h2 id="closing-title">{CLOSING.title}</h2>
        <a className="button button--ink" href="#homes">
          {CLOSING.action}
        </a>
      </div>
      <img
        className="closing__image"
        src={home.evening.image}
        alt=""
        width={1120}
        height={900}
        loading="lazy"
        decoding="async"
      />
    </section>
  )
}
