import geistUrl from '../assets/fonts/Geist.ttf?url'
import geistMonoUrl from '../assets/fonts/GeistMono.ttf?url'
import type { CardDef, CardScene, Look, Theme } from './card'
import { DESIGN_H, DESIGN_W, type World } from './world'

export const SANS = 'Geist, system-ui, sans-serif'
export const MONO = '"Geist Mono", ui-monospace, monospace'
export const MARGIN = 44
export const HEAD_RULE = 77
// The line over the footer. It sits so the space under the caption equals the space over the top bar.
export const FOOT_RULE = 931

/** Canvas text only uses a font that has finished loading, so this must resolve before the first frame. */
export async function loadFonts(): Promise<void> {
  const faces = [
    new FontFace('Geist', `url(${geistUrl})`, { weight: '100 900' }),
    new FontFace('Geist Mono', `url(${geistMonoUrl})`, { weight: '100 900' }),
  ]
  for (const face of await Promise.all(faces.map((face) => face.load()))) document.fonts.add(face)
}

export interface Loaded {
  def: CardDef
  scene: CardScene
  index: number
  total: number
}

/** The words of a card's header and footer at one moment. */
export interface Chrome {
  counter: string
  tag: string
  swatch: string[]
  name: string
  label: string
  caption: string
  theme: Theme
}

export type Slot = 'counter' | 'tag' | 'name' | 'label' | 'caption'
export const SLOTS: readonly Slot[] = ['counter', 'tag', 'name', 'label', 'caption']

/** The band each line lives in, in design pixels: left, top, right, bottom. A line that changes rolls inside its band. */
export const SLOT_BAND: Record<Slot, readonly [number, number, number, number]> = {
  counter: [MARGIN - 4, 35, 240, 59],
  tag: [240, 35, DESIGN_W - MARGIN + 4, 59],
  name: [MARGIN - 6, FOOT_RULE + 22, 440, FOOT_RULE + 70],
  label: [440, FOOT_RULE + 34, DESIGN_W - MARGIN + 4, FOOT_RULE + 64],
  caption: [MARGIN - 4, FOOT_RULE + 84, DESIGN_W - MARGIN + 4, FOOT_RULE + 116],
}

export function chromeOf(card: Loaded, look: Look): Chrome {
  const { meta } = card.def
  return {
    counter: `${String(card.index + 1).padStart(2, '0')} / ${String(card.total).padStart(2, '0')}`,
    tag: look.tag ?? meta.tag,
    swatch: meta.swatch,
    name: meta.name,
    label: meta.label,
    caption: meta.caption,
    theme: meta.theme,
  }
}

/** One line of the header or footer, in design pixels. It multiplies the context's alpha, so a caller can fade it. */
export function drawSlot(g: CanvasRenderingContext2D, slot: Slot, chrome: Chrome): void {
  const { theme } = chrome
  g.textBaseline = 'alphabetic'
  if (slot === 'counter') {
    g.font = `500 11.5px ${MONO}`
    g.letterSpacing = '0.9px'
    g.fillStyle = theme.ink
    g.textAlign = 'left'
    g.fillText(chrome.counter, MARGIN, 50)
  } else if (slot === 'tag') {
    g.font = `500 11.5px ${MONO}`
    g.letterSpacing = '0.9px'
    g.fillStyle = theme.ink
    g.textAlign = 'right'
    g.fillText(chrome.tag, DESIGN_W - MARGIN, 50)
    const tagLeft = DESIGN_W - MARGIN - g.measureText(chrome.tag).width
    if (chrome.swatch.length === 1) {
      g.fillStyle = chrome.swatch[0]
      g.fillRect(tagLeft - 17, 41.5, 8, 8)
    } else {
      chrome.swatch.slice(0, 4).forEach((color, i) => {
        g.fillStyle = color
        g.fillRect(tagLeft - 17 + (i % 2) * 4, 41.5 + Math.floor(i / 2) * 4, 4, 4)
      })
    }
  } else if (slot === 'name') {
    g.font = `700 34px ${SANS}`
    g.letterSpacing = '-0.7px'
    g.fillStyle = theme.ink
    g.textAlign = 'left'
    g.fillText(chrome.name, MARGIN - 1, FOOT_RULE + 58)
  } else if (slot === 'label') {
    g.font = `700 15.5px ${MONO}`
    g.letterSpacing = '1px'
    g.fillStyle = theme.accent
    g.textAlign = 'right'
    g.fillText(chrome.label, DESIGN_W - MARGIN, FOOT_RULE + 56)
  } else {
    const alpha = g.globalAlpha
    g.font = `400 17px ${SANS}`
    g.letterSpacing = '0px'
    g.globalAlpha = alpha * 0.74
    g.fillStyle = theme.ink
    g.textAlign = 'left'
    g.fillText(chrome.caption, MARGIN, FOOT_RULE + 105)
    g.globalAlpha = alpha
  }
}

/** Composes one card frame: background, the WebGL scene, the card's interface pieces, then the header and footer. */
export class Poster {
  readonly canvas: HTMLCanvasElement
  /** The poster's own drawing context. The film composes several cards into one frame through it. */
  readonly g: CanvasRenderingContext2D
  private readonly world: World
  /** Canvas pixels per design pixel. */
  readonly scale: number
  private readonly supersample: number

  /** `scale` is canvas pixels per design pixel; `supersample` renders the scene larger and scales it down. */
  constructor(world: World, scale: number, supersample = 1) {
    this.world = world
    this.scale = scale
    this.supersample = supersample
    this.canvas = document.createElement('canvas')
    this.canvas.width = Math.round(DESIGN_W * scale)
    this.canvas.height = Math.round(DESIGN_H * scale)
    const g = this.canvas.getContext('2d', { alpha: false })
    if (!g) throw new Error('Poster: no 2D context')
    this.g = g
  }

  /**
   * Points the context at one card frame: after this, design pixels (0..720, 0..1080) land on a frame whose
   * corner is at (x, y) design pixels of the whole poster and whose size is `k` of it.
   */
  frame(x = 0, y = 0, k = 1): void {
    this.g.setTransform(this.scale * k, 0, 0, this.scale * k, x * this.scale, y * this.scale)
  }

  /**
   * A card without its words: background, scene, interface pieces and the two rules, drawn under the current
   * frame and clip. `detail` is the share of full size the scene is rendered at; a small frame needs less.
   * `g` is the poster's own context unless the card is being drawn somewhere else, such as a picture kept for later.
   */
  stage(card: Loaded, t: number, detail = 1, g: CanvasRenderingContext2D = this.g): Look {
    const { world } = this
    const { theme } = card.def.meta
    const look = card.scene.look?.(t) ?? {}

    card.scene.kit.begin()
    card.scene.update(t)
    card.scene.kit.end()
    world.setSize(Math.round(this.canvas.width * this.supersample * detail), Math.round(this.canvas.height * this.supersample * detail))
    world.render(card.scene.kit.scene)

    g.fillStyle = look.bg ?? theme.bg
    g.fillRect(0, 0, DESIGN_W, DESIGN_H)
    g.imageSmoothingEnabled = true
    g.imageSmoothingQuality = 'high'
    g.drawImage(world.renderer.domElement, 0, 0, DESIGN_W, DESIGN_H)

    g.save()
    card.scene.overlay?.(g, t)
    g.restore()

    g.fillStyle = theme.rule
    g.fillRect(MARGIN, HEAD_RULE, DESIGN_W - MARGIN * 2, 1)
    g.fillRect(MARGIN, FOOT_RULE, DESIGN_W - MARGIN * 2, 1)
    return look
  }

  draw(card: Loaded, t: number): void {
    this.frame()
    const chrome = chromeOf(card, this.stage(card, t))
    for (const slot of SLOTS) drawSlot(this.g, slot, chrome)
  }
}
