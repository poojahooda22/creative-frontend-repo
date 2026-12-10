import { useEffect, useRef, useState } from 'react'
import { CARDS } from './cards'
import { loadFonts } from './engine/poster'
import { LOOP } from './engine/util'
import { Film } from './film'
import { Reel, REEL_SECONDS } from './reel/reel'

const STILL_TIME = 1.6
// For a visitor who prefers reduced motion, the film is one still: the wall with every card on it.
const FILM_STILL = 26.2
const FILM_LABEL = 'Token Rain B-Sides: tokens are raining on every company now. Same rain, different weather.'

export default function App() {
  const stageRef = useRef<HTMLDivElement>(null)
  const filmRef = useRef<Film | null>(null)
  const reelRef = useRef<Reel | null>(null)
  // The card picked by hand, shown as its own loop while the film is off.
  const [index, setIndex] = useState(0)
  // "Play all" plays the film: every card in turn, each arriving in the last one's place.
  const [playing, setPlaying] = useState(true)
  // The company whose turn it is in the film, or -1 between turns.
  const [turn, setTurn] = useState(-1)
  const [failure, setFailure] = useState<string | null>(null)
  // The frame loop reads these; state alone would restart the loop on every change.
  const indexRef = useRef(0)
  const playingRef = useRef(true)
  const turnRef = useRef(-1)

  useEffect(() => {
    indexRef.current = index
    playingRef.current = playing
    const film = filmRef.current
    const reel = reelRef.current
    if (film && reel && window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      if (playing) reel.draw(FILM_STILL)
      else film.draw(index, STILL_TIME)
    }
  }, [index, playing])

  useEffect(() => {
    const stage = stageRef.current
    if (!stage) return
    let cancelled = false
    let frameId = 0
    let film: Film | null = null
    let reel: Reel | null = null

    loadFonts()
      .then(() => {
        if (cancelled) return
        // 1080 by 1620 on a desktop; the design size on a phone, which keeps the frame cheap there.
        film = new Film(window.innerWidth < 640 ? 1 : 1.5)
        // Three wall cards redrawn per frame keeps the wall of nine inside a frame's time on a phone.
        reel = new Reel(film, 3)
        reel.warm()
        filmRef.current = film
        reelRef.current = reel
        stage.appendChild(film.poster.canvas)
        if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
          if (playingRef.current) reel.draw(FILM_STILL)
          else film.draw(indexRef.current, STILL_TIME)
          return
        }
        let start = -1
        let filmStart = -1
        const frame = (now: number): void => {
          if (!film || !reel) return
          // The first frame's own timestamp starts the clock; performance.now() can be later than it.
          if (start < 0) start = now
          if (playingRef.current) {
            // The film always begins at its opening, also when it is switched back on.
            if (filmStart < 0) filmStart = now
            const T = ((now - filmStart) / 1000) % REEL_SECONDS
            reel.draw(T)
            const current = reel.cardAt(T)
            if (current !== turnRef.current) {
              turnRef.current = current
              setTurn(current)
            }
          } else {
            filmStart = -1
            film.draw(indexRef.current, ((now - start) / 1000) % LOOP)
          }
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
      reel?.dispose()
      if (film) {
        film.poster.canvas.remove()
        film.dispose()
      }
      filmRef.current = null
      reelRef.current = null
    }
  }, [])

  const pick = (next: number): void => {
    setPlaying(false)
    setIndex(next)
  }

  // While the film plays, the lit button follows it; otherwise it is the card picked by hand.
  const lit = playing ? turn : index
  const label = lit >= 0 ? `${CARDS[lit].meta.name}: ${CARDS[lit].meta.caption}` : FILM_LABEL

  return (
    <main className="viewer">
      <div className="frame">
        <div ref={stageRef} className="stage" aria-label={label} role="img" />
      </div>
      {failure && <p className="failure">The cards could not start: {failure}</p>}
      <nav className="cards" aria-label="Cards">
        {CARDS.map((card, i) => (
          <button key={card.meta.slug} type="button" className="card" aria-pressed={i === lit} onClick={() => pick(i)}>
            {card.meta.name}
          </button>
        ))}
        <button type="button" className="card cycle" aria-pressed={playing} onClick={() => setPlaying((on) => !on)}>
          Play all
        </button>
      </nav>
    </main>
  )
}
