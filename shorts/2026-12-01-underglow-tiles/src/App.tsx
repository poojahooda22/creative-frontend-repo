import { useEffect, useRef, useState, useSyncExternalStore } from 'react'
import type { KeyboardEvent, MouseEvent } from 'react'
import { Stage } from './stage'
import { createScene } from './scene'
import type { UnderglowScene } from './scene'
import { ACTIONS, BRAND, CREDIT, FALLBACK, HEADLINE, NAV_LINKS, PRODUCTS } from './content'

/**
 * Switches for checking the piece, read once from the address:
 * `?state=0..2` opens on that product, `?still` holds one fixed frame with no motion,
 * `?post=0` turns the bloom off.
 */
function readSwitches(): { product: number; still: boolean; bloom: boolean } {
  const params = new URLSearchParams(window.location.search)
  const requested = Number(params.get('state'))
  const product = Number.isInteger(requested) && requested >= 0 && requested < PRODUCTS.length ? requested : 0
  return { product, still: params.has('still'), bloom: params.get('post') !== '0' }
}

const SWITCHES = readSwitches()
const WIDE = '(min-width: 861px) and (orientation: landscape)'

function useMediaQuery(query: string): boolean {
  return useSyncExternalStore(
    (notify) => {
      const list = window.matchMedia(query)
      list.addEventListener('change', notify)
      return () => list.removeEventListener('change', notify)
    },
    () => window.matchMedia(query).matches,
  )
}

/** The page's links and buttons lead nowhere in this study, so they stay on the page. */
function stay(event: MouseEvent<HTMLAnchorElement>): void {
  event.preventDefault()
}

export default function App() {
  const stageRef = useRef<HTMLDivElement>(null)
  const sceneRef = useRef<UnderglowScene | null>(null)
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([])
  const [active, setActive] = useState(SWITCHES.product)
  const [failed, setFailed] = useState(false)
  // The products take turns by themselves until the visitor picks one. After that they stay put.
  const [touring, setTouring] = useState(true)
  const wide = useMediaQuery(WIDE)

  useEffect(() => {
    const container = stageRef.current
    if (!container) return
    let stage: Stage | null = null
    try {
      stage = new Stage(container, { antialias: false })
      const scene = createScene(stage, SWITCHES)
      sceneRef.current = scene
      stage.start(scene)
    } catch (error) {
      // Without WebGL 2 the page still works; it shows a flat backdrop and says why.
      console.error('Underglow Tiles could not start its WebGL scene.', error)
      stage?.dispose()
      stage = null
      setFailed(true)
    }
    return () => {
      sceneRef.current = null
      stage?.dispose()
    }
  }, [])

  useEffect(() => {
    sceneRef.current?.setProduct(active)
  }, [active])

  const show = (index: number): number => {
    const next = (index + PRODUCTS.length) % PRODUCTS.length
    setActive(next)
    return next
  }

  const choose = (index: number, focus: boolean): void => {
    setTouring(false)
    const next = show(index)
    if (focus) tabRefs.current[next]?.focus()
  }

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>): void => {
    if (event.key === 'ArrowDown' || event.key === 'ArrowRight') choose(active + 1, true)
    else if (event.key === 'ArrowUp' || event.key === 'ArrowLeft') choose(active - 1, true)
    else if (event.key === 'Home') choose(0, true)
    else if (event.key === 'End') choose(PRODUCTS.length - 1, true)
    else return
    event.preventDefault()
  }

  const product = PRODUCTS[active]
  const heroClass = ['hero', SWITCHES.still ? 'is-still' : '', failed ? 'is-flat' : ''].filter(Boolean).join(' ')

  return (
    <main className={heroClass}>
      <div ref={stageRef} className="stage" aria-hidden="true" />
      <div className="ui">
        <header className="nav">
          <a className="brand" href="#" onClick={stay}>
            <svg className="brand__mark" viewBox="0 0 24 24" aria-hidden="true">
              <path d="M3.5 2h9.2a1.5 1.5 0 0 1 1.06 2.56L4.56 13.76A1.5 1.5 0 0 1 2 12.7V3.5A1.5 1.5 0 0 1 3.5 2Z" />
              <rect x="12.5" y="12.5" width="9.5" height="9.5" rx="2.2" />
            </svg>
            <span>{BRAND}</span>
          </a>
          <nav className="nav__links" aria-label="Primary">
            {NAV_LINKS.map((label) => (
              <a key={label} href="#" onClick={stay}>
                {label}
              </a>
            ))}
          </nav>
          <div className="nav__actions">
            <a className="button button--ghost" href="#" onClick={stay}>
              {ACTIONS.console}
            </a>
            <a className="button button--solid" href="#" onClick={stay}>
              {ACTIONS.signIn}
            </a>
          </div>
        </header>

        <section className="pitch">
          <h1>{HEADLINE}</h1>
          <div className="switcher">
            <div
              className="tabs"
              role="tablist"
              aria-label="Products"
              aria-orientation={wide ? 'vertical' : 'horizontal'}
              onKeyDown={onKeyDown}
            >
              {PRODUCTS.map((entry, index) => {
                const selected = index === active
                return (
                  <button
                    key={entry.id}
                    ref={(node) => {
                      tabRefs.current[index] = node
                    }}
                    type="button"
                    role="tab"
                    id={`tab-${entry.id}`}
                    className="tab"
                    aria-selected={selected}
                    aria-controls="product-panel"
                    tabIndex={selected ? 0 : -1}
                    onClick={() => choose(index, false)}
                  >
                    <span className="tab__name">{entry.name}</span>
                    <span className="tab__line">{entry.line}</span>
                    <span className="tab__track" aria-hidden="true">
                      {selected && (
                        <span
                          className={touring ? 'tab__fill' : 'tab__fill tab__fill--held'}
                          onAnimationEnd={() => show(index + 1)}
                        />
                      )}
                    </span>
                  </button>
                )
              })}
            </div>
            <div className="panel" role="tabpanel" id="product-panel" aria-labelledby={`tab-${product.id}`}>
              <p className="panel__line">{product.line}</p>
              <a className="button button--primary" href="#" onClick={stay}>
                {ACTIONS.primary}
              </a>
            </div>
          </div>
        </section>

        <p className="credit">{failed ? FALLBACK : CREDIT}</p>
      </div>
    </main>
  )
}
