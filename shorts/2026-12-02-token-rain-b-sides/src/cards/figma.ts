import type { CardDef } from '../engine/card'
import { fall, laps, makeDrops } from '../engine/rain'
import { roundRect, text, measure } from '../engine/ui'
import { env, inOutCubic, lerp, outCubic, rgb, smooth, TAU, wrap } from '../engine/util'
import { Kit } from '../engine/world'

// A cursor drags a frame around the rain and turns auto layout on: every drop snaps to one grid.
const DRAG = 2.2
const FRAMED = 2.62
const SNAP = 2.74
const SNAPPED = 3.12
const FREE = 3.98
const FREED = 4.36
const SPEED = 8
const RIPPLE = 0.85
// The grid the frame's drops snap to, in design pixels.
const COLUMN = 32
const ROW = 44
const DASH = 20
const FRAME: [number, number, number, number] = [92, 104, 628, 446]
const FIRST_COLUMN = FRAME[0] + COLUMN / 2

const WHITE = rgb('#F5F5F5')
const BLUE = '#0D99FF'
const PINK = '#FF3EB5'

type Key = [number, number, number]

/** A point that eases through timed positions. */
function along(keys: Key[], t: number): [number, number] {
  for (let i = 1; i < keys.length; i++) {
    if (t <= keys[i][0]) {
      const k = inOutCubic((t - keys[i - 1][0]) / (keys[i][0] - keys[i - 1][0]))
      return [lerp(keys[i - 1][1], keys[i][1], k), lerp(keys[i - 1][2], keys[i][2], k)]
    }
  }
  const last = keys[keys.length - 1]
  return [last[1], last[2]]
}

const DESIGNER: Key[] = [
  [0, 566, 300],
  [1.5, 318, 214],
  [DRAG, FRAME[0], FRAME[1]],
  [FRAMED, FRAME[2], FRAME[3]],
  [FREE, FRAME[2] + 6, FRAME[3] + 8],
  [5, 566, 300],
]

function cursor(g: CanvasRenderingContext2D, x: number, y: number, color: string, name: string): void {
  g.beginPath()
  g.moveTo(x, y)
  g.lineTo(x, y + 16)
  g.lineTo(x + 4.6, y + 12)
  g.lineTo(x + 11.4, y + 12)
  g.closePath()
  g.fillStyle = color
  g.fill()
  g.strokeStyle = '#FFFFFF'
  g.lineWidth = 1
  g.lineJoin = 'round'
  g.stroke()
  const width = measure(g, name, { size: 10.5, weight: 500 }) + 12
  roundRect(g, x + 11, y + 15, width, 18, 4)
  g.fillStyle = color
  g.fill()
  text(g, name, x + 17, y + 27.8, { size: 10.5, weight: 500, color: '#FFFFFF' })
}

export const figma: CardDef = {
  meta: {
    slug: 'figma',
    name: 'Figma',
    label: 'AUTO LAYOUT',
    caption: 'Auto layout on. Even the rain is 8px apart.',
    tag: '5-COLOR · MULTIPLAYER',
    swatch: ['#F24E1E', '#A259FF', '#1ABCFE', '#0ACF83'],
    theme: { bg: '#1E1E1E', ink: '#F5F5F5', rule: 'rgba(245,245,245,0.13)', accent: '#0D99FF' },
  },
  create(world) {
    const kit = new Kit(world)
    // Five shapes on a two-by-three grid of 8-unit cells.
    const logo = kit.logo({
      size: 2.7,
      parts: [
        { d: 'M8 0H4a4 4 0 0 0 0 8h4z', top: '#F24E1E' },
        { d: 'M8 0h4a4 4 0 0 1 0 8H8z', top: '#FF7262' },
        { d: 'M8 8H4a4 4 0 0 0 0 8h4z', top: '#A259FF' },
        { d: 'M16 12a4 4 0 1 1-8 0a4 4 0 1 1 8 0z', top: '#1ABCFE' },
        { d: 'M4 16h4v4a4 4 0 1 1-4-4z', top: '#0ACF83' },
      ],
    })
    kit.floor({ pattern: 'grid', line: '#F5F5F5', lineAlpha: 0.06, cell: 0.44, shadow: '#000000', shadowAlpha: 0.7, glow: '#F5F5F5', glowAlpha: 0.06 }, logo)
    const marks = kit.marks(520)
    const streaks = kit.streaks(520)
    const drops = makeDrops(world, {
      count: 190,
      seed: 8008,
      rect: [24, 420, 696, 852],
      periods: [5 / 3, 5 / 4],
      speed: [SPEED, SPEED],
      length: [0.4, 1.05],
      logo,
    })

    return {
      kit,
      update(t) {
        const snap = inOutCubic(smooth(SNAP, SNAPPED, t)) * (1 - inOutCubic(smooth(FREE, FREED, t)))
        // The grid's rows fall at the rain's own speed, so snapped drops keep falling in step.
        const phase = wrap(SPEED * world.rise * t, ROW)
        const [x0, y0, x1, y1] = FRAME
        for (const drop of drops) {
          const width = 0.013 + drop.seed * 0.014
          for (let lap = 0; lap < laps(drop, RIPPLE); lap++) {
            const state = fall(drop, t, lap)
            if (state.falling) {
              // Only what is inside the frame obeys it; the rain outside stays rain.
              const [px, py] = world.project(drop.x, state.y, drop.z)
              const inside = smooth(x0 - 6, x0 + 10, px) * (1 - smooth(x1 - 10, x1 + 6, px)) * smooth(y0 - 4, y0 + 30, py) * (1 - smooth(y1 - 34, y1 + 2, py))
              const hold = snap * inside
              if (hold > 0.001) {
                const column = Math.round((px - FIRST_COLUMN) / COLUMN) * COLUMN + FIRST_COLUMN
                const row = Math.round((py - phase) / ROW) * ROW + phase
                const [x, y] = world.place(lerp(px, column, hold), lerp(py, row, hold), drop.z)
                streaks.add([x, y, drop.z], [0, lerp(state.visible, DASH / world.rise, hold), 0], lerp(width, 0.026, hold), WHITE, lerp(0.72, 1, hold), 'bar')
              } else {
                streaks.add([drop.x, state.y, drop.z], [0, state.visible, 0], width, WHITE, 0.72, 'bar')
              }
              continue
            }
            if (state.visible > 0.01) streaks.add([drop.x, drop.land, drop.z], [0, state.visible, 0], width, WHITE, 0.72, 'bar')
            if (state.age < RIPPLE) {
              const k = state.age / RIPPLE
              const reach = drop.onLogo ? 0.1 + drop.seed * 0.08 : 0.16 + drop.seed * 0.22
              marks.add([drop.x, drop.land + 0.004, drop.z], 0.03 + reach * outCubic(k), 0.013, WHITE, 0.46 * (1 - k) * (1 - k))
            }
          }
        }
      },
      overlay(g, t) {
        const [x0, y0, x1, y1] = FRAME
        const drawn = smooth(DRAG, FRAMED, t)
        const shown = env(t, DRAG, DRAG + 0.05, FREE, FREED)
        if (shown > 0.001 && drawn > 0) {
          const [cx, cy] = along(DESIGNER, Math.min(t, FRAMED))
          const right = Math.max(x0 + 1, t < FRAMED ? cx : x1)
          const bottom = Math.max(y0 + 1, t < FRAMED ? cy : y1)
          g.globalAlpha = shown
          g.fillStyle = 'rgba(13,153,255,0.05)'
          g.fillRect(x0, y0, right - x0, bottom - y0)
          g.strokeStyle = BLUE
          g.lineWidth = 1.5
          g.strokeRect(x0, y0, right - x0, bottom - y0)
          for (const [hx, hy] of [[x0, y0], [right, y0], [x0, bottom], [right, bottom]]) {
            g.fillStyle = '#FFFFFF'
            g.fillRect(hx - 3.5, hy - 3.5, 7, 7)
            g.strokeRect(hx - 3.5, hy - 3.5, 7, 7)
          }
          text(g, 'Rain', x0, y0 - 7, { size: 11, weight: 500, color: BLUE })
          const size = `${Math.round(right - x0)} × ${Math.round(bottom - y0)}`
          const width = measure(g, size, { size: 10.5, weight: 500, mono: true }) + 12
          roundRect(g, (x0 + right) / 2 - width / 2, bottom + 7, width, 18, 3)
          g.fillStyle = BLUE
          g.fill()
          text(g, size, (x0 + right) / 2, bottom + 19.6, { size: 10.5, weight: 500, mono: true, color: '#FFFFFF', align: 'center' })

          // Auto layout's spacing marks, once the grid has formed.
          const spaced = env(t, SNAPPED - 0.1, SNAPPED + 0.12, FREE - 0.1, FREE + 0.08)
          if (spaced > 0.001) {
            g.globalAlpha = shown * spaced
            for (const [mx, my] of [[FIRST_COLUMN + COLUMN * 3.5, 178], [FIRST_COLUMN + COLUMN * 10.5, 250], [FIRST_COLUMN + COLUMN * 6.5, 336]]) {
              g.fillStyle = PINK
              g.fillRect(mx - 14, my - 0.5, 28, 1)
              g.fillRect(mx - 14, my - 4, 1, 8)
              g.fillRect(mx + 13, my - 4, 1, 8)
              roundRect(g, mx - 8, my - 19, 16, 13, 2)
              g.fill()
              text(g, '8', mx, my - 9, { size: 9.5, weight: 600, mono: true, color: '#FFFFFF', align: 'center' })
            }
          }
          g.globalAlpha = 1
        }

        // The shortcut, shown as the designer presses it.
        const hint = env(t, FRAMED + 0.02, FRAMED + 0.12, SNAPPED + 0.3, SNAPPED + 0.5)
        const [cx, cy] = along(DESIGNER, t)
        if (hint > 0.001) {
          g.globalAlpha = hint
          roundRect(g, cx - 104, cy - 34, 92, 24, 6)
          g.fillStyle = '#2C2C2C'
          g.fill()
          g.strokeStyle = 'rgba(255,255,255,0.14)'
          g.lineWidth = 1
          g.stroke()
          text(g, 'Shift + A', cx - 58, cy - 17.5, { size: 11.5, weight: 500, mono: true, color: '#F5F5F5', align: 'center' })
          g.globalAlpha = 1
        }
        cursor(g, cx, cy, '#0ACF83', 'Mira')
        const drift = (t / 5) * TAU
        cursor(g, 132 + 30 * Math.sin(drift), 768 + 20 * Math.sin(2 * drift + 1), '#A259FF', 'Kofi')
      },
    }
  },
}
