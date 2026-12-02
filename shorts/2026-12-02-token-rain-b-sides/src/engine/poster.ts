import geistUrl from '../assets/fonts/Geist.ttf?url'
import geistMonoUrl from '../assets/fonts/GeistMono.ttf?url'
import type { CardDef, CardScene } from './card'
import { DESIGN_H, DESIGN_W, type World } from './world'

export const SANS = 'Geist, system-ui, sans-serif'
export const MONO = '"Geist Mono", ui-monospace, monospace'
const MARGIN = 44
// The line over the footer. It sits so the space under the caption equals the space over the top bar.
const FOOT_RULE = 931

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

/** Composes one card frame: background, the WebGL scene, the card's interface pieces, then the header and footer. */
export class Poster {
  readonly canvas: HTMLCanvasElement
  private readonly g: CanvasRenderingContext2D
  private readonly world: World
  private readonly scale: number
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

  draw(card: Loaded, t: number): void {
    const { g, world } = this
    const { meta } = card.def
    const { theme } = meta
    const look = card.scene.look?.(t) ?? {}

    card.scene.kit.begin()
    card.scene.update(t)
    card.scene.kit.end()
    world.setSize(this.canvas.width * this.supersample, this.canvas.height * this.supersample)
    world.render(card.scene.kit.scene)

    g.setTransform(1, 0, 0, 1, 0, 0)
    g.fillStyle = look.bg ?? theme.bg
    g.fillRect(0, 0, this.canvas.width, this.canvas.height)
    g.imageSmoothingEnabled = true
    g.imageSmoothingQuality = 'high'
    g.drawImage(world.renderer.domElement, 0, 0, this.canvas.width, this.canvas.height)

    g.setTransform(this.scale, 0, 0, this.scale, 0, 0)
    g.save()
    card.scene.overlay?.(g, t)
    g.restore()

    // Header.
    g.textBaseline = 'alphabetic'
    g.font = `500 11.5px ${MONO}`
    g.letterSpacing = '0.9px'
    g.fillStyle = theme.ink
    g.textAlign = 'left'
    g.fillText(`${String(card.index + 1).padStart(2, '0')} / ${String(card.total).padStart(2, '0')}`, MARGIN, 50)
    const tag = look.tag ?? meta.tag
    g.fillStyle = theme.ink
    g.textAlign = 'right'
    g.fillText(tag, DESIGN_W - MARGIN, 50)
    const tagLeft = DESIGN_W - MARGIN - g.measureText(tag).width
    if (meta.swatch.length === 1) {
      g.fillStyle = meta.swatch[0]
      g.fillRect(tagLeft - 17, 41.5, 8, 8)
    } else {
      meta.swatch.slice(0, 4).forEach((color, i) => {
        g.fillStyle = color
        g.fillRect(tagLeft - 17 + (i % 2) * 4, 41.5 + Math.floor(i / 2) * 4, 4, 4)
      })
    }
    g.fillStyle = theme.rule
    g.fillRect(MARGIN, 77, DESIGN_W - MARGIN * 2, 1)

    // Footer.
    g.fillRect(MARGIN, FOOT_RULE, DESIGN_W - MARGIN * 2, 1)
    g.font = `700 34px ${SANS}`
    g.letterSpacing = '-0.7px'
    g.fillStyle = theme.ink
    g.textAlign = 'left'
    g.fillText(meta.name, MARGIN - 1, FOOT_RULE + 58)
    g.font = `700 15.5px ${MONO}`
    g.letterSpacing = '1px'
    g.fillStyle = theme.accent
    g.textAlign = 'right'
    g.fillText(meta.label, DESIGN_W - MARGIN, FOOT_RULE + 56)
    g.font = `400 17px ${SANS}`
    g.letterSpacing = '0px'
    g.globalAlpha = 0.74
    g.fillStyle = theme.ink
    g.textAlign = 'left'
    g.fillText(meta.caption, MARGIN, FOOT_RULE + 105)
    g.globalAlpha = 1
  }
}
