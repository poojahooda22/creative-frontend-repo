import { siStripe } from 'simple-icons'
import type { CardDef } from '../engine/card'
import { fall, laps, makeDrops } from '../engine/rain'
import { check, panel, text } from '../engine/ui'
import { env, hash, outBack, outCubic, rgb, smooth, type Rgb } from '../engine/util'
import { Kit } from '../engine/world'

const TOAST_IN = 3.05
const TOAST_OUT = 4.45
// Every streak leans the way Stripe's bands do.
const LEAN = 0.27
const RIPPLE = 0.9
const TICK = 0.85

const BLURPLE = rgb('#635BFF')
const PALETTE: [number, Rgb][] = [
  [0.56, BLURPLE],
  [0.74, rgb('#0FB4E6')],
  [0.88, rgb('#F2599B')],
  [1, rgb('#F5A623')],
]
const tone = (value: number): Rgb => (PALETTE.find(([limit]) => value <= limit) ?? PALETTE[0])[1]

export const stripe: CardDef = {
  meta: {
    slug: 'stripe',
    name: 'Stripe',
    label: 'PAYMENT RAIN',
    caption: 'Every drop lands. Minus 2.9% + 30¢.',
    tag: '#635BFF · 2.9% + 30¢',
    swatch: ['#635BFF'],
    theme: { bg: '#F6F9FC', ink: '#0A2540', rule: 'rgba(10,37,64,0.13)', accent: '#635BFF' },
  },
  create(world) {
    const kit = new Kit(world)
    const logo = kit.logo({ size: 2.7, parts: [{ d: siStripe.path, top: '#635BFF', front: '#4B44D8', right: '#3932AE' }] })
    kit.floor({ pattern: 'dots', line: '#0A2540', lineAlpha: 0.2, cell: 0.5, shadow: '#0A2540', shadowAlpha: 0.26 }, logo)
    const marks = kit.marks(340)
    const streaks = kit.streaks(340)
    const drops = makeDrops(world, {
      count: 104,
      seed: 2903,
      rect: [24, 420, 696, 852],
      periods: [5 / 3, 5 / 4, 5 / 2],
      speed: [7.4, 9.6],
      length: [0.6, 1.5],
      logo,
    })
    // A few landings on the floor show what arrived.
    const paid = drops.filter((drop, i) => !drop.onLogo && i % 7 === 0)

    return {
      kit,
      update(t) {
        for (const drop of drops) {
          const color = tone(drop.tone)
          for (let lap = 0; lap < laps(drop, RIPPLE); lap++) {
            const state = fall(drop, t, lap)
            if (state.visible > 0.01) {
              const lean = (state.y - drop.land) * LEAN
              streaks.add([drop.x + lean, state.y, drop.z], [state.visible * LEAN, state.visible, 0], 0.014 + drop.seed * 0.02, color, 0.9)
            }
            if (!state.falling && state.age < RIPPLE) {
              const k = state.age / RIPPLE
              const reach = drop.onLogo ? 0.1 + drop.seed * 0.08 : 0.16 + drop.seed * 0.24
              marks.add([drop.x, drop.land + 0.004, drop.z], 0.03 + reach * outCubic(k), 0.014, color, 0.62 * (1 - k) * (1 - k))
            }
          }
        }
        // The payment clears: one ring leaves the mark.
        const pulse = smooth(TOAST_IN, TOAST_IN + 0.9, t)
        if (pulse > 0 && pulse < 1) marks.add([0, 0.004, 0], 1.5 + 1.6 * outCubic(pulse), 0.02, BLURPLE, 0.5 * (1 - pulse))
      },
      overlay(g, t) {
        for (const [i, drop] of paid.entries()) {
          for (let lap = 0; lap < laps(drop, TICK); lap++) {
            const state = fall(drop, t, lap)
            if (state.falling || state.age > TICK) continue
            const k = state.age / TICK
            const [px, py] = world.project(drop.x, drop.land, drop.z)
            g.globalAlpha = (1 - k) * 0.9
            const amount = 8 + Math.floor(hash(i, 5) * 88)
            text(g, `+$${amount}.00`, px + 9, py - 6 - 16 * outCubic(k), { size: 10.5, weight: 600, mono: true, color: '#0A2540' })
          }
        }
        g.globalAlpha = 1

        const show = env(t, TOAST_IN, TOAST_IN + 0.14, TOAST_OUT, TOAST_OUT + 0.2)
        if (show <= 0.001) return
        const drop = (1 - outBack(smooth(TOAST_IN, TOAST_IN + 0.36, t))) * -16
        const x = 226
        const y = 138 + drop
        g.globalAlpha = show
        panel(g, x, y, 268, 62, 10, '#FFFFFF', 'rgba(50,50,93,0.22)', 'rgba(10,37,64,0.08)')
        g.beginPath()
        g.arc(x + 31, y + 31, 12, 0, Math.PI * 2)
        g.fillStyle = '#1FA971'
        g.fill()
        check(g, x + 31, y + 31, 11, smooth(TOAST_IN + 0.16, TOAST_IN + 0.46, t), '#FFFFFF', 2.2)
        text(g, 'Payment succeeded', x + 54, y + 28, { size: 14.5, weight: 600, color: '#0A2540', spacing: -0.1 })
        text(g, '$1,024.00 in. Fee $30.00.', x + 54, y + 45.5, { size: 11, weight: 500, mono: true, color: '#5E6E82' })
        g.globalAlpha = 1
      },
    }
  },
}
