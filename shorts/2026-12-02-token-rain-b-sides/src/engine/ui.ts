import { MONO, SANS } from './poster'

/** Small drawing helpers for the interface pieces a card lays over its scene. All sizes are design pixels. */

export function roundRect(g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number): void {
  g.beginPath()
  g.roundRect(x, y, w, h, r)
}

export interface TextStyle {
  size: number
  weight?: number
  mono?: boolean
  color: string
  align?: CanvasTextAlign
  spacing?: number
}

export function text(g: CanvasRenderingContext2D, value: string, x: number, y: number, style: TextStyle): number {
  g.font = `${style.weight ?? 500} ${style.size}px ${style.mono ? MONO : SANS}`
  g.letterSpacing = `${style.spacing ?? 0}px`
  g.textAlign = style.align ?? 'left'
  g.textBaseline = 'alphabetic'
  g.fillStyle = style.color
  g.fillText(value, x, y)
  return g.measureText(value).width
}

export function measure(g: CanvasRenderingContext2D, value: string, style: Omit<TextStyle, 'color'>): number {
  g.font = `${style.weight ?? 500} ${style.size}px ${style.mono ? MONO : SANS}`
  g.letterSpacing = `${style.spacing ?? 0}px`
  return g.measureText(value).width
}

/** A filled panel with a soft shadow tinted to the scene. */
export function panel(g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number, fill: string, shadow: string, stroke?: string): void {
  g.save()
  g.shadowColor = shadow
  g.shadowBlur = 28
  g.shadowOffsetY = 10
  roundRect(g, x, y, w, h, r)
  g.fillStyle = fill
  g.fill()
  g.restore()
  if (stroke) {
    roundRect(g, x + 0.5, y + 0.5, w - 1, h - 1, r)
    g.strokeStyle = stroke
    g.lineWidth = 1
    g.stroke()
  }
}

/** A tick drawn stroke by stroke: `k` runs 0 to 1. */
export function check(g: CanvasRenderingContext2D, cx: number, cy: number, size: number, k: number, color: string, width: number): void {
  if (k <= 0) return
  const points: [number, number][] = [
    [cx - size * 0.45, cy + size * 0.02],
    [cx - size * 0.12, cy + size * 0.34],
    [cx + size * 0.48, cy - size * 0.32],
  ]
  const first = Math.min(1, k / 0.4)
  const second = Math.max(0, (k - 0.4) / 0.6)
  g.beginPath()
  g.moveTo(points[0][0], points[0][1])
  g.lineTo(points[0][0] + (points[1][0] - points[0][0]) * first, points[0][1] + (points[1][1] - points[0][1]) * first)
  if (second > 0) g.lineTo(points[1][0] + (points[2][0] - points[1][0]) * second, points[1][1] + (points[2][1] - points[1][1]) * second)
  g.strokeStyle = color
  g.lineWidth = width
  g.lineCap = 'round'
  g.lineJoin = 'round'
  g.stroke()
}
