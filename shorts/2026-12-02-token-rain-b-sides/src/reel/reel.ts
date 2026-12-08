import type { Look } from '../engine/card'
import { chromeOf, drawSlot, MARGIN, SANS, SLOT_BAND, SLOTS, type Chrome, type Loaded, type Poster, type Slot } from '../engine/poster'
import { clamp, contrast, inOutCubic, lerp, outBack, outCubic, smooth, TAU, wrap } from '../engine/util'
import { DESIGN_H, DESIGN_W, type World } from '../engine/world'
import type { Film } from '../film'
import { createPlain, INTRO, OUTRO } from './plain'

// One film of all the cards. The card's frame never cuts: a drop in the next company's colour falls to the
// centre, its ripple spreads over the floor with the next card inside it, and each line of the header and
// footer rolls over as the ripple passes it. At the end the view pulls back to every card at once, then
// pushes into the plain rain in the middle. Every frame depends on the film time alone.

export const REEL_SECONDS = 30

/** A company's turn: the film time its ripple starts, and the card's loop time at that moment. */
const CUTS: Record<string, readonly [at: number, from: number]> = {
  netflix: [2.5, 2.0],
  stripe: [5.5, 2.35],
  spotify: [8.0, 2.0],
  cloudflare: [11.0, 2.2],
  figma: [13.5, 1.8],
  meta: [16.0, 2.5],
  x: [18.5, 2.4],
  slack: [21.0, 2.0],
}
const WALL_AT = 24
const PUSH_AT = 26.5
/** On the wall each card's loop is shifted so its event falls while the whole wall is in view. The last card carries on from its own shot. */
const WALL_SHIFT: Record<string, number> = { netflix: -22.1, stripe: -21.95, spotify: -22, cloudflare: -22.3, figma: -22.8, meta: -22.4, x: -22.2 }

const WIPE = 0.7 // seconds a ripple spreads for
const OVERSHOOT = 1.25 // it aims this far past the farthest corner, so it is still moving fast when it leaves the frame
const FALL = 0.5 // the flight of the drop that brings the next card
const RISE = 0.34 // the slab growing out of the floor
const ROLL = 0.32 // one line of the header or footer rolling over
const PULL = 1.1
const PUSH = 0.9

const KEPT = 0.5 // a wall card's kept picture, as a share of the full poster's size
const STALE = 0.5 // seconds after which a kept picture is too old to show

const GAP = 31.5 // between cards on the wall, in the wall's own units: one card is 720 by 1080
const CROP = (GAP * 4) / 9 // trimmed off each card's width on the wall, which makes every gap equal and the wall 2 by 3
const SLOT_W = DESIGN_W - CROP
const WALL_W = SLOT_W * 3 + GAP * 4

/** Where the ripple is taken to reach a line: roughly the middle of its words. */
const ANCHOR: Record<Slot, readonly [number, number]> = {
  counter: [76, 47],
  tag: [590, 47],
  name: [120, 978],
  label: [590, 981],
  caption: [230, 1031],
}

const spread = (k: number): number => 1 - (1 - clamp(k)) ** 2
const outQuart = (k: number): number => 1 - (1 - clamp(k)) ** 4

interface Line {
  words: string[]
  /** Film time the first word starts to rise. */
  at: number
  alpha?: number
}

interface Shot {
  card: Loaded
  at: number
  from: number
  /** Where the drop that starts this shot lands, in design pixels: on the slab of the card that is leaving, if the slab is under it. */
  landing: [number, number]
  /** The middle of the floor, where the ripple spreads from. */
  center: [number, number]
  /** How far the arriving slab stands above the floor on screen. The ripple opens a column this tall, so the slab is never cut by it. */
  column: number
  /** The radius the ripple aims for. */
  reach: number
  /** Colour of the drop that brings this card: the brand's own. */
  drop: string
  /** Colour of the ripple: the drop's, unless that would vanish against the card it opens. */
  ring: string
  /** Seconds after the cut at which the ripple reaches each line. */
  arrival: Record<Slot, number>
}

interface Tile {
  card: Loaded
  /** Corner of the card's frame on the wall. */
  x: number
  y: number
  shift: number
  /** The card as it was last drawn, for a page that cannot redraw all nine every frame. */
  kept: CanvasRenderingContext2D | null
  /** Film time `kept` was drawn at. */
  stamp: number
}

interface View {
  x: number
  y: number
  w: number
}

const TITLE_SIZE = 58
const INTRO_LINES: Line[] = [
  { words: ['Tokens', 'are', 'raining'], at: -1 },
  { words: ['on', 'every', 'company', 'now.'], at: 0.5 },
]
const OUTRO_LINES: Line[] = [
  { words: ['Same', 'rain.'], at: PUSH_AT + 0.5, alpha: 0.5 },
  { words: ['Different', 'weather.'], at: PUSH_AT + 1 },
]

export class Reel {
  private readonly poster: Poster
  private readonly world: World
  private readonly shots: Shot[]
  private readonly tiles: Tile[]
  private readonly outro: Loaded
  private readonly tilesPerFrame: number

  /**
   * `tilesPerFrame` is for a page that has to hold its frame rate: on the wall only that many cards are redrawn
   * each frame, and the others are shown as they were a few frames ago. Left out, every card is redrawn every
   * frame and a frame depends on the film time alone, which is what a recording needs.
   */
  constructor(film: Film, tilesPerFrame = Infinity) {
    if (!(tilesPerFrame >= 2)) throw new Error(`Reel: tilesPerFrame must be 2 or more, got ${tilesPerFrame}`)
    this.tilesPerFrame = tilesPerFrame
    this.poster = film.poster
    this.world = film.world
    const total = film.cards.length
    const plain = createPlain(film.world)
    const intro: Loaded = { def: { meta: INTRO, create: () => plain }, scene: plain, index: -1, total }
    this.outro = { def: { meta: OUTRO, create: () => plain }, scene: plain, index: -1, total }

    const turns = [{ card: intro, at: 0, from: 0 }].concat(
      film.cards.map((card) => {
        const cut = CUTS[card.def.meta.slug]
        if (!cut) throw new Error(`Reel: no cut written for the card "${card.def.meta.slug}"`)
        return { card, at: cut[0], from: cut[1] }
      }),
    )
    this.shots = turns.map((turn, i) => {
      const leaving = i > 0 ? turns[i - 1].card.scene.kit.mark : null
      const landing = this.world.project(0, leaving?.inside(0, 0) ? leaving.topY : 0, 0)
      const center = this.world.project(0, 0, 0)
      const column = (turn.card.scene.kit.mark?.topY ?? 0) * this.world.rise
      const span = (px: number, py: number): number => Math.hypot(px - center[0], (py - center[1]) / this.world.squash)
      const reach = OVERSHOOT * Math.max(span(0, 0), span(DESIGN_W, 0), span(0, DESIGN_H), span(DESIGN_W, DESIGN_H))
      // The ripple's radius is reach * spread(time / WIPE); this is that curve turned round.
      const reached = (slot: Slot): number => WIPE * (1 - Math.sqrt(1 - Math.min(1, span(...ANCHOR[slot]) / reach)))
      const arrival: Record<Slot, number> = { counter: reached('counter'), tag: reached('tag'), name: reached('name'), label: reached('label'), caption: reached('caption') }
      const { meta } = turn.card.def
      const drop = meta.drop ?? meta.theme.accent
      const ring = contrast(drop, meta.theme.bg) < 1.6 ? meta.theme.ink : drop
      return { ...turn, landing, center, column, reach, arrival, drop, ring }
    })

    const order: Loaded[] = [...film.cards.slice(0, 4), this.outro, ...film.cards.slice(4)]
    if (order.length !== 9) throw new Error(`Reel: the wall holds eight cards round one, got ${order.length - 1}`)
    const last = this.shots[this.shots.length - 1]
    this.tiles = order.map((card, i) => {
      const slug = card.def.meta.slug
      const shift = card === this.outro ? 0 : card === last.card ? last.from - last.at : WALL_SHIFT[slug]
      if (shift === undefined) throw new Error(`Reel: no wall timing written for the card "${slug}"`)
      let kept: CanvasRenderingContext2D | null = null
      if (Number.isFinite(tilesPerFrame)) {
        const canvas = document.createElement('canvas')
        canvas.width = Math.round(this.poster.canvas.width * KEPT)
        canvas.height = Math.round(this.poster.canvas.height * KEPT)
        kept = canvas.getContext('2d', { alpha: false })
        if (!kept) throw new Error('Reel: no 2D context for a wall card')
      }
      return { card, x: GAP + (i % 3) * (SLOT_W + GAP) - CROP / 2, y: GAP + Math.floor(i / 3) * (DESIGN_H + GAP), shift, kept, stamp: -1e9 }
    })
  }

  /**
   * Draws one of every kind of frame the film has, before anything is shown: each card arriving, each card's
   * event, the wall at several widths and the close. The first use of a shader, a texture, a glyph size, a soft
   * shadow or a way of scaling a picture costs several frames; this pays for them while the page is still loading.
   */
  warm(): void {
    // A browser may put canvas drawing off until the frame is shown, and drop a frame that the next one covers.
    // Copying the poster into another canvas makes it carry the drawing out now.
    const probe = document.createElement('canvas')
    probe.width = probe.height = 1
    const g = probe.getContext('2d')
    if (!g) throw new Error('Reel: no 2D context for the warm-up')
    const times: number[] = []
    // Each card at the moment its own interface piece is up, one ripple, then the wall and the close at the
    // widths where the way a card is drawn changes. More frames than these bought nothing when measured.
    for (const shot of this.shots) times.push(shot.at + 3.5 - shot.from)
    times.push(this.shots[2].at + 0.1)
    for (const after of [0.02, 0.2, 0.26, 1.4]) times.push(WALL_AT + after)
    for (const after of [0.42, 0.5, 0.88, 2]) times.push(PUSH_AT + after)
    for (const T of times) {
      this.draw(T)
      g.drawImage(this.poster.canvas, 0, 0, 1, 1)
    }
  }

  draw(T: number): void {
    if (T < WALL_AT) this.sequence(T)
    else this.wall(T)
  }

  /** Which company's turn it is at film time T, as its place in the set; -1 during the opening, the wall and the close. */
  cardAt(T: number): number {
    if (T >= WALL_AT) return -1
    let i = this.shots.length - 1
    while (i > 0 && this.shots[i].at > T) i--
    return this.shots[i].card.index
  }

  /** The cards one after another, each arriving inside a ripple. */
  private sequence(T: number): void {
    const { poster, shots } = this
    const g = poster.g
    let i = shots.length - 1
    while (i > 0 && shots[i].at > T) i--
    const shot = shots[i]
    const previous = i > 0 ? shots[i - 1] : null
    const next = i + 1 < shots.length ? shots[i + 1] : null
    const since = T - shot.at
    const time = wrap(shot.from + since)

    poster.frame()
    let look: Look
    if (previous && since < WIPE) {
      poster.stage(previous.card, wrap(previous.from + T - previous.at))
      // The opening statement stays outside the first ripple until the ripple has covered it.
      if (i === 1) this.title(g, INTRO_LINES, T)
      const [cx, cy] = shot.center
      const radius = shot.reach * spread(since / WIPE)
      g.save()
      g.beginPath()
      g.ellipse(cx, cy, radius, radius * this.world.squash, 0, 0, TAU)
      if (shot.column > 0) {
        g.rect(cx - radius, cy - shot.column, radius * 2, shot.column)
        g.ellipse(cx, cy - shot.column, radius, radius * this.world.squash, 0, 0, TAU)
      }
      g.clip('nonzero')
      look = this.raised(shot.card, time, since)
      g.restore()

      // The ripple itself, and one echo behind it, in the arriving card's colour.
      for (const [lag, strength, width] of [[0, 0.85, 2.2], [0.11, 0.4, 1.4]] as const) {
        const k = (since - lag) / WIPE
        if (k <= 0) continue
        const r = shot.reach * spread(k)
        g.beginPath()
        g.ellipse(cx, cy, r, r * this.world.squash, 0, 0, TAU)
        g.strokeStyle = shot.ring
        g.globalAlpha = strength * (1 - k) ** 1.4
        g.lineWidth = width
        g.stroke()
      }
      g.globalAlpha = 1
    } else {
      look = this.raised(shot.card, time, since)
      if (i === 0) this.title(g, INTRO_LINES, T)
    }

    if (next && T > next.at - FALL) this.messenger(g, next, next.at - T)
    if (previous && since < FALL * 0.5) this.messenger(g, shot, -since)

    const incoming = chromeOf(shot.card, look)
    const outgoing = previous ? chromeOf(previous.card, previous.card.scene.look?.(wrap(previous.from + T - previous.at)) ?? {}) : null
    for (const slot of SLOTS) {
      const k = outgoing ? outCubic((since - shot.arrival[slot]) / ROLL) : 1
      if (k >= 1 || !outgoing) drawSlot(g, slot, incoming)
      else if (k <= 0) drawSlot(g, slot, outgoing)
      else this.roll(g, slot, outgoing, incoming, k)
    }
  }

  /** A card's stage, with its slab growing out of the floor for the first moments of its shot. */
  private raised(card: Loaded, time: number, since: number): Look {
    const mark = card.scene.kit.mark
    if (!mark || since >= RISE) return this.poster.stage(card, time)
    mark.group.scale.y = lerp(0.03, 1, outBack(since / RISE))
    const look = this.poster.stage(card, time)
    // The card is shared with the viewer and the stills, so it must not stay squashed.
    mark.group.scale.y = 1
    return look
  }

  /** The one heavy drop that brings a card. `before` is the time left until it lands; negative once it has. */
  private messenger(g: CanvasRenderingContext2D, shot: Shot, before: number): void {
    const [cx, cy] = shot.landing
    const speed = (cy + 24) / FALL
    const length = 230
    // Where the head would be if nothing stopped it. Once that is below the surface, only the tail is left to run in.
    const head = cy - speed * before
    const tail = head - length
    if (tail >= cy) return
    const fade = g.createLinearGradient(0, tail, 0, head)
    fade.addColorStop(0, `${shot.drop}00`)
    fade.addColorStop(1, shot.drop)
    const bottom = Math.min(head, cy)
    const half = 0.6 + (2.6 * (bottom - tail)) / length
    g.save()
    g.shadowColor = shot.drop
    g.shadowBlur = 14 * this.poster.scale
    g.beginPath()
    g.moveTo(cx - 0.5, tail)
    g.lineTo(cx - half, bottom)
    if (head <= cy) g.arc(cx, bottom, half, Math.PI, 0, true)
    g.lineTo(cx + half, bottom)
    g.lineTo(cx + 0.5, tail)
    g.closePath()
    g.fillStyle = fade
    g.fill()
    g.restore()
  }

  /** One line going out upward while its replacement comes up from below, inside the line's band. */
  private roll(g: CanvasRenderingContext2D, slot: Slot, from: Chrome, to: Chrome, k: number): void {
    const [left, top, right, bottom] = SLOT_BAND[slot]
    const height = bottom - top
    g.save()
    g.beginPath()
    g.rect(left, top, right - left, height)
    g.clip()
    g.translate(0, -height * k)
    g.globalAlpha = 1 - k
    drawSlot(g, slot, from)
    g.translate(0, height)
    g.globalAlpha = k
    drawSlot(g, slot, to)
    g.restore()
  }

  /** A statement set large at the top of the stage. Each word rises into place from behind its own baseline. */
  private title(g: CanvasRenderingContext2D, lines: Line[], T: number): void {
    g.font = `700 ${TITLE_SIZE}px ${SANS}`
    g.letterSpacing = `${-TITLE_SIZE * 0.032}px`
    g.textAlign = 'left'
    g.textBaseline = 'alphabetic'
    g.fillStyle = '#EDEDED'
    const space = g.measureText(' ').width
    lines.forEach((line, row) => {
      const baseline = 170 + row * 66
      // Large letters carry their own side bearing; start each line so its ink, not its box, sits on the margin.
      let x = MARGIN + g.measureText(line.words[0]).actualBoundingBoxLeft
      line.words.forEach((word, i) => {
        const k = outCubic((T - line.at - i * 0.07) / 0.5)
        const width = g.measureText(word).width
        if (k > 0) {
          g.save()
          g.beginPath()
          g.rect(x - 6, baseline - TITLE_SIZE * 0.92, width + 12, TITLE_SIZE * 1.2)
          g.clip()
          g.globalAlpha = (line.alpha ?? 1) * Math.min(1, k * 3)
          g.fillText(word, x, baseline + (1 - k) * TITLE_SIZE * 1.2)
          g.restore()
        }
        x += width + space
      })
    })
  }

  /** Every card at once on a three by three wall, seen by a view that pulls back from the last card and then pushes into the middle one. */
  private wall(T: number): void {
    const { poster } = this
    const g = poster.g
    const view = this.view(T)
    const k = DESIGN_W / view.w
    // Close in, a card fills the frame untrimmed; the trim and the hairline round it come in as the view widens.
    const wide = smooth(DESIGN_W * 1.02, DESIGN_W * 1.8, view.w)
    const crop = CROP * wide
    const sharing = Number.isFinite(this.tilesPerFrame)
    // The card the view is leaving or entering. While it is large it is always drawn fresh, at full size.
    const focus = this.tiles[T >= PUSH_AT ? 4 : this.tiles.length - 1]
    const close = k > KEPT
    const detail = sharing ? (close ? 1 : KEPT) : Math.min(1, Math.ceil(k * 8) / 8)
    const seen = this.tiles.filter((tile) => {
      const x = (tile.x - view.x) * k
      const y = (tile.y - view.y) * k
      return x < DESIGN_W && y < DESIGN_H && x + DESIGN_W * k > 0 && y + DESIGN_H * k > 0
    })
    const fresh = (tile: Tile): boolean => !sharing || (close && tile === focus)

    if (sharing) {
      // A card in view whose picture is too old is redrawn now; what is left of the frame's share goes to the oldest pictures.
      const due = seen.filter((tile) => !fresh(tile) && Math.abs(T - tile.stamp) > STALE)
      const spare = this.tilesPerFrame - (close ? 1 : 0) - due.length
      if (spare > 0) {
        const rest = this.tiles.filter((tile) => !fresh(tile) && !due.includes(tile)).sort((a, b) => a.stamp - b.stamp)
        due.push(...rest.slice(0, spare))
      }
      for (const tile of due) {
        if (!tile.kept) throw new Error('Reel: a wall card has no kept picture')
        const scale = tile.kept.canvas.width / DESIGN_W
        tile.kept.setTransform(scale, 0, 0, scale, 0, 0)
        this.card(tile.kept, tile, T, detail)
        tile.stamp = T
      }
      // When the large card shrinks enough to be shown from its picture, that picture must be of this very frame.
      if (close) focus.stamp = -1e9
    }

    g.setTransform(1, 0, 0, 1, 0, 0)
    g.globalAlpha = 1
    g.fillStyle = '#000000'
    g.fillRect(0, 0, poster.canvas.width, poster.canvas.height)

    for (const tile of seen) {
      poster.frame((tile.x - view.x) * k, (tile.y - view.y) * k, k)
      g.save()
      g.beginPath()
      g.rect(crop / 2, 0, DESIGN_W - crop, DESIGN_H)
      g.clip()
      if (fresh(tile)) this.card(g, tile, T, detail)
      else if (tile.kept) g.drawImage(tile.kept.canvas, 0, 0, DESIGN_W, DESIGN_H)
      g.restore()
      if (wide > 0.01) {
        const line = 1 / k
        g.strokeStyle = `rgba(255,255,255,${0.16 * wide})`
        g.lineWidth = line
        g.strokeRect(crop / 2 + line / 2, line / 2, DESIGN_W - crop - line, DESIGN_H - line)
      }
    }
  }

  /** One whole wall card, words included, into a context already pointed at its frame. */
  private card(g: CanvasRenderingContext2D, tile: Tile, T: number, detail: number): void {
    const look = this.poster.stage(tile.card, wrap(T + tile.shift), detail, g)
    if (tile.card === this.outro) this.title(g, OUTRO_LINES, T)
    const chrome = chromeOf(tile.card, look)
    for (const slot of SLOTS) drawSlot(g, slot, chrome)
  }

  /** The part of the wall in view: its corner and its width, in wall units. */
  private view(T: number): View {
    const tight = (tile: Tile): View => ({ x: tile.x, y: tile.y, w: DESIGN_W })
    const whole: View = { x: 0, y: 0, w: WALL_W }
    const pushing = T >= PUSH_AT
    const from = pushing ? whole : tight(this.tiles[this.tiles.length - 1])
    const to = pushing ? tight(this.tiles[4]) : whole
    const u = pushing ? inOutCubic((T - PUSH_AT) / PUSH) : outQuart((T - WALL_AT) / PULL)
    // The width changes by equal ratios in equal steps, and the corner follows the width, so the zoom keeps one point still.
    const w = from.w * (to.w / from.w) ** u
    const f = (w - from.w) / (to.w - from.w)
    return { x: lerp(from.x, to.x, f), y: lerp(from.y, to.y, f), w }
  }

  dispose(): void {
    this.outro.scene.kit.dispose()
  }
}
