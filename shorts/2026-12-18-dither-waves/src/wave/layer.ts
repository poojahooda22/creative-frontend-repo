// Draws a card's dither wave on its canvas. Each frame writes one pixel per grid cell into a tiny image,
// scales it up without smoothing so every pixel becomes a cell-sized block, then cuts the blocks down to
// squares with a mask drawn once per size: five draws a frame however many squares are lit. (The trick the
// voice card's dots use in shorts/2026-12-15-product-moments, written again here.)
import { buildGrid, paintWave, type CellGrid, type Rgb, type WaveShape } from './field'

/** Grid pitch in CSS px, snapped to whole device px so every square has the same size. */
const PITCH_CSS = 5
/** A lit square's side as a share of the pitch: 5 of every 8 device px, as in the reference film. */
const SQUARE = 0.625

function context2d(canvas: HTMLCanvasElement): CanvasRenderingContext2D {
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error('this browser has no 2D canvas context')
  return ctx
}

export class DitherLayer {
  private readonly ctx: CanvasRenderingContext2D
  private readonly tiny = document.createElement('canvas')
  private readonly tinyCtx = context2d(this.tiny)
  private readonly mask = document.createElement('canvas')
  private image: ImageData | null = null
  private pitch = 0
  private cols = 0
  private rows = 0
  /** CSS px per cell after snapping. */
  private cell = PITCH_CSS
  private size = ''
  /** The cells' fixed values for the current wave, rebuilt when a new tap brings a new shape. */
  private grid: CellGrid | null = null
  private gridShape: WaveShape | null = null
  private readonly canvas: HTMLCanvasElement

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas
    this.ctx = context2d(canvas)
  }

  /** Fits the canvas to a card of cssW x cssH layout px, drawn at `toDevice` device px per CSS px. */
  resize(cssW: number, cssH: number, toDevice: number): void {
    const width = Math.round(cssW * toDevice)
    const height = Math.round(cssH * toDevice)
    const pitch = Math.max(3, Math.round(PITCH_CSS * toDevice))
    const size = `${width}x${height}@${pitch}`
    if (size === this.size) return
    this.size = size
    this.grid = null
    this.canvas.width = width
    this.canvas.height = height
    this.pitch = pitch
    this.cell = pitch / toDevice
    this.cols = Math.ceil(width / pitch)
    this.rows = Math.ceil(height / pitch)
    this.tiny.width = this.cols
    this.tiny.height = this.rows
    this.image = this.tinyCtx.createImageData(this.cols, this.rows)
    const side = Math.max(2, Math.round(pitch * SQUARE))
    const inset = Math.floor((pitch - side) / 2)
    this.mask.width = width
    this.mask.height = height
    const m = context2d(this.mask)
    m.fillStyle = '#fff'
    for (let j = 0; j < this.rows; j++) {
      for (let i = 0; i < this.cols; i++) m.fillRect(i * pitch + inset, j * pitch + inset, side, side)
    }
  }

  /** Draws the wave at time tau; returns whether any square is lit. */
  draw(shape: WaveShape, palette: readonly Rgb[], surface: Rgb, tau: number): boolean {
    const { ctx, canvas, image } = this
    ctx.clearRect(0, 0, canvas.width, canvas.height)
    if (!image) return false
    if (!this.grid || this.gridShape !== shape) {
      this.grid = buildGrid(this.cols, this.rows, this.cell, shape)
      this.gridShape = shape
    }
    const lit = paintWave(image.data, this.grid, palette, surface, tau)
    if (!lit) return false
    this.tinyCtx.putImageData(image, 0, 0)
    ctx.imageSmoothingEnabled = false
    ctx.drawImage(this.tiny, 0, 0, this.cols * this.pitch, this.rows * this.pitch)
    ctx.globalCompositeOperation = 'destination-in'
    ctx.drawImage(this.mask, 0, 0)
    ctx.globalCompositeOperation = 'source-over'
    return true
  }

  clear(): void {
    this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height)
  }
}
