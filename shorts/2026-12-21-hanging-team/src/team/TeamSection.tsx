// A team section: people's cards hanging from a wire, an endless row when there are more than fit. React renders
// the markup once; the Rig moves it.
import { useEffect, useMemo, useRef, useState, type MouseEvent } from 'react'
import { ArrowUpRight, ArrowUUpLeft, Crosshair, Pause, Play } from '@phosphor-icons/react'
import { Rig, type CardNodes } from './rig'
import { qrPath } from './qr'
import type { Person } from './people'

interface TeamSectionProps {
  people: readonly Person[]
}

const pad2 = (n: number) => String(n).padStart(2, '0')

function pick<T extends Element>(scope: Element, selector: string): T {
  const found = scope.querySelector<T>(selector)
  if (!found) throw new Error(`TeamSection: ${selector} is missing from a card`)
  return found
}

export function TeamSection({ people }: TeamSectionProps) {
  const rootRef = useRef<HTMLDivElement>(null)
  const stageRef = useRef<HTMLDivElement>(null)
  const wireRef = useRef<SVGSVGElement>(null)
  const rigRef = useRef<Rig | null>(null)
  const focusAfterFlip = useRef<number | null>(null)
  const [flipped, setFlipped] = useState<readonly boolean[]>(() => people.map(() => false))
  // With reduced motion the endless row starts still; the footer's button moves it.
  const [paused, setPaused] = useState(() => window.matchMedia('(prefers-reduced-motion: reduce)').matches)
  const codes = useMemo(() => people.map((p) => qrPath(`mailto:${p.email}`)), [people])

  useEffect(() => {
    const root = rootRef.current
    const stage = stageRef.current
    const wireSvg = wireRef.current
    if (!root || !stage || !wireSvg) return
    const cards: CardNodes[] = [...stage.querySelectorAll<HTMLElement>('[data-hanger]')].map((hanger) => ({
      hanger,
      string: pick<HTMLElement>(hanger, '[data-string]'),
      badge: pick<HTMLElement>(hanger, '[data-badge]'),
      card: pick<HTMLElement>(hanger, '[data-card]'),
      front: pick<HTMLElement>(hanger, '[data-front]'),
      back: pick<HTMLElement>(hanger, '[data-back]'),
      foil: pick<HTMLCanvasElement>(hanger, '[data-foil]'),
    }))
    const rig = new Rig({
      root,
      stage,
      wireSvg,
      cards,
      onFlip: (index, value) => setFlipped((prev) => prev.map((v, i) => (i === index ? value : v))),
    })
    rigRef.current = rig
    // Checks and films wait for this: fonts in and the rig's first frame drawn.
    let cancelled = false
    void document.fonts.ready.then(() =>
      requestAnimationFrame(() => {
        if (!cancelled) document.documentElement.dataset.ready = 'true'
      }),
    )
    return () => {
      cancelled = true
      rig.dispose()
      rigRef.current = null
    }
  }, [people])

  // Runs after the rig is made (and remade), so a new rig starts in the button's state.
  useEffect(() => {
    rigRef.current?.setPaused(paused)
  }, [paused, people])

  // After a flip made from the keyboard, focus moves to the control on the side that now faces the viewer.
  useEffect(() => {
    const index = focusAfterFlip.current
    focusAfterFlip.current = null
    if (index === null) return
    const hanger = stageRef.current?.querySelectorAll<HTMLElement>('[data-hanger]')[index]
    const target = hanger?.querySelector<HTMLButtonElement>(flipped[index] ? '[data-back] [data-turn]' : '[data-front] [data-turn]')
    target?.focus({ preventScroll: true })
  }, [flipped])

  const onCardClick = (index: number) => (e: MouseEvent<HTMLElement>) => {
    // A mouse turns a card by hovering it (the Rig); a tap, a pen or the keyboard turn it here. The email link
    // opens mail.
    if (e.nativeEvent instanceof PointerEvent && e.nativeEvent.pointerType === 'mouse') return
    if ((e.target as Element).closest('a')) return
    const card = e.currentTarget
    if (card.contains(document.activeElement) && document.activeElement !== card) focusAfterFlip.current = index
    rigRef.current?.flip(index)
  }

  return (
    <section className="team" aria-labelledby="team-title">
      <header className="team-head">
        <div>
          <p className="eyebrow">
            <span className="dot dot-lilac" aria-hidden="true" />
            Our studio · The people
          </p>
          <h2 id="team-title">
            <span>Meet the people</span>
            <span className="soft">behind the work.</span>
          </h2>
        </div>
        <div className="team-aside">
          <p>Different minds, shared curiosity. A small team making thoughtful things together.</p>
          <p className="eyebrow">
            <span className="dot dot-green" aria-hidden="true" />
            {pad2(people.length)} people, one team
          </p>
        </div>
      </header>

      <div className="rig" ref={rootRef}>
        <div className="stage" ref={stageRef}>
          <svg className="wires" ref={wireRef} aria-hidden="true" />
          {people.map((p, i) => {
            const isBack = flipped[i] ?? false
            const code = codes[i]
            return (
              <div className="hanger" data-hanger key={p.email}>
                <div className="hook" aria-hidden="true" />
                <div className="string" data-string aria-hidden="true" />
                <div className="badge" data-badge>
                  <div
                    className="card"
                    data-card
                    role="group"
                    aria-label={`${p.name}, ${p.role}`}
                    style={{ ['--tint' as string]: p.tint }}
                    onClick={onCardClick(i)}
                    onFocus={() => rigRef.current?.reveal(i)}
                  >
                    <div className="face front" data-front inert={isBack} aria-hidden={isBack}>
                      <div className="row meta">
                        <span>People · Studio</span>
                        <span>#{pad2(i + 1)}</span>
                      </div>
                      <div className="photo">
                        <img className="photo-img" src={p.image} alt="" draggable={false} />
                      </div>
                      <h3 className="name">{p.name}</h3>
                      <p className="role">{p.role}</p>
                      <div className="rule" />
                      <button type="button" className="row turn" data-turn aria-label={`View ${p.name}'s profile`}>
                        <span>View profile</span>
                        <span className="go" aria-hidden="true">
                          <ArrowUpRight weight="bold" />
                        </span>
                      </button>
                    </div>
                    <div className="face back" data-back inert={!isBack} aria-hidden={!isBack}>
                      <canvas className="foil" data-foil aria-hidden="true" />
                      <div className="back-inner">
                        <div className="row meta">
                          <span>Profile / {pad2(i + 1)}</span>
                          <button type="button" className="return" data-turn aria-label={`Back to ${p.name}'s card`}>
                            <ArrowUUpLeft weight="bold" />
                          </button>
                        </div>
                        <div className="id">
                          <span className="mini">
                            <img src={p.image} alt="" draggable={false} />
                          </span>
                          <div>
                            <p className="bname">{p.name}</p>
                            <p className="brole">{p.role}</p>
                          </div>
                        </div>
                        <p className="where">
                          <Crosshair weight="regular" aria-hidden="true" />
                          {p.location}
                        </p>
                        <p className="bio">{p.bio}</p>
                        <p className="label">Selected projects</p>
                        <ul className="projects">
                          {p.projects.map((x) => (
                            <li key={x}>{x}</li>
                          ))}
                        </ul>
                        <div className="connect">
                          <div>
                            <p className="label">Let's connect</p>
                            <a className="mail" href={`mailto:${p.email}`}>
                              {p.email}
                            </a>
                          </div>
                          {code && (
                            <figure className="qr">
                              <svg viewBox={`-1 -1 ${code.size + 2} ${code.size + 2}`} shapeRendering="crispEdges" role="img" aria-label={`QR code for ${p.email}`}>
                                <path d={code.d} />
                              </svg>
                              <figcaption>Scan me</figcaption>
                            </figure>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                  <svg className="clip" viewBox="0 0 16 16" aria-hidden="true">
                    <path className="clip-loop" d="M5.2 7.2V5.4a2.8 2.8 0 0 1 5.6 0v1.8" />
                    <rect className="clip-body" x="2.6" y="7" width="10.8" height="7.4" rx="2.2" />
                    <circle className="clip-hole" cx="8" cy="10.7" r="1.25" />
                  </svg>
                </div>
              </div>
            )
          })}
        </div>
      </div>

      <footer className="team-foot">
        <span>The people make the work.</span>
        <div className="foot-end">
          <span>Hover or tap a card to turn it</span>
          <button type="button" className="loop-toggle" onClick={() => setPaused((v) => !v)}>
            {paused ? <Play weight="fill" aria-hidden="true" /> : <Pause weight="fill" aria-hidden="true" />}
            {paused ? 'Play' : 'Pause'}
          </button>
        </div>
      </footer>
    </section>
  )
}
