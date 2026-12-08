import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import type { ReactElement } from 'react'
import pillArt from '../assets/clay/pill.webp'
import { HERO } from '../content.ts'
import { Scene } from '../story/Scene.tsx'
import { CardFilm } from '../ui/CardFilm.tsx'
import { Asterisk, DownMark, FeatureIcon } from '../ui/marks.tsx'
import { Nav } from '../ui/Nav.tsx'
import { PICTURES, ScenePicture } from '../ui/pictures.tsx'
import '../styles/hero.css'

/** Milliseconds between one word of the headline and the next: the headline is whole 0.9 s in, as in the reference. */
const WORD_EVERY = 92

type Piece = { kind: 'word'; text: string; strong: boolean; line: 0 | 1 } | { kind: 'pill'; line: 0 }

const PIECES: Piece[] = [
  ...HERO.lineOne.map((text): Piece => ({ kind: 'word', text, strong: false, line: 0 })),
  { kind: 'pill', line: 0 },
  ...HERO.strong.map((text): Piece => ({ kind: 'word', text, strong: true, line: 1 })),
  ...HERO.rest.map((text): Piece => ({ kind: 'word', text, strong: false, line: 1 })),
]

/** How many asterisks stand in for a word that has not resolved yet. */
function placeholderLength(piece: Piece, first: boolean): number {
  if (first) return 5
  if (piece.kind === 'pill') return 3
  return Math.min(5, Math.max(1, Math.round(piece.text.length / 1.6)))
}

function Word({ text }: { text: string }): ReactElement {
  // An asterisk in the copy stands for a letter drawn as the asterisk mark.
  const [before, after] = text.split('*')
  if (after === undefined) return <>{text}</>
  return (
    <>
      {before}
      <Asterisk className="hero__letter" />
      {after}
    </>
  )
}

interface HeadlineProps {
  /** How many pieces have resolved. The next one shows as asterisks; later ones are not there yet. */
  step: number
}

function Headline({ step }: HeadlineProps): ReactElement {
  const renderPiece = (piece: Piece, index: number) => {
    if (index > step) return null
    if (index === step) {
      return (
        <span className={`hero__wait${piece.kind === 'word' && piece.strong ? ' is-strong' : ''}`} key={index}>
          {Array.from({ length: placeholderLength(piece, index === 0) }, (_, star) => (
            <Asterisk key={star} />
          ))}
        </span>
      )
    }
    if (piece.kind === 'pill') {
      return (
        <span className="hero__pill" key={index}>
          <img src={pillArt} alt="" />
        </span>
      )
    }
    return (
      <span className={`hero__word${piece.strong ? ' is-strong' : ''}`} key={index}>
        <Word text={piece.text} />
      </span>
    )
  }
  return (
    <h1 className="hero__headline" aria-label={HERO.label}>
      {[0, 1].map((line) => (
        <span className="hero__line" aria-hidden="true" key={line}>
          {PIECES.map((piece, index) => (piece.line === line ? renderPiece(piece, index) : null))}
        </span>
      ))}
    </h1>
  )
}

interface HeroProps {
  live: boolean
  /** Reduced motion: everything is in place from the start. */
  still: boolean
  /** Called when the hero starts to build, which is when the auto-play starts its clock. */
  onStarted?: () => void
  onWaitlist: () => void
}

export function Hero({ live, still, onStarted, onWaitlist }: HeroProps): ReactElement {
  const [started, setStarted] = useState(false)
  const [step, setStep] = useState(still ? PIECES.length : 0)
  // The pair in the corner comes in while the card film plays, so the film decodes it first. The
  // list is made once: the film restarts if it changes.
  const cornerRef = useRef<HTMLImageElement>(null)
  const alongside = useMemo(() => [cornerRef], [])

  const handleStart = useCallback(() => {
    setStarted(true)
    onStarted?.()
  }, [onStarted])

  useEffect(() => {
    if (!started) return
    if (still) {
      setStep(PIECES.length)
      return
    }
    const timer = window.setInterval(() => {
      setStep((current) => {
        if (current >= PIECES.length) {
          window.clearInterval(timer)
          return current
        }
        return current + 1
      })
    }, WORD_EVERY)
    return () => window.clearInterval(timer)
  }, [started, still])

  return (
    <Scene name="hero" label="Lustre, a wallet for your cards" flags={{ shown: live, live, on: started }}>
      <div className="hero__haze" />
      <div className="hero__cards">
        <div className="hero__fan">
          <CardFilm still={PICTURES.fan} alongside={alongside} skip={still} onStart={handleStart} />
        </div>
      </div>
      {/* Held to the screen's bottom right corner, not to the sheet, so its cut edges stay off screen. */}
      <ScenePicture className="hero__corner" picture={PICTURES.corner} ref={cornerRef} />
      <Nav tone="light" primary onWaitlist={onWaitlist} />
      <div className="sheet">
        <p className="hero__badge">
          <Asterisk className="hero__badge-mark" />
          <span>{HERO.badge}</span>
        </p>
        <Headline step={step} />
        <div className="hero__foot">
          <DownMark className="hero__down" />
          <ul className="hero__features">
            {HERO.features.map((feature) => (
              <li key={feature.icon}>
                <FeatureIcon kind={feature.icon} className="hero__feature-icon" />
                <span>
                  {feature.lines[0]}
                  <br />
                  {feature.lines[1]}
                </span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </Scene>
  )
}
