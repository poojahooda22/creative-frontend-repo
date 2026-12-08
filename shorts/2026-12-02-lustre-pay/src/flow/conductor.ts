import { outCubic, smooth } from '../engine/util'
import { World } from '../engine/world'
import { PHASES } from './content'
import type { Moment, Phase } from './model'
import { WeatherScene } from './weather'

/** What one phone shows at one instant. */
export interface Frame {
  moment: Moment
  /** 0 to 1: how far a recorded finger is pressed down on the main button. */
  press: number
}

// The scene is drawn larger than the canvas it lands in, then scaled down, for cleaner thin lines.
const OVERSAMPLE = 1.5
const MAX_CANVAS = 1600
/** Seconds into a phase after which nothing on the phone is still moving. While checking, the rain never rests. */
const REST_AFTER: Record<Phase, number> = { review: 0.7, checking: Infinity, paid: 2.6, failed: 1.1, offline: 0.7 }

/** With reduced motion a phase is shown already settled: no fall, no fade, no hop. */
function settled(frame: Frame): Frame {
  const { moment } = frame
  const moving = moment.phase === 'checking' || moment.phase === 'offline'
  return { press: 0, moment: { ...moment, since: 30, rain: moving ? 1.1 : moment.rain + 30, ghost: null } }
}

/** Paints one phone: the weather into its canvas, and the screen's blocks in and out. */
export class PhoneView {
  private readonly canvas: HTMLCanvasElement
  private readonly g: CanvasRenderingContext2D
  private readonly weather: WeatherScene
  private readonly blocks: Record<Phase, HTMLElement[]>
  private readonly steps: HTMLElement[]
  private readonly tick: SVGGeometryElement | null
  private readonly touch: HTMLElement | null
  private readonly buttons: HTMLElement[]
  private readonly world: World
  private readonly frameAt: (t: number) => Frame
  private readonly onPhase: (phase: Phase) => void
  private readonly resize: ResizeObserver
  private phase: Phase | null = null
  private drawn = ''
  private width = 2
  private height = 2
  private stale = true

  constructor(root: HTMLElement, world: World, frameAt: (t: number) => Frame, onPhase: (phase: Phase) => void) {
    const canvas = root.querySelector('canvas')
    if (!canvas) throw new Error('PhoneView: the screen has no canvas')
    const g = canvas.getContext('2d')
    if (!g) throw new Error('PhoneView: no 2D context')
    this.canvas = canvas
    this.g = g
    this.world = world
    this.frameAt = frameAt
    this.onPhase = onPhase
    this.weather = new WeatherScene(world)
    const all = (selector: string): HTMLElement[] => Array.from(root.querySelectorAll<HTMLElement>(selector))
    this.blocks = Object.fromEntries(PHASES.map((phase) => [phase, all(`[data-phase="${phase}"]`)])) as Record<Phase, HTMLElement[]>
    this.steps = all('[data-step]')
    this.tick = root.querySelector<SVGGeometryElement>('[data-tick]')
    this.touch = root.querySelector<HTMLElement>('[data-touch]')
    this.buttons = all('[data-press]')
    // The canvas is measured when its box changes, not every frame.
    this.resize = new ResizeObserver(() => this.invalidate())
    this.resize.observe(canvas)
  }

  /** The canvas may have changed size on screen; measure it again before the next painting. */
  invalidate(): void {
    this.stale = true
  }

  paint(t: number, reduced: boolean): void {
    const frame = reduced ? settled(this.frameAt(t)) : this.frameAt(t)
    const { moment, press } = frame
    if (moment.phase !== this.phase) {
      this.phase = moment.phase
      this.onPhase(moment.phase)
    }

    if (this.stale) {
      this.stale = false
      const box = this.canvas.getBoundingClientRect()
      // Two device pixels per CSS pixel is the most the canvas is given, however dense the screen.
      const density = Math.min(window.devicePixelRatio || 1, 2)
      const shrink = Math.min(1, MAX_CANVAS / Math.max(1, box.width * density))
      this.width = Math.max(2, Math.round(box.width * density * shrink))
      this.height = Math.max(2, Math.round(box.height * density * shrink))
    }
    const { width, height } = this
    // Once a phase has come to rest, one painting is enough until the phase or the size changes.
    // A page that redraws a still picture sixty times a second spends battery on nothing.
    const resting = reduced || (press === 0 && moment.since > REST_AFTER[moment.phase])
    const signature = `${moment.phase}:${width}x${height}`
    if (resting && signature === this.drawn) return
    this.drawn = resting ? signature : ''

    if (this.canvas.width !== width || this.canvas.height !== height) {
      this.canvas.width = width
      this.canvas.height = height
    }
    this.world.frame(Math.round(width * OVERSAMPLE), Math.round(height * OVERSAMPLE))
    this.weather.draw(moment)
    this.world.render(this.weather.scene)
    this.g.clearRect(0, 0, width, height)
    this.g.imageSmoothingQuality = 'high'
    this.g.drawImage(this.world.renderer.domElement, 0, 0, width, height)

    // The block for the new phase rises in; the one before it fades out underneath.
    // One after the other: the old block is gone before the new one starts, so two headings never overlap.
    const leave = 1 - smooth(0, 0.12, moment.since)
    const enter = outCubic((moment.since - 0.12) / 0.4)
    for (const phase of PHASES) {
      const shown = phase === moment.phase ? enter : phase === moment.previous ? leave : 0
      for (const element of this.blocks[phase]) {
        element.style.opacity = shown.toFixed(3)
        element.style.visibility = shown > 0.002 ? 'visible' : 'hidden'
        element.style.transform = phase === moment.phase ? `translateY(${((1 - enter) * 10).toFixed(2)}px)` : 'none'
      }
    }

    // While checking, the first line gives way to the second.
    // It stays on its last line while the block fades out, so the words do not change on the way off.
    const second = moment.phase === 'checking' ? smooth(1.1, 1.35, moment.since) : moment.previous === 'checking' ? 1 : 0
    this.steps.forEach((element, index) => {
      element.style.opacity = (index === 0 ? 1 - second : second).toFixed(3)
    })
    if (this.tick) this.tick.style.strokeDashoffset = (moment.phase === 'paid' ? 1 - smooth(0.12, 0.5, moment.since) : 1).toFixed(3)

    if (this.touch) {
      this.touch.style.opacity = (press * 0.5).toFixed(3)
      this.touch.style.transform = `translate(-50%, -50%) scale(${(0.6 + 0.4 * press).toFixed(3)})`
    }
    for (const button of this.buttons) button.style.scale = press > 0.001 ? (1 - 0.03 * press).toFixed(4) : ''
  }

  dispose(): void {
    this.resize.disconnect()
    this.weather.dispose()
  }
}

/** One renderer and one clock for every phone on the page. */
export class Conductor {
  readonly world = new World()
  readonly reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  /** Seconds on the flow clock. Taps are stamped with it. */
  time = 0
  private readonly phones = new Set<PhoneView>()
  private frameId = 0
  private start = -1
  private held = false

  add(phone: PhoneView): void {
    this.phones.add(phone)
  }

  remove(phone: PhoneView): void {
    this.phones.delete(phone)
  }

  /** The stage was scaled or resized: every phone measures its canvas again. */
  invalidate(): void {
    for (const phone of this.phones) phone.invalidate()
  }

  run(): void {
    const frame = (now: number): void => {
      if (this.held) return
      // The first frame's own timestamp starts the clock; performance.now() can be later than it.
      if (this.start < 0) this.start = now
      this.time = (now - this.start) / 1000
      this.paint()
      this.frameId = requestAnimationFrame(frame)
    }
    this.frameId = requestAnimationFrame(frame)
  }

  /** Stop the clock and show one exact instant. Recording drives the page this way. */
  seek(t: number): void {
    this.held = true
    cancelAnimationFrame(this.frameId)
    this.time = t
    this.paint()
  }

  private paint(): void {
    for (const phone of this.phones) phone.paint(this.time, this.reduced)
  }

  dispose(): void {
    this.held = true
    cancelAnimationFrame(this.frameId)
    this.world.dispose()
  }
}
