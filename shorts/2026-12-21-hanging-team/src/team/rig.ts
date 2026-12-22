// The rig: cards hanging from sagging wires, moved outside React on one requestAnimationFrame loop.
// Each card is a stiff, springy pendulum (a rotation about its hook on the wire), pushed by how fast the cursor
// moves sideways across it and tilted a little towards it in 3D. A mouse over a card turns it to its back and
// turns it again when it leaves; a tap or the keyboard turns it too. The backs' foil is drawn by one shared
// WebGL2 context (HoloRenderer).
//
// A team too large to fit between the section's edges becomes an endless row: the hooks slide along the wire,
// out of sight past one edge and back in at the other, and the row eases to a stop while someone is looking at
// a card (the mouse on a card, a card turned to its back, keyboard focus in a card) or the row is paused.
import { HoloRenderer } from './holo'

/** Measured on the reference's card at full size: 1.415 times as tall as it is wide. */
export const CARD = { width: 216, height: 306 } as const

/** One wire's worth of layout, in design px. */
interface RowKind {
  /** Design height of the stage. */
  height: number
  /** The stage is never narrower than this, so at least this much of each row shows. */
  minWidth: number
  /** Distance between neighbouring hooks. */
  spacing: number
  /** How far the middle of a wire hangs below its ends. */
  sag: number
  /** Each wire's height at its ends, top to bottom. */
  wires: readonly number[]
  /** String lengths from the wire to the clip, used in turn along a row. */
  strings: readonly number[]
}

/**
 * The row of four as measured on the reference at its 1200 px design width (hooks about 256 px apart, strings
 * of 34, 96, 66 and 92 px), and two wires for phones and tall windows.
 */
export const ROWS: { one: RowKind; two: RowKind } = {
  one: { height: 500, minWidth: 1000, spacing: 256, sag: 18, wires: [40], strings: [34, 96, 66, 92, 52, 80] },
  two: { height: 930, minWidth: 540, spacing: 236, sag: 14, wires: [34, 494], strings: [34, 70, 60, 34, 52, 44] },
}

/**
 * Measured on the reference film, every 0.1 s: a card the cursor moves over leans 5 to 8° and springs back
 * quickly, a fast sweep throws a card 15 to 20° and it settles within about a second, the cards nobody touches
 * hang still, and a card turns over in about 0.2 s, edge on 0.1 s after the cursor enters it.
 */
export const MOTION = {
  /** g / L, rad/s² per rad: a stiff string, one swing about every 0.57 s. */
  gravity: 120,
  /** Angular damping, 1/s: lively (a damping ratio of 0.2), a swing settles in about 1.3 s. */
  damping: 4.5,
  /** Largest swing either way, rad (22°). */
  maxSwing: 0.38,
  /** Angular acceleration per px/s of sideways cursor speed, times the lever (check/motion.mjs: 0.02 leaned a card
   * 3.7° on a slow move and 7 to 9° on a fast sweep, 0.038 4.6° and 12 to 15°). */
  push: 0.044,
  /** How far outside a card the cursor still pushes it, design px. */
  reach: 18,
  /** Hover tilt towards the cursor. */
  tiltMax: 8,
  tiltStiffness: 220,
  tiltDamping: 24,
  /** The flip: a quick spring (a damping ratio of 0.67) that overshoots by about 5%, round in about 0.2 s. */
  flipStiffness: 800,
  flipDamping: 38,
  /** A flip also swings the card a little, rad/s. */
  flipKick: 1.1,
  /** The endless row's drift, design px/s: a card crosses a 1000 px row in about 28 s. */
  drift: 36,
  /** How quickly the row reaches its speed or stops, 1/s (most of the way in about half a second). */
  driftEase: 4,
  /** Swing per design px/s² of the hooks' acceleration, which counts up to `inertiaMax`: stopping the row swings
   * the cards on a few degrees. */
  inertia: 0.05,
  inertiaMax: 300,
  /** A card reached with the keyboard slides into view on a critically damped spring (about half a second). */
  seekStiffness: 60,
} as const

/** A card is out of sight this far past an edge (half a card and room for its swing), design px. */
const HIDE = CARD.width / 2 + 40

export interface CardNodes {
  hanger: HTMLElement
  string: HTMLElement
  badge: HTMLElement
  card: HTMLElement
  front: HTMLElement
  back: HTMLElement
  foil: HTMLCanvasElement
}

interface CardState {
  nodes: CardNodes
  index: number
  row: number
  /** Place along its row. */
  slot: number
  ax: number
  ay: number
  string: number
  theta: number
  omega: number
  tiltX: number
  tiltXv: number
  tiltY: number
  tiltYv: number
  flip: number
  flipV: number
  flipped: boolean
  /** Turned by the mouse being over it: it turns back when the mouse leaves. */
  hoverFlipped: boolean
  hover: boolean
  u: number
  v: number
  seed: number
  showingBack: boolean
}

interface RowState {
  y: number
  sag: number
  /** +1 drifts right, -1 left. */
  dir: 1 | -1
  count: number
  /** Hook spacing in use, design px (stretched when a few cards must still loop out of sight). */
  spacing: number
  /** Loop length (count × spacing); 0 when the row fits and hangs still. */
  length: number
  /** Where slot 0 is, design px. */
  offset: number
  /** Current drift, design px/s. */
  speed: number
  /** An offset the row is sliding to, to show a card reached with the keyboard. */
  seek: number | null
}

export interface RigOptions {
  root: HTMLElement
  stage: HTMLElement
  wireSvg: SVGSVGElement
  cards: readonly CardNodes[]
  onFlip: (index: number, flipped: boolean) => void
}

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v))
const SVG = 'http://www.w3.org/2000/svg'

export class Rig {
  private readonly holo = new HoloRenderer()
  private readonly states: CardState[]
  private rows: RowState[] = []
  private kind: RowKind | null = null
  private scale = 1
  /** Stage width, design px: the text column the cards hang across. */
  private width = 0
  private paused = false
  private focusInside = false
  private raf = 0
  private last = 0
  private time = 0
  private visible = true
  private readonly pointer = { x: -1e4, y: -1e4, vx: 0, inside: false, at: 0, type: '' }
  private readonly reduce = window.matchMedia('(prefers-reduced-motion: reduce)')
  private readonly resizeObserver: ResizeObserver
  private readonly intersectionObserver: IntersectionObserver
  private readonly o: RigOptions

  constructor(o: RigOptions) {
    this.o = o
    this.states = o.cards.map((nodes, index) => ({
      nodes,
      index,
      row: 0,
      slot: index,
      ax: 0,
      ay: 0,
      string: 0,
      theta: 0,
      omega: 0,
      tiltX: 0,
      tiltXv: 0,
      tiltY: 0,
      tiltYv: 0,
      flip: 0,
      flipV: 0,
      flipped: false,
      hoverFlipped: false,
      hover: false,
      u: 0.5,
      v: 0.5,
      seed: index * 7.31 + 1.7,
      showingBack: false,
    }))
    o.root.addEventListener('pointermove', this.onMove)
    o.root.addEventListener('pointerdown', this.onMove)
    o.root.addEventListener('pointerleave', this.onLeave)
    o.root.addEventListener('focusin', this.onFocusChange)
    o.root.addEventListener('focusout', this.onFocusChange)
    this.resizeObserver = new ResizeObserver(() => this.resize())
    this.resizeObserver.observe(o.root)
    this.intersectionObserver = new IntersectionObserver((entries) => {
      this.visible = entries.some((e) => e.isIntersecting)
      if (this.visible) this.start()
      else this.stop()
    })
    this.intersectionObserver.observe(o.root)
    this.reduce.addEventListener('change', this.onReduceChange)
    this.resize()
    this.start()
  }

  /** Flips card `index` to its back (true) or front (false); without a value, toggles it. */
  flip(index: number, value?: boolean): void {
    const s = this.states[index]
    if (!s) return
    s.hoverFlipped = false
    this.turn(s, value ?? !s.flipped)
  }

  /** Stops or restarts the endless row's drift. */
  setPaused(paused: boolean): void {
    this.paused = paused
    this.start()
  }

  /** Slides an endless row until card `index` is fully in view (for a card reached with the keyboard). */
  reveal(index: number): void {
    const s = this.states[index]
    const row = s && this.rows[s.row]
    if (!row || !row.length) return
    const x = this.slotX(row, s.slot)
    const lo = CARD.width / 2 + 12
    const hi = this.width - CARD.width / 2 - 12
    if (x >= lo && x <= hi) return
    // The card can come in from either side of the loop: take the shorter way.
    const options = [x, x - row.length, x + row.length].map((at) => clamp(at, lo, hi) - at)
    const delta = options.reduce((a, b) => (Math.abs(b) < Math.abs(a) ? b : a))
    const target = row.offset + delta
    if (this.reduce.matches) row.offset = target
    else row.seek = target
    this.start()
  }

  private turn(s: CardState, next: boolean): void {
    if (next === s.flipped) return
    s.flipped = next
    if (!this.reduce.matches) s.omega += (next ? -1 : 1) * MOTION.flipKick * (s.index % 2 ? -1 : 1)
    this.o.onFlip(s.index, next)
    this.start()
  }

  dispose(): void {
    this.stop()
    this.o.root.removeEventListener('pointermove', this.onMove)
    this.o.root.removeEventListener('pointerdown', this.onMove)
    this.o.root.removeEventListener('pointerleave', this.onLeave)
    this.o.root.removeEventListener('focusin', this.onFocusChange)
    this.o.root.removeEventListener('focusout', this.onFocusChange)
    this.reduce.removeEventListener('change', this.onReduceChange)
    this.resizeObserver.disconnect()
    this.intersectionObserver.disconnect()
    this.holo.dispose()
  }

  private readonly onReduceChange = () => this.start()

  // Keyboard focus in a card holds the row still; focus a mouse click leaves on a button does not.
  private readonly onFocusChange = () => {
    queueMicrotask(() => {
      this.focusInside = this.o.root.querySelector('[data-card] :focus-visible') !== null
      this.start()
    })
  }

  private start(): void {
    if (this.raf || !this.visible) return
    this.last = performance.now()
    this.raf = requestAnimationFrame(this.step)
  }

  private stop(): void {
    cancelAnimationFrame(this.raf)
    this.raf = 0
  }

  private toStage(e: PointerEvent): [number, number] {
    const r = this.o.stage.getBoundingClientRect()
    return [(e.clientX - r.left) / this.scale, (e.clientY - r.top) / this.scale]
  }

  private readonly onMove = (e: PointerEvent) => {
    const [x, y] = this.toStage(e)
    const now = e.timeStamp
    const p = this.pointer
    if (p.inside) {
      const dt = Math.max(0.004, (now - p.at) / 1000)
      // Smoothed sideways speed, px/s.
      p.vx += ((x - p.x) / dt - p.vx) * 0.5
    }
    p.x = x
    p.y = y
    p.at = now
    p.inside = true
    p.type = e.pointerType
    this.start()
  }

  private readonly onLeave = () => {
    const p = this.pointer
    p.inside = false
    p.x = -1e4
    p.y = -1e4
    p.vx = 0
    this.start()
  }

  /** Where a slot's hook is along its row, design px: wrapped round out of sight on an endless row. */
  private slotX(row: RowState, slot: number): number {
    const x = row.offset + slot * row.spacing
    if (!row.length) return x
    return ((((x + HIDE) % row.length) + row.length) % row.length) - HIDE
  }

  /**
   * Fits the rig into the space the section leaves for it (the text column's width and the height left between
   * the heading and the footer), in whichever layout shows the cards larger: one wire, or two on phones and tall
   * windows. A row whose cards all fit between the edges hangs still; a longer one loops.
   */
  private resize(): void {
    const width = this.o.root.clientWidth
    const height = this.o.root.clientHeight
    if (width === 0 || height === 0) return
    const fit = (k: RowKind) => Math.min(width / k.minWidth, height / k.height)
    const kind = fit(ROWS.two) > fit(ROWS.one) ? ROWS.two : ROWS.one
    this.scale = fit(kind)
    this.width = width / this.scale
    const stage = this.o.stage
    stage.style.width = `${this.width}px`
    stage.style.height = `${kind.height}px`
    // zoom, not a scale transform: the cards are laid out at the size they are shown, so their text is drawn
    // at that size inside the 3D layers instead of drawn small and stretched.
    stage.style.zoom = String(this.scale)

    const wireCount = kind.wires.length
    const previous = this.kind === kind ? this.rows : []
    this.kind = kind
    this.rows = kind.wires.map((y, r) => {
      const count = this.states.filter((s) => s.index % wireCount === r).length
      const fits = (count - 1) * kind.spacing + CARD.width <= this.width
      // A few cards that do not fit still need a loop longer than the row plus a card's width either side, so
      // none is seen jumping from one end to the other.
      const spacing = fits ? kind.spacing : Math.max(kind.spacing, (this.width + 2 * HIDE) / count)
      const old = previous[r]
      // Start with the first cards centred, as on the reference.
      const shown = Math.min(count, Math.max(1, Math.floor((this.width - CARD.width) / spacing) + 1))
      const centred = this.width / 2 - ((shown - 1) * spacing) / 2
      return {
        y,
        sag: kind.sag,
        dir: r % 2 ? 1 : -1,
        count,
        spacing,
        length: fits ? 0 : count * spacing,
        offset: old && !fits && old.length ? old.offset : centred,
        speed: old?.speed ?? 0,
        seek: null,
      }
    })
    this.o.root.dataset.loop = this.rows.some((r) => r.length) ? 'on' : 'off'
    this.drawWires()

    const dpr = Math.min(window.devicePixelRatio || 1, 2)
    // Faces drawn at the size they are shown, in device px.
    const fw = Math.max(1, Math.round(CARD.width * this.scale * dpr))
    const fh = Math.max(1, Math.round(CARD.height * this.scale * dpr))
    for (const s of this.states) {
      s.row = s.index % wireCount
      s.slot = Math.floor(s.index / wireCount)
      s.string = kind.strings[s.slot % kind.strings.length]
      const n = s.nodes
      n.string.style.height = `${s.string}px`
      n.badge.style.top = `${s.string}px`
      // People face the way their row travels.
      n.card.dataset.heading = this.rows[s.row].dir < 0 ? 'left' : 'right'
      if (n.foil.width !== fw || n.foil.height !== fh) {
        n.foil.width = fw
        n.foil.height = fh
      }
    }
    this.place()
    this.start()
  }

  /** Puts every hook on its wire for the rows' current offsets. */
  private place(): void {
    for (const s of this.states) {
      const row = this.rows[s.row]
      s.ax = this.slotX(row, s.slot)
      const t = clamp(s.ax / this.width, 0, 1)
      s.ay = row.y + 4 * row.sag * t * (1 - t)
    }
  }

  /** The wires run the full width of the stage and on past both edges, where the stage cuts them. */
  private drawWires(): void {
    const svg = this.o.wireSvg
    const kind = this.kind
    if (!kind) return
    const w = this.width
    svg.setAttribute('viewBox', `0 0 ${w} ${kind.height}`)
    svg.setAttribute('width', String(w))
    svg.setAttribute('height', String(kind.height))
    svg.replaceChildren()
    for (const row of this.rows) {
      const path = document.createElementNS(SVG, 'path')
      path.setAttribute('d', `M0 ${row.y} Q${w / 2} ${row.y + 2 * row.sag} ${w} ${row.y}`)
      path.setAttribute('class', 'wire-line')
      svg.append(path)
    }
  }

  private readonly step = (now: number) => {
    this.raf = requestAnimationFrame(this.step)
    // Clamped so a frame after a hidden tab or a long task does not throw the cards.
    const dt = Math.min(1 / 30, Math.max(0, (now - this.last) / 1000))
    this.last = now
    this.time += dt
    const reduce = this.reduce.matches
    const p = this.pointer
    p.vx *= Math.exp(-dt * 8)
    let busy = false

    // The endless rows: drift, or ease to a stop while someone is looking at a card.
    const looking = this.focusInside || this.states.some((s) => s.hover || s.flipped)
    const accel: number[] = []
    for (const row of this.rows) {
      const before = row.speed
      if (!row.length) {
        accel.push(0)
        continue
      }
      if (row.seek !== null) {
        const k = MOTION.seekStiffness
        row.speed += ((row.seek - row.offset) * k - row.speed * 2 * Math.sqrt(k)) * dt
        row.offset += row.speed * dt
        if (Math.abs(row.seek - row.offset) < 0.5 && Math.abs(row.speed) < 5) {
          row.offset = row.seek
          row.seek = null
          row.speed = 0
        }
      } else {
        const target = this.paused || looking ? 0 : row.dir * MOTION.drift
        row.speed += (target - row.speed) * (1 - Math.exp(-dt * MOTION.driftEase))
        if (Math.abs(row.speed) < 0.05 && target === 0) row.speed = 0
        row.offset += row.speed * dt
      }
      // Keep the offset within one loop so it never loses precision (and the seek with it).
      const wrapped = ((row.offset % row.length) + row.length) % row.length
      if (row.seek !== null) row.seek += wrapped - row.offset
      row.offset = wrapped
      accel.push(dt > 0 ? clamp((row.speed - before) / dt, -MOTION.inertiaMax, MOTION.inertiaMax) : 0)
      if (row.speed !== 0 || row.seek !== null || (!this.paused && !looking)) busy = true
    }
    this.place()

    for (const s of this.states) {
      // The cursor in the card's own frame: undo the swing about the hook, then drop the string. Past the
      // stage's edges the cards are out of sight, so the cursor cannot reach them there.
      const dx = p.x - s.ax
      const dy = p.y - s.ay
      const c = Math.cos(-s.theta)
      const sn = Math.sin(-s.theta)
      const lx = dx * c - dy * sn
      const ly = dx * sn + dy * c - s.string
      const inView = p.inside && p.x >= 0 && p.x <= this.width
      const near = inView && lx > -CARD.width / 2 - MOTION.reach && lx < CARD.width / 2 + MOTION.reach && ly > -MOTION.reach && ly < CARD.height + MOTION.reach
      s.hover = inView && lx > -CARD.width / 2 && lx < CARD.width / 2 && ly > 0 && ly < CARD.height
      if (s.hover) {
        s.u = lx / CARD.width + 0.5
        s.v = ly / CARD.height
      }
      // A mouse (or a hovering pen) over the card turns it to its back, and turns it again when it leaves.
      // Touch has no hover: a tap turns it (TeamSection), as does the keyboard.
      const mouseOver = s.hover && p.type !== 'touch'
      if (mouseOver && !s.flipped) {
        s.hoverFlipped = true
        this.turn(s, true)
      } else if (!mouseOver && s.hoverFlipped) {
        s.hoverFlipped = false
        this.turn(s, false)
      }

      // Pendulum on a moving hook: θ'' = -(g/L) sin θ - c θ' + push + the hook's acceleration (a card lags
      // when its row starts and swings on when it stops).
      let alpha = -MOTION.gravity * Math.sin(s.theta) - MOTION.damping * s.omega + MOTION.inertia * accel[s.row] * Math.cos(s.theta)
      if (near && !reduce) {
        // Lower on the card is a longer lever, so it pushes harder.
        const lever = clamp((ly + s.string) / (s.string + CARD.height), 0.2, 1)
        alpha += -MOTION.push * p.vx * lever
      }
      if (reduce) {
        // With reduced motion the cards hang straight and still.
        s.theta = 0
        s.omega = 0
      } else {
        s.omega += alpha * dt
        s.theta = clamp(s.theta + s.omega * dt, -MOTION.maxSwing, MOTION.maxSwing)
      }

      // Hover tilt towards the cursor.
      const tiltOn = s.hover && !reduce
      const toY = tiltOn ? (s.u - 0.5) * 2 * MOTION.tiltMax : 0
      const toX = tiltOn ? -(s.v - 0.5) * 2 * MOTION.tiltMax : 0
      s.tiltYv += ((toY - s.tiltY) * MOTION.tiltStiffness - s.tiltYv * MOTION.tiltDamping) * dt
      s.tiltY += s.tiltYv * dt
      s.tiltXv += ((toX - s.tiltX) * MOTION.tiltStiffness - s.tiltXv * MOTION.tiltDamping) * dt
      s.tiltX += s.tiltXv * dt

      // The flip: a spring on rotateY, or at once with reduced motion.
      const toFlip = s.flipped ? 180 : 0
      if (reduce) {
        s.flip = toFlip
        s.flipV = 0
      } else {
        s.flipV += ((toFlip - s.flip) * MOTION.flipStiffness - s.flipV * MOTION.flipDamping) * dt
        s.flip += s.flipV * dt
      }

      const n = s.nodes
      n.hanger.style.transform = `translate(${s.ax.toFixed(2)}px, ${s.ay.toFixed(2)}px) rotate(${s.theta.toFixed(4)}rad)`
      n.card.style.transform = `rotateX(${s.tiltX.toFixed(3)}deg) rotateY(${(s.flip + s.tiltY).toFixed(3)}deg)`
      const showingBack = Math.cos((s.flip * Math.PI) / 180) < 0
      if (showingBack !== s.showingBack) {
        s.showingBack = showingBack
        n.card.dataset.side = showingBack ? 'back' : 'front'
      }

      // The back's foil, only while the back shows (the front has no shader). The back is turned round, so the
      // pointer's x runs mirrored on it; away from the pointer the light drifts slowly.
      if (showingBack) {
        const pointer: [number, number] = s.hover ? [1 - s.u, s.v] : [0.5 + 0.25 * Math.sin(this.time * 0.4 + s.seed), 0.42 + 0.2 * Math.cos(this.time * 0.33 + s.seed)]
        const tilt: [number, number] = [s.tiltY / MOTION.tiltMax + s.theta * 1.5, s.tiltX / MOTION.tiltMax]
        this.holo.draw(n.foil, { pointer, tilt, time: reduce ? 0 : this.time, seed: s.seed, glare: s.hover ? 1 : 0.35 })
      }

      const settling = Math.abs(s.theta) > 2e-3 || Math.abs(s.omega) > 2e-3 || Math.abs(s.tiltXv) + Math.abs(s.tiltYv) > 1e-2 || Math.abs(s.flipV) > 1e-2
      // A back face drawn once keeps its pixels, so with reduced motion it needs redrawing only while hovered.
      if (settling || s.hover || (showingBack && !reduce)) busy = true
    }
    this.o.root.dataset.webgl = this.holo.ready ? 'on' : 'off'
    // With nothing moving and no back showing, the loop rests until the next pointer move, flip, focus or resize.
    if (!busy) this.stop()
  }
}
