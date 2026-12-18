// A card with two states, `a` and `b`. Tapping the shown state's button (any element marked
// data-wave-button) sends the dither wave out from that button and brings in the other state under it.
// The wave is drawn on a canvas over the card (DitherLayer); two radial masks swap the content, the old
// state showing outside the dense front and the new one fading in behind the band's tail; content marked
// data-ghost splits into coloured copies as the wave passes.
// Everything is driven from performance.now() and requestAnimationFrame, so the film's virtual clock
// steps it frame by frame.
import { useEffect, useImperativeHandle, useRef, type MouseEvent, type ReactNode, type Ref } from 'react'
import { PRESS_END, WAVE_END, ghost, origin, reach, revealRadii, type GhostKind, type Rgb, type WaveShape } from './field'
import { DitherLayer } from './layer'

export type Face = 'a' | 'b'

export interface WaveCardHandle {
  /** Taps the shown state's button. Returns false while a wave is still running. */
  tap(): boolean
  /** Stops any wave and shows a state at rest. */
  reset(face: Face): void
  face(): Face
  busy(): boolean
}

interface WaveCardProps {
  ref?: Ref<WaveCardHandle>
  className: string
  label: string
  /** The wave's colours from its front to its tail. */
  palette: readonly Rgb[]
  /** The card's own colour, used for the holes punched into the button. */
  surface?: Rgb
  /** With reduced motion a tap swaps the state at once, with no wave. */
  reduced: boolean
  a: ReactNode
  b: ReactNode
}

interface Ghost {
  el: HTMLElement
  /** Distance from the button, and the direction from it to the content: the fringe runs along it. */
  d: number
  ux: number
  uy: number
  /** Part of the state being replaced (true) or of the state coming in. */
  old: boolean
  kind: GhostKind
  /** The step last written, so a frame only restyles content whose fringe actually changed. */
  shown: number
}

interface Run {
  t0: number
  from: Face
  shape: WaveShape
  far: number
  button: HTMLElement
  ghosts: Ghost[]
  frame: number
  hadFocus: boolean
}

const SURFACE: Rgb = [26, 26, 26]
const FACES: readonly Face[] = ['a', 'b']
const other = (face: Face): Face => (face === 'a' ? 'b' : 'a')

export function WaveCard({ ref, className, label, palette, surface = SURFACE, reduced, a, b }: WaveCardProps) {
  const root = useRef<HTMLElement>(null)
  const canvas = useRef<HTMLCanvasElement>(null)
  const layer = useRef<DitherLayer | null>(null)
  const shown = useRef<Face>('a')
  const run = useRef<Run | null>(null)

  const faceEl = (face: Face) => root.current?.querySelector<HTMLElement>(`[data-face-id="${face}"]`) ?? null
  const buttonOf = (face: Face) => faceEl(face)?.querySelector<HTMLElement>('[data-wave-button]') ?? null

  /** Shows one state at rest: the other is hidden from sight, the pointer and assistive tech. */
  const settle = (face: Face) => {
    const el = root.current
    if (!el) return
    shown.current = face
    el.dataset.face = face
    delete el.dataset.phase
    for (const f of FACES) {
      const fe = faceEl(f)
      if (!fe) continue
      fe.inert = f !== face
      fe.setAttribute('aria-hidden', String(f !== face))
    }
  }

  const clean = (r: Run) => {
    cancelAnimationFrame(r.frame)
    delete r.button.dataset.pressed
    delete r.button.dataset.dissolved
    for (const g of r.ghosts) {
      for (const name of ['--gx', '--gy', '--ga']) g.el.style.removeProperty(name)
    }
    root.current?.style.removeProperty('--wo')
    root.current?.style.removeProperty('--wn')
    layer.current?.clear()
    run.current = null
  }

  const finish = (r: Run) => {
    clean(r)
    const to = other(r.from)
    settle(to)
    if (r.hadFocus) buttonOf(to)?.focus({ preventScroll: true })
  }

  const tap = (): boolean => {
    const el = root.current
    if (!el || run.current) return false
    const from = shown.current
    const button = buttonOf(from)
    if (!button) return false
    const hadFocus = document.activeElement === button
    if (reduced) {
      settle(other(from))
      if (hadFocus) buttonOf(other(from))?.focus({ preventScroll: true })
      return true
    }
    // Measure in the card's own layout px: the stage may be scaled to the window.
    const box = el.getBoundingClientRect()
    const k = box.width / el.offsetWidth || 1
    const bb = button.getBoundingClientRect()
    const shape: WaveShape = {
      w: el.offsetWidth,
      h: el.offsetHeight,
      r: parseFloat(getComputedStyle(el).borderTopLeftRadius) || 0,
      button: { x: (bb.left - box.left) / k, y: (bb.top - box.top) / k, w: bb.width / k, h: bb.height / k, r: bb.height / k / 2 },
    }
    layer.current?.resize(shape.w, shape.h, window.devicePixelRatio * k)
    const o = origin(shape)
    const ghosts = Array.from(el.querySelectorAll<HTMLElement>('[data-ghost]'), (g): Ghost => {
      const r = g.getBoundingClientRect()
      const dx = (r.left + r.width / 2 - box.left) / k - o.x
      const dy = (r.top + r.height / 2 - box.top) / k - o.y
      const d = Math.hypot(dx, dy)
      const old = g.closest('[data-face-id]')?.getAttribute('data-face-id') === from
      const kind: GhostKind = g.dataset.ghost === 'art' ? 'art' : 'text'
      // How strongly the fringe shows: fully for the old state, lightly for the new state's text.
      g.style.setProperty('--ga', String(ghost(0, 1, d, old, kind).strength))
      return { el: g, d, ux: d > 0 ? dx / d : 0, uy: d > 0 ? dy / d : 0, old, kind, shown: -1 }
    })

    el.dataset.phase = 'wave'
    el.style.setProperty('--wx', `${o.x}px`)
    el.style.setProperty('--wy', `${o.y}px`)
    el.style.setProperty('--wo', '0px')
    el.style.setProperty('--wn', '0px')
    // Nothing is clickable while the wave runs; settle() opens the new state.
    for (const f of FACES) {
      const fe = faceEl(f)
      if (fe) fe.inert = true
    }
    button.dataset.pressed = ''

    const r: Run = { t0: performance.now(), from, shape, far: reach(shape), button, ghosts, frame: 0, hadFocus }
    run.current = r
    const step = () => {
      const tau = (performance.now() - r.t0) / 1000
      if (tau >= PRESS_END) r.button.dataset.dissolved = ''
      const reveal = revealRadii(tau, r.far)
      el.style.setProperty('--wo', `${reveal.old.toFixed(2)}px`)
      el.style.setProperty('--wn', `${reveal.next.toFixed(2)}px`)
      for (const g of r.ghosts) {
        // Quarter-pixel steps: the fringe holds still for most of the wave, so most frames restyle nothing.
        const step = Math.round(ghost(tau, r.far, g.d, g.old, g.kind).step * 4) / 4
        if (step === g.shown) continue
        g.shown = step
        g.el.style.setProperty('--gx', (g.ux * step).toFixed(2))
        g.el.style.setProperty('--gy', (g.uy * step).toFixed(2))
      }
      layer.current?.draw(r.shape, palette, surface, tau)
      if (tau >= WAVE_END) {
        finish(r)
        return
      }
      r.frame = requestAnimationFrame(step)
    }
    r.frame = requestAnimationFrame(step)
    return true
  }

  const reset = (face: Face) => {
    if (run.current) clean(run.current)
    settle(face)
  }

  useImperativeHandle(ref, () => ({ tap, reset, face: () => shown.current, busy: () => run.current !== null }))

  useEffect(() => {
    const c = canvas.current
    if (!c) return
    layer.current = new DitherLayer(c)
    settle('a')
    return () => {
      if (run.current) clean(run.current)
      layer.current = null
    }
    // Mount only: settle and clean read refs, not props.
  }, [])

  const onClick = (event: MouseEvent<HTMLElement>) => {
    if (!(event.target instanceof Element)) return
    const target = event.target.closest('[data-wave-button]')
    if (target && target === buttonOf(shown.current)) tap()
  }

  return (
    <article ref={root} className={`wave-card ${className}`} aria-label={label} onClick={onClick}>
      <div className="wave-card__face" data-face-id="a">
        {a}
      </div>
      <div className="wave-card__face" data-face-id="b">
        {b}
      </div>
      <canvas ref={canvas} className="wave-card__dither" aria-hidden="true" />
    </article>
  )
}
