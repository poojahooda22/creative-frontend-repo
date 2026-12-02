import { siX } from 'simple-icons'
import type { CardDef } from '../engine/card'
import { fall, laps, makeDrops } from '../engine/rain'
import { panel, text } from '../engine/ui'
import { env, outCubic, rgb, smooth } from '../engine/util'
import { Kit } from '../engine/world'

const NOTE_IN = 2.95
const NOTE_OUT = 4.5
const MARK = 1.1

const WHITE = rgb('#F2F2F2')
const INK = rgb('#161616')

export const x: CardDef = {
  meta: {
    slug: 'x',
    name: 'X',
    label: 'FORMERLY RAIN',
    caption: 'They renamed the rain. Nobody uses the new name.',
    tag: '#000000 · SINCE 2023',
    swatch: ['#F2F2F2'],
    theme: { bg: '#050505', ink: '#F2F2F2', rule: 'rgba(242,242,242,0.14)', accent: '#1D9BF0' },
  },
  create(world) {
    const kit = new Kit(world)
    const logo = kit.logo({ size: 2.5, parts: [{ d: siX.path, top: '#F2F2F2', front: '#A9A9A9', right: '#717171' }] })
    kit.floor({ pattern: 'grid', line: '#F2F2F2', lineAlpha: 0.06, shadow: '#000000', shadowAlpha: 0.85, glow: '#F2F2F2', glowAlpha: 0.08 }, logo)
    const marks = kit.marks(360)
    const streaks = kit.streaks(360)
    const drops = makeDrops(world, {
      count: 112,
      seed: 2023,
      rect: [24, 420, 696, 852],
      periods: [5 / 3, 5 / 4, 5 / 2],
      speed: [7.6, 10],
      length: [0.5, 1.6],
      logo,
    })

    return {
      kit,
      update(t) {
        for (const drop of drops) {
          for (let lap = 0; lap < laps(drop, MARK); lap++) {
            const state = fall(drop, t, lap)
            if (state.visible > 0.01) streaks.add([drop.x, state.y, drop.z], [0, state.visible, 0], 0.012 + drop.seed * 0.018, WHITE, 0.4 + drop.tone * 0.5)
            // Nothing here makes a ripple: every landing leaves the mark instead.
            if (state.falling || state.age >= MARK) continue
            const k = state.age / MARK
            const size = (drop.onLogo ? 0.06 : 0.07 + drop.seed * 0.07) * (0.5 + 0.5 * outCubic(Math.min(1, k * 5)))
            marks.add([drop.x, drop.land + 0.004, drop.z], size, 0.022, drop.onLogo ? INK : WHITE, (drop.onLogo ? 0.85 : 0.8) * (1 - k) * (1 - k), 'cross')
          }
        }
      },
      overlay(g, t) {
        const show = env(t, NOTE_IN, NOTE_IN + 0.16, NOTE_OUT, NOTE_OUT + 0.2)
        if (show <= 0.001) return
        const rise = (1 - outCubic(smooth(NOTE_IN, NOTE_IN + 0.4, t))) * 14
        const left = 136
        const top = 132 + rise
        g.globalAlpha = show
        panel(g, left, top, 448, 104, 14, '#16181C', 'rgba(0,0,0,0.6)', '#2F3336')
        // The two-heads glyph that marks a note.
        g.fillStyle = '#E7E9EA'
        for (const [cx, scale] of [[left + 27, 1], [left + 36.5, 0.8]] as const) {
          g.beginPath()
          g.arc(cx, top + 24, 3.4 * scale, 0, Math.PI * 2)
          g.fill()
          g.beginPath()
          g.arc(cx, top + 35, 6 * scale, Math.PI, 0)
          g.fill()
        }
        text(g, 'Readers added context', left + 50, top + 33, { size: 14, weight: 700, color: '#E7E9EA' })
        text(g, 'This is rain. It has always been rain.', left + 20, top + 62, { size: 15, weight: 400, color: '#E7E9EA' })
        text(g, 'Context is written by people who still call it rain.', left + 20, top + 85, { size: 11.5, weight: 400, color: '#71767B' })
        g.globalAlpha = 1
      },
      look(t) {
        return t > NOTE_IN && t < NOTE_OUT ? { tag: '#000000 · NOTED' } : {}
      },
    }
  },
}
