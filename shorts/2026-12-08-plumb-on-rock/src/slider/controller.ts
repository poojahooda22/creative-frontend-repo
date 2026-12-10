// Drives the slider drawn by BendSlider.tsx: pointer, wheel and keys in; every frame it moves the
// knob, bends the line, slides the scale and recolours, outside React. Frames run only while
// something is moving, so a resting slider costs nothing.

import {
  ARROW_HELD,
  ARROW_REST,
  BACKGROUND,
  BEND_DEPTH,
  BEND_REACH,
  COLOUR_REACH,
  GLOW_DISCS,
  GLOW_DISC_OFFSETS,
  GLOW_REACH,
  GREY_FROM,
  KNOB_X,
  LABEL_RIGHT,
  LABEL_VALUES,
  LAST_TICK,
  LINE_GREY,
  LINE_X,
  MAJOR_EVERY,
  MAJOR_GREY,
  MAJOR_TICK,
  MAX,
  MIN,
  MINOR_GREY,
  MINOR_TICK,
  STEP,
  TOP_Y,
  UNIT_NAMES,
  UNIT_SWAP_MS,
  VIEW,
  WHITE,
  VOLT,
  ZERO_Y,
  bend,
  clamp,
  isMajor,
  labelAlpha,
  lineX,
  mix,
  rgb,
  shownAt,
  smoothstep,
  valueAt,
  yOf,
  type Rgb,
  type WeightUnit,
} from './geometry'
import { VelocityTracker, atRest, banded, project, stepSpring, type Spring } from './physics'

/** The knob rises in 0.35 s when pressed and sinks over 0.6 s after release (reference, 7.15 s and 4.55 s). */
const PRESS_SECONDS = 0.35
const RELEASE_SECONDS = 0.6
/** Spring responses in seconds, all critically damped. */
const SETTLE_RESPONSE = 0.4
const STEP_RESPONSE = 0.26
const CATCH_UP_RESPONSE = 0.16
/** A press this close to the knob, above or below its centre, holds the knob where it was grabbed. */
const GRAB_REACH = 46
/** The wheel has no end event: a pause this long ends a trackpad scroll. */
const WHEEL_PAUSE_MS = 140
const SEGMENTS = 48
/** Ticks and labels brighten as the knob passes. */
const MINOR_NEAR: Rgb = [138, 138, 138]
const MAJOR_NEAR: Rgb = [208, 208, 208]
/** The line's own colour: the value's colour, paled towards white as in the reference (measured 0.42). */
const LINE_PALE = 0.42
/** Keys that do not count as using the keyboard, alone or held: they are how people switch windows and tabs. */
const MODIFIER_KEYS = new Set(['Alt', 'AltGraph', 'Control', 'Meta', 'Shift'])

type Mode = 'rest' | 'drag' | 'settle'

const fixed = (n: number): string => n.toFixed(2)

function part<T extends Element>(root: ParentNode, name: string): T {
  const element = root.querySelector<T>(`[data-part="${name}"]`)
  if (!element) throw new Error(`bend slider: missing part "${name}"`)
  return element
}

function parts<T extends Element>(root: ParentNode, name: string, count: number): T[] {
  const list = Array.from(root.querySelectorAll<T>(`[data-part="${name}"]`))
  if (list.length !== count) throw new Error(`bend slider: expected ${count} "${name}" parts, found ${list.length}`)
  return list
}

export class BendSliderController {
  private readonly container: HTMLElement
  private readonly hit: HTMLElement
  private readonly svg: SVGSVGElement
  private readonly line: SVGPathElement
  private readonly lineStops: SVGStopElement[]
  private readonly glowShape: SVGPathElement
  private readonly glowDiscs: SVGCircleElement[]
  private readonly glowStops: SVGStopElement[]
  private readonly ticks: SVGLineElement[]
  private readonly labels: SVGTextElement[]
  private readonly knob: SVGGElement
  private readonly knobHeld: SVGGElement
  private readonly knobRest: SVGGElement
  private readonly arrows: SVGPathElement
  private readonly focusRing: SVGCircleElement
  private readonly number: SVGTextElement
  private readonly numberValue: SVGTSpanElement
  /** The unit the numbers are shown in; the knob itself always moves in kilograms. */
  private unit: WeightUnit

  private readonly motion: Spring
  private mode: Mode = 'rest'
  private response = SETTLE_RESPONSE
  /** The knob's look, 0 resting to 1 held: moves linearly in time and is eased when drawn. */
  private held = 0
  private holding = false
  /** A press on the scale away from the knob: the knob springs to the finger before following it 1:1. */
  private catchUp = false
  private pointerId: number | null = null
  private grabValue = 0
  private grabY = 0
  private wheelRaw = 0
  private wheelTimer = 0
  /** The ring round the knob shows for keyboard focus only, never after a press. */
  private focusVisible = false
  /** Whether the page's last input was a key press rather than a pointer press. */
  private keyboardLast = false
  private readonly tracker = new VelocityTracker()
  private frame = 0
  private lastTime = -1
  private shown = Number.NaN
  private readonly tickShift = new Float64Array(LAST_TICK + 1).fill(Number.NaN)
  private readonly reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)')
  private readonly cleanups: (() => void)[] = []
  private disposed = false

  constructor(container: HTMLElement, initial: number, unit: WeightUnit) {
    this.container = container
    this.unit = unit
    this.hit = part(container, 'hit')
    this.svg = part(container, 'art')
    this.line = part(container, 'line')
    this.lineStops = parts(container, 'line-stop', 4)
    this.glowShape = part(container, 'glow-shape')
    this.glowDiscs = parts(container, 'glow-disc', GLOW_DISCS)
    this.glowStops = Array.from(part<SVGRadialGradientElement>(container, 'glow-gradient').querySelectorAll('stop'))
    this.ticks = parts(container, 'tick', LAST_TICK + 1)
    this.labels = parts(container, 'label', LABEL_VALUES.length)
    this.knob = part(container, 'knob')
    this.knobHeld = part(container, 'knob-held')
    this.knobRest = part(container, 'knob-rest')
    this.arrows = part(container, 'arrows')
    this.focusRing = part(container, 'focus-ring')
    this.number = part(container, 'number')
    this.numberValue = part(container, 'number-value')
    this.motion = { position: initial, velocity: 0, target: initial }

    this.listen('pointerdown', this.onPointerDown)
    this.listen('pointermove', this.onPointerMove)
    this.listen('pointerup', this.onPointerEnd)
    this.listen('pointercancel', this.onPointerEnd)
    this.listen('lostpointercapture', this.onPointerEnd)
    this.listen('wheel', this.onWheel, { passive: false })
    this.listen('keydown', this.onKeyDown)
    this.listen('keyup', this.onKeyUp)
    this.listen('focus', this.onFocus)
    this.listen('blur', this.onBlur)
    // Whether focus came from the keyboard is read off the last input on the whole page, not the focus
    // event: focus also comes back to the slider when its window or tab is returned to, and Chrome then
    // reports it as keyboard focus even when the slider was last pressed with a pointer.
    const onPageKey = (event: KeyboardEvent): void => {
      if (event.altKey || event.ctrlKey || event.metaKey || MODIFIER_KEYS.has(event.key)) return
      this.keyboardLast = true
    }
    const onPagePointer = (): void => {
      this.keyboardLast = false
    }
    document.addEventListener('keydown', onPageKey, true)
    document.addEventListener('pointerdown', onPagePointer, true)
    this.cleanups.push(() => {
      document.removeEventListener('keydown', onPageKey, true)
      document.removeEventListener('pointerdown', onPagePointer, true)
    })
    const onPreference = (): void => this.request()
    this.reducedMotion.addEventListener('change', onPreference)
    this.cleanups.push(() => this.reducedMotion.removeEventListener('change', onPreference))

    this.draw()
    // Shown once the digits are in their own font, so the number never jumps between faces.
    void document.fonts.ready.finally(() => {
      if (!this.disposed) this.container.dataset.ready = 'true'
    })
  }

  dispose(): void {
    this.disposed = true
    cancelAnimationFrame(this.frame)
    this.frame = 0
    window.clearTimeout(this.wheelTimer)
    for (const cleanup of this.cleanups) cleanup()
    this.cleanups.length = 0
  }

  /**
   * Shows the numbers in another unit. The knob stays where it is: the same weight, new numbers.
   * React has already written the labels' new text; the number and the labels fade in together.
   */
  setUnit(unit: WeightUnit): void {
    if (unit === this.unit) return
    this.unit = unit
    this.shown = Number.NaN // rewrite the number without a vibration
    this.draw()
    if (this.reducedMotion.matches) return
    const fade: Keyframe[] = [{ opacity: 0 }, { opacity: 1 }]
    const timing: KeyframeAnimationOptions = { duration: UNIT_SWAP_MS, easing: 'cubic-bezier(0.2, 0.8, 0.2, 1)' }
    this.number.animate(fade, timing)
    for (const label of this.labels) label.animate(fade, timing)
  }

  private listen<K extends keyof HTMLElementEventMap>(
    type: K,
    listener: (event: HTMLElementEventMap[K]) => void,
    options?: AddEventListenerOptions,
  ): void {
    this.hit.addEventListener(type, listener, options)
    this.cleanups.push(() => this.hit.removeEventListener(type, listener, options))
  }

  // ---- input -------------------------------------------------------------------------------------

  private onPointerDown = (event: PointerEvent): void => {
    if (event.pointerType === 'mouse' && event.button !== 0) return
    // A second finger is ignored, so swapping fingers mid-drag cannot make the knob jump.
    if (this.pointerId !== null) return
    event.preventDefault()
    // preventDefault stops the browser focusing the slider itself, so it is focused here, without the ring.
    this.hit.focus({ preventScroll: true })
    this.focusVisible = false
    this.hit.setPointerCapture(event.pointerId)
    window.clearTimeout(this.wheelTimer)
    this.pointerId = event.pointerId
    const pressed = this.toView(event.clientX, event.clientY)
    if (Math.abs(pressed.y - yOf(this.motion.position)) <= GRAB_REACH) {
      // On the knob: it stays where it was grabbed and moves with the finger from here.
      this.grabValue = this.motion.position
      this.catchUp = false
    } else {
      this.grabValue = valueAt(pressed.y)
      this.catchUp = !this.reducedMotion.matches
      if (!this.catchUp) this.motion.position = banded(this.grabValue, MIN, MAX)
    }
    this.grabY = event.clientY
    this.motion.target = banded(this.grabValue, MIN, MAX)
    this.motion.velocity = 0
    this.mode = 'drag'
    this.holding = true
    this.tracker.reset()
    this.tracker.add(event.timeStamp, this.motion.target)
    this.request()
  }

  private onPointerMove = (event: PointerEvent): void => {
    if (event.pointerId !== this.pointerId) return
    const next = banded(this.grabValue + (this.grabY - event.clientY) / this.unitPx(), MIN, MAX)
    this.motion.target = next
    if (!this.catchUp) this.motion.position = next
    this.tracker.add(event.timeStamp, next)
    this.request()
  }

  private onPointerEnd = (event: PointerEvent): void => {
    if (event.pointerId !== this.pointerId) return
    this.pointerId = null
    if (this.hit.hasPointerCapture(event.pointerId)) this.hit.releasePointerCapture(event.pointerId)
    this.holding = false
    if (this.catchUp) {
      // Let go before the knob reached the finger: it finishes the trip to the pressed pound.
      this.settleTo(clamp(Math.round(this.motion.target), MIN, MAX), this.motion.velocity, SETTLE_RESPONSE)
      return
    }
    const velocity = this.tracker.velocity(event.timeStamp)
    const landing = clamp(Math.round(this.motion.position + project(velocity)), MIN, MAX)
    this.settleTo(landing, velocity, SETTLE_RESPONSE)
  }

  private onWheel = (event: WheelEvent): void => {
    event.preventDefault()
    if (this.pointerId !== null || event.deltaY === 0) return
    this.holding = true
    // A mouse wheel moves in notches, one pound each; a trackpad scrolls the knob 1:1 with the fingers.
    const notch =
      event.deltaMode !== WheelEvent.DOM_DELTA_PIXEL || (Math.abs(event.deltaY) >= 50 && Number.isInteger(event.deltaY))
    if (notch) {
      const from = this.mode === 'settle' ? this.motion.target : Math.round(this.motion.position)
      this.settleTo(clamp(from - Math.sign(event.deltaY), MIN, MAX), this.motion.velocity, STEP_RESPONSE)
    } else {
      if (this.mode !== 'drag') {
        this.wheelRaw = this.motion.position
        this.mode = 'drag'
        this.catchUp = false
      }
      this.wheelRaw -= event.deltaY / this.unitPx()
      const next = banded(this.wheelRaw, MIN, MAX)
      this.motion.position = next
      this.motion.target = next
      this.motion.velocity = 0
    }
    window.clearTimeout(this.wheelTimer)
    this.wheelTimer = window.setTimeout(this.onWheelPause, WHEEL_PAUSE_MS)
    this.request()
  }

  private onWheelPause = (): void => {
    if (this.pointerId !== null) return
    this.holding = false
    if (this.mode === 'drag') this.settleTo(clamp(Math.round(this.motion.position), MIN, MAX), 0, SETTLE_RESPONSE)
    this.request()
  }

  private onKeyDown = (event: KeyboardEvent): void => {
    const from = this.mode === 'settle' ? this.motion.target : Math.round(this.motion.position)
    let target: number
    switch (event.key) {
      case 'ArrowUp':
      case 'ArrowRight':
        target = from + 1
        break
      case 'ArrowDown':
      case 'ArrowLeft':
        target = from - 1
        break
      case 'PageUp':
        target = from + MAJOR_EVERY
        break
      case 'PageDown':
        target = from - MAJOR_EVERY
        break
      case 'Home':
        target = MIN
        break
      case 'End':
        target = MAX
        break
      default:
        return
    }
    event.preventDefault()
    this.focusVisible = true
    if (this.pointerId !== null) return
    this.holding = true
    this.settleTo(clamp(target, MIN, MAX), this.motion.velocity, STEP_RESPONSE)
  }

  private onKeyUp = (): void => {
    if (this.pointerId !== null) return
    this.holding = false
    this.request()
  }

  private onFocus = (): void => {
    this.focusVisible = this.keyboardLast
    this.request()
  }

  private onBlur = (): void => {
    this.focusVisible = false
    this.holding = this.pointerId !== null
    this.request()
  }

  // ---- motion ------------------------------------------------------------------------------------

  private settleTo(target: number, velocity: number, response: number): void {
    this.catchUp = false
    this.motion.target = target
    this.motion.velocity = velocity
    this.response = response
    this.mode = 'settle'
    if (this.reducedMotion.matches) {
      this.motion.position = target
      this.motion.velocity = 0
      this.mode = 'rest'
    }
    this.request()
  }

  private request(): void {
    if (this.frame === 0 && !this.disposed) this.frame = requestAnimationFrame(this.step)
  }

  private step = (time: number): void => {
    this.frame = 0
    // The first frame after a pause has no previous one to measure from.
    const dt = this.lastTime < 0 ? 1 / 60 : Math.min((time - this.lastTime) / 1000, 1 / 20)
    this.lastTime = time
    const motion = this.motion
    let moving = false
    if (this.mode === 'settle') {
      stepSpring(motion, dt, this.response)
      if (atRest(motion)) {
        motion.position = motion.target
        motion.velocity = 0
        this.mode = 'rest'
      } else moving = true
    } else if (this.mode === 'drag' && this.catchUp) {
      stepSpring(motion, dt, CATCH_UP_RESPONSE)
      if (Math.abs(motion.target - motion.position) < 0.02) {
        motion.position = motion.target
        motion.velocity = 0
        this.catchUp = false
      } else moving = true
    }
    const goal = this.holding ? 1 : 0
    if (this.held !== goal) {
      if (this.reducedMotion.matches) this.held = goal
      else if (goal > this.held) this.held = Math.min(goal, this.held + dt / PRESS_SECONDS)
      else this.held = Math.max(goal, this.held - dt / RELEASE_SECONDS)
    }
    this.draw()
    if (moving || this.held !== goal) this.request()
    else this.lastTime = -1
  }

  // ---- drawing -----------------------------------------------------------------------------------

  private draw(): void {
    const position = this.motion.position
    const knobY = yOf(position)
    const accent = VOLT
    const colour = rgb(accent)
    const pale = mix(accent, WHITE, LINE_PALE)

    // The line, bent around the knob.
    const from = clamp(knobY - BEND_REACH, TOP_Y, ZERO_Y)
    const to = clamp(knobY + BEND_REACH, TOP_Y, ZERO_Y)
    let path = `M${fixed(lineX(TOP_Y, knobY))} ${fixed(TOP_Y)}`
    if (to > from) {
      for (let i = 0; i <= SEGMENTS; i++) {
        const y = from + ((to - from) * i) / SEGMENTS
        path += `L${fixed(lineX(y, knobY))} ${fixed(y)}`
      }
    }
    path += `L${fixed(lineX(ZERO_Y, knobY))} ${fixed(ZERO_Y)}`
    this.line.setAttribute('d', path)

    // Grey at the top, the value's colour from a little above the knob down; dimmer far below it.
    const offset = (y: number): string => clamp((y - TOP_Y) / (ZERO_Y - TOP_Y), 0, 1).toFixed(4)
    const far = mix(pale, BACKGROUND, 0.12 * clamp((ZERO_Y - knobY) / 300, 0, 1))
    const [s0, s1, s2, s3] = this.lineStops
    s0.setAttribute('offset', '0')
    s0.setAttribute('stop-color', rgb(LINE_GREY))
    s1.setAttribute('offset', offset(knobY - GREY_FROM))
    s1.setAttribute('stop-color', rgb(LINE_GREY))
    s2.setAttribute('offset', offset(knobY - COLOUR_REACH))
    s2.setAttribute('stop-color', rgb(pale))
    s3.setAttribute('offset', '1')
    s3.setAttribute('stop-color', rgb(far))

    // The glow: soft discs strung along the bent line, cut off right of it (the mask's shape; its fill
    // fades the glow out where the line ends).
    const top = knobY - GLOW_REACH
    const bottom = knobY + GLOW_REACH
    let shape = `M${VIEW.x} ${fixed(top)}L${LINE_X} ${fixed(top)}`
    for (let i = 0; i <= SEGMENTS; i++) {
      const y = knobY - BEND_REACH + (2 * BEND_REACH * i) / SEGMENTS
      shape += `L${fixed(lineX(y, knobY))} ${fixed(y)}`
    }
    shape += `L${LINE_X} ${fixed(bottom)}L${VIEW.x} ${fixed(bottom)}Z`
    this.glowShape.setAttribute('d', shape)
    GLOW_DISC_OFFSETS.forEach((dy, index) => {
      const disc = this.glowDiscs[index]
      disc.setAttribute('cx', fixed(lineX(knobY + dy, knobY)))
      disc.setAttribute('cy', fixed(knobY + dy))
    })
    for (const stop of this.glowStops) stop.setAttribute('stop-color', colour)

    // Ticks follow the bend and brighten as the knob passes.
    for (let i = 0; i <= LAST_TICK; i++) {
      const near = bend(yOf(i) - knobY)
      if (near === this.tickShift[i]) continue
      this.tickShift[i] = near
      const major = isMajor(i)
      const { left, right } = major ? MAJOR_TICK : MINOR_TICK
      const tick = this.ticks[i]
      tick.setAttribute('x1', fixed(left - BEND_DEPTH * near))
      tick.setAttribute('x2', fixed(right - BEND_DEPTH * near))
      tick.setAttribute('stroke', rgb(mix(major ? MAJOR_GREY : MINOR_GREY, major ? MAJOR_NEAR : MINOR_NEAR, near * 0.6)))
    }

    // Labels slide with the bend; the nearest grows by half and all fade with distance. The unit stays bright.
    LABEL_VALUES.forEach((value, index) => {
      const y = yOf(value)
      const near = bend(y - knobY)
      const label = this.labels[index]
      label.setAttribute('transform', `translate(${fixed(LABEL_RIGHT - BEND_DEPTH * near)} ${fixed(y)}) scale(${(1 + 0.5 * near).toFixed(4)})`)
      label.setAttribute('fill-opacity', labelAlpha(value - position).toFixed(3))
    })

    // The knob: held, a lit ring with bright arrows; resting, a flat disc with dim ones.
    const look = smoothstep(this.held)
    this.knob.setAttribute('transform', `translate(${fixed(KNOB_X)} ${fixed(knobY)})`)
    this.knobHeld.setAttribute('opacity', look.toFixed(3))
    this.knobHeld.setAttribute('transform', `scale(${(0.9 + 0.1 * look).toFixed(4)})`)
    this.knobRest.setAttribute('opacity', (1 - look).toFixed(3))
    this.arrows.setAttribute('fill', rgb(mix(ARROW_REST, ARROW_HELD, look)))
    this.focusRing.setAttribute('stroke', colour)
    this.focusRing.setAttribute('opacity', this.focusVisible ? '1' : '0')

    // The value: rides with the knob, in the value's colour.
    this.number.setAttribute('transform', `translate(0 ${fixed(knobY)})`)
    this.number.setAttribute('fill', colour)
    const value = Math.round(clamp(position, MIN, MAX))
    if (value !== this.shown) {
      const first = Number.isNaN(this.shown)
      this.shown = value
      const shown = shownAt(value, this.unit)
      this.numberValue.textContent = String(shown)
      this.hit.setAttribute('aria-valuenow', String(shown))
      this.hit.setAttribute('aria-valuetext', `${shown} ${UNIT_NAMES[this.unit]}`)
      if (!first) this.buzz()
    }
  }

  /** A short tick on each pound, where the browser can (Android; iPhone browsers have no vibration API). */
  private buzz(): void {
    if (typeof navigator.vibrate !== 'function' || !navigator.userActivation?.hasBeenActive) return
    navigator.vibrate(5)
  }

  // ---- geometry on screen ------------------------------------------------------------------------

  /** Screen pixels per drawing pixel: the SVG fits its box without stretching (xMidYMid meet). */
  private scale(rect: DOMRect): number {
    return Math.min(rect.width / VIEW.width, rect.height / VIEW.height)
  }

  private unitPx(): number {
    return this.scale(this.svg.getBoundingClientRect()) * STEP
  }

  private toView(clientX: number, clientY: number): { x: number; y: number } {
    const rect = this.svg.getBoundingClientRect()
    const scale = this.scale(rect)
    const left = rect.left + (rect.width - VIEW.width * scale) / 2
    const top = rect.top + (rect.height - VIEW.height * scale) / 2
    return { x: VIEW.x + (clientX - left) / scale, y: VIEW.y + (clientY - top) / scale }
  }
}
