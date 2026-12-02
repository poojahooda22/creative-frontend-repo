import { useEffect, useRef, useState } from 'react'
import { CARDS } from './cards'
import { loadFonts } from './engine/poster'
import { LOOP } from './engine/util'
import { Film } from './film'

const STILL_TIME = 1.6

export default function App() {
  const stageRef = useRef<HTMLDivElement>(null)
  const filmRef = useRef<Film | null>(null)
  const [index, setIndex] = useState(0)
  const [cycling, setCycling] = useState(true)
  const [failure, setFailure] = useState<string | null>(null)
  // The frame loop reads these; state alone would restart the loop on every change.
  const indexRef = useRef(0)
  const cyclingRef = useRef(true)
  const loopsRef = useRef(0)

  useEffect(() => {
    indexRef.current = index
    cyclingRef.current = cycling
    const film = filmRef.current
    if (film && window.matchMedia('(prefers-reduced-motion: reduce)').matches) film.draw(index, STILL_TIME)
  }, [index, cycling])

  useEffect(() => {
    const stage = stageRef.current
    if (!stage) return
    let cancelled = false
    let frameId = 0
    let film: Film | null = null

    loadFonts()
      .then(() => {
        if (cancelled) return
        // 1080 by 1620 on a desktop; the design size on a phone, which keeps the frame cheap there.
        film = new Film(window.innerWidth < 640 ? 1 : 1.5)
        filmRef.current = film
        stage.appendChild(film.poster.canvas)
        if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
          film.draw(indexRef.current, STILL_TIME)
          return
        }
        let start = -1
        const frame = (now: number): void => {
          if (!film) return
          // The first frame's own timestamp starts the clock; performance.now() can be later than it.
          if (start < 0) start = now
          const elapsed = (now - start) / 1000
          const loops = Math.floor(elapsed / LOOP)
          if (loops !== loopsRef.current) {
            loopsRef.current = loops
            if (cyclingRef.current) setIndex((current) => (current + 1) % CARDS.length)
          }
          film.draw(indexRef.current, elapsed % LOOP)
          frameId = requestAnimationFrame(frame)
        }
        frameId = requestAnimationFrame(frame)
      })
      .catch((error: unknown) => {
        if (!cancelled) setFailure(error instanceof Error ? error.message : String(error))
      })

    return () => {
      cancelled = true
      cancelAnimationFrame(frameId)
      if (film) {
        film.poster.canvas.remove()
        film.dispose()
      }
      filmRef.current = null
    }
  }, [])

  const pick = (next: number): void => {
    setCycling(false)
    setIndex(next)
  }

  return (
    <main className="viewer">
      <div className="frame">
        <div ref={stageRef} className="stage" aria-label={`${CARDS[index].meta.name}: ${CARDS[index].meta.caption}`} role="img" />
      </div>
      {failure && <p className="failure">The cards could not start: {failure}</p>}
      <nav className="cards" aria-label="Cards">
        {CARDS.map((card, i) => (
          <button key={card.meta.slug} type="button" className="card" aria-pressed={i === index} onClick={() => pick(i)}>
            {card.meta.name}
          </button>
        ))}
        <button type="button" className="card cycle" aria-pressed={cycling} onClick={() => setCycling((on) => !on)}>
          Play all
        </button>
      </nav>
      <p className="credit">
        After{' '}
        <a href="https://x.com/double_burger_2/status/2128113772141457534" target="_blank" rel="noreferrer">
          token rain by Leo
        </a>
        . A parody: every logo belongs to its owner.
      </p>
    </main>
  )
}
