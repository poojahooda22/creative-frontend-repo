import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { CaretLeft, CaretRight } from '@phosphor-icons/react'
import { SAMPLE_MEMBER } from '../session'
import { ChartCard } from './ChartCard'
import { PortfolioCard } from './PortfolioCard'
import { Tile } from './Tile'
import { Sky } from './sky/Sky'
import stopwatch from './icons/stopwatch.webp'
import pyramid from './icons/pyramid.webp'
import bars from './icons/bars.webp'
import target from './icons/target.webp'

interface Slide {
  title: string
  /** Set when the title ends in a registered mark, which is drawn small and raised. */
  mark?: string
  body: string
}

// The reference shows the second slide; the other three are written for the other tiles.
const SLIDES: Slide[] = [
  { title: 'Intraday, minute by minute', body: 'Live candles, volume and your own price alerts for every holding, all trading day.' },
  { title: 'Introducing AutoReports 2.0', mark: '®', body: 'Powerful, self-serve product and trade analytics to help you grow your assets.' },
  { title: 'Strategies you can test', body: 'Try a rule against past prices before you trade it, and see where it wins and loses.' },
  { title: 'Goals that keep score', body: 'Set a target for your portfolio and see each week how far you have come.' },
]
const FIRST_SLIDE = 1

// The cards are drawn on a 704 x 713 artboard: the reference panel above its 215 px caption.
// The panel fills the right half of the window, so its shape follows the window. The cards and
// the caption scale together by how much of the reference's 704 x 928 fits in it, centred, and
// the sky fills the rest. When less than the reference fits, the caption keeps its full size, so
// its text stays readable and its buttons keep 24 px targets, and the cards shrink into the room
// above it.
const ART_W = 704
const ART_H = 713
const CAPTION_H = 215

/** Right half: the sky, the floating cards and the caption carousel. Decorative except the carousel. */
export default function Showcase() {
  const panelRef = useRef<HTMLDivElement>(null)
  const artRef = useRef<HTMLDivElement>(null)
  const [index, setIndex] = useState(FIRST_SLIDE)

  // Scale the artboard and the caption with the panel, before the first paint.
  useLayoutEffect(() => {
    const panel = panelRef.current
    const art = artRef.current
    if (!panel || !art) return
    const fit = () => {
      const { width, height } = panel.getBoundingClientRect()
      const fits = Math.min(width / ART_W, height / (ART_H + CAPTION_H))
      const captionScale = Math.max(1, fits)
      const room = height - CAPTION_H * captionScale
      const scale = Math.max(0, Math.min(width / ART_W, room / ART_H))
      panel.style.setProperty('--caption-scale', String(captionScale))
      art.style.setProperty('--art-scale', String(scale))
      art.style.setProperty('--art-x', `${(width - ART_W * scale) / 2}px`)
      art.style.setProperty('--art-y', `${Math.max(0, (room - ART_H * scale) / 2)}px`)
    }
    fit()
    const observer = new ResizeObserver(fit)
    observer.observe(panel)
    return () => observer.disconnect()
  }, [])

  // Pointer parallax on fine pointers: each layer drifts by its depth, eased in CSS.
  useEffect(() => {
    const panel = panelRef.current
    const art = artRef.current
    if (!panel || !art) return
    const finePointer = window.matchMedia('(pointer: fine)')
    const calm = window.matchMedia('(prefers-reduced-motion: reduce)')
    const onMove = (event: PointerEvent) => {
      if (!finePointer.matches || calm.matches || event.pointerType !== 'mouse') return
      const rect = panel.getBoundingClientRect()
      art.style.setProperty('--px', ((event.clientX - rect.left) / rect.width - 0.5).toFixed(3))
      art.style.setProperty('--py', ((event.clientY - rect.top) / rect.height - 0.5).toFixed(3))
    }
    const onLeave = () => {
      art.style.setProperty('--px', '0')
      art.style.setProperty('--py', '0')
    }
    panel.addEventListener('pointermove', onMove)
    panel.addEventListener('pointerleave', onLeave)
    return () => {
      panel.removeEventListener('pointermove', onMove)
      panel.removeEventListener('pointerleave', onLeave)
    }
  }, [])

  const go = (next: number) => setIndex((next + SLIDES.length) % SLIDES.length)

  return (
    <aside className="showcase" aria-label="What’s new in Prismo">
      <div className="panel" ref={panelRef}>
        <Sky />
        <div className="art" ref={artRef} aria-hidden="true">
          <div className="layer layer--chart">
            <ChartCard />
          </div>
          <div className="layer layer--card">
            <PortfolioCard name={SAMPLE_MEMBER.name} handle={SAMPLE_MEMBER.handle} />
          </div>
          <div className="layer layer--intraday">
            <Tile className="tile--intraday" label="Intraday" icon={stopwatch} />
          </div>
          <div className="layer layer--strategies">
            <Tile className="tile--strategies" label="Strategies" icon={pyramid} />
          </div>
          <div className="layer layer--charts">
            <Tile className="tile--charts" label="Charts" icon={bars} />
          </div>
          <div className="layer layer--goals">
            <Tile className="tile--goals" label="Goals" icon={target} />
          </div>
        </div>
        <section className="caption" aria-roledescription="carousel" aria-label="Features">
          <div className="caption__slides" aria-live="polite">
            {SLIDES.map((slide, i) => (
              <div
                key={slide.title}
                className="caption__slide"
                role="group"
                aria-roledescription="slide"
                aria-label={`${i + 1} of ${SLIDES.length}`}
                data-state={i === index ? 'current' : i < index ? 'before' : 'after'}
                aria-hidden={i === index ? undefined : true}
                inert={i !== index}
              >
                <h2 className="caption__title">
                  {slide.title}
                  {slide.mark ? <span className="caption__mark">{slide.mark}</span> : null}
                </h2>
                <p className="caption__body">{slide.body}</p>
              </div>
            ))}
          </div>
          <div className="caption__nav">
            <button className="caption__arrow" type="button" aria-label="Previous slide" onClick={() => go(index - 1)}>
              <CaretLeft size={16} weight="bold" aria-hidden="true" />
            </button>
            <div className="caption__dots">
              {SLIDES.map((slide, i) => (
                <button
                  key={slide.title}
                  className="caption__dot"
                  type="button"
                  aria-label={`Slide ${i + 1}: ${slide.title}`}
                  aria-current={i === index ? 'true' : undefined}
                  onClick={() => go(i)}
                />
              ))}
            </div>
            <button className="caption__arrow" type="button" aria-label="Next slide" onClick={() => go(index + 1)}>
              <CaretRight size={16} weight="bold" aria-hidden="true" />
            </button>
          </div>
        </section>
      </div>
    </aside>
  )
}
