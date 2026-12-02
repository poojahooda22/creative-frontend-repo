import type { CardDef } from '../engine/card'
import { drawDrop, makeDrops } from '../engine/rain'
import { roundRect, text } from '../engine/ui'
import { env, lerp, outBack, outCubic, rgb, smooth, warp, warpSpan } from '../engine/util'
import { Kit } from '../engine/world'

// The rain stops in mid-air while the prompt is up, then carries on.
const SLOW = 2.85
const STOP = 3.1
const GO = 4.1
const FULL = 4.35
const PRESS = 3.86

const RED = rgb('#E50914')
const CREAM = rgb('#F5F5F1')

export const netflix: CardDef = {
  meta: {
    slug: 'netflix',
    name: 'Netflix',
    label: 'STILL WATCHING',
    caption: 'Three episodes of rain. Are you still watching?',
    tag: '#E50914 · AUTOPLAY',
    swatch: ['#E50914'],
    theme: { bg: '#0C0B0B', ink: '#F5F5F1', rule: 'rgba(245,245,241,0.12)', accent: '#E50914' },
  },
  create(world) {
    const kit = new Kit(world)
    // The mark is two posts and a band that crosses in front of them.
    const logo = kit.logo({
      size: 2.9,
      parts: [
        { d: 'M13.887 0v9.172l4.715 13.33V0h-4.715z', top: '#B1060F' },
        { d: 'M5.398 1.5V24c1.873-.225 2.81-.312 4.715-.398V14.83L5.398 1.5z', top: '#B1060F' },
        { d: 'M5.398 0l8.348 23.602c2.346.059 4.856.398 4.856.398L10.113 0H5.398z', top: '#E50914', lift: 0.03 },
      ],
    })
    kit.floor({ pattern: 'grid', line: '#F5F5F1', lineAlpha: 0.055, shadow: '#000000', shadowAlpha: 0.78, glow: '#F5F5F1', glowAlpha: 0.07 }, logo)
    const marks = kit.marks(360)
    const streaks = kit.streaks(360)
    const span = warpSpan(SLOW, STOP, GO, FULL, 0)
    const drops = makeDrops(world, {
      count: 118,
      seed: 1107,
      rect: [24, 420, 696, 852],
      periods: [span / 3, span / 2],
      speed: [7.6, 10.4],
      length: [0.5, 1.7],
      logo,
    })

    return {
      kit,
      update(t) {
        const clock = warp(t, SLOW, STOP, GO, FULL, 0)
        const held = env(t, SLOW, STOP, GO, FULL)
        logo.tint([0.05, 0.04, 0.04], held * 0.35)
        for (const drop of drops) {
          const red = drop.tone < 0.7
          drawDrop(drop, clock, streaks, marks, {
            color: red ? RED : CREAM,
            alpha: (red ? 0.95 : 0.5) * lerp(1, 0.42, held),
            width: 0.012 + drop.seed * drop.seed * 0.034,
            ripple: red ? RED : CREAM,
            rippleAlpha: 0.55,
          })
        }
      },
      overlay(g, t) {
        const show = env(t, STOP - 0.1, STOP + 0.12, GO - 0.1, GO + 0.08)
        if (show <= 0.001) return
        const rise = (1 - outCubic(smooth(STOP - 0.1, STOP + 0.2, t))) * 10
        g.globalAlpha = show
        text(g, 'Are you still watching?', 360, 300 + rise, { size: 25, weight: 600, color: '#F5F5F1', align: 'center', spacing: -0.3 })

        // "Continue" is pressed just before the rain starts again.
        const pressed = env(t, PRESS, PRESS + 0.07, PRESS + 0.12, PRESS + 0.3)
        const pop = outBack(smooth(STOP, STOP + 0.28, t))
        const w = 138 * (0.94 + 0.06 * pop) * (1 - 0.04 * pressed)
        const h = 40 * (0.94 + 0.06 * pop) * (1 - 0.04 * pressed)
        roundRect(g, 284 - w / 2, 349 + rise - h / 2, w, h, 4)
        g.fillStyle = pressed > 0.5 ? '#C9C9C5' : '#F5F5F1'
        g.fill()
        text(g, 'Continue', 284, 354.5 + rise, { size: 15, weight: 600, color: '#0C0B0B', align: 'center' })
        roundRect(g, 372.5, 329.5 + rise, 127, 39, 4)
        g.strokeStyle = 'rgba(245,245,241,0.5)'
        g.lineWidth = 1
        g.stroke()
        text(g, 'Exit', 436, 354.5 + rise, { size: 15, weight: 500, color: '#F5F5F1', align: 'center' })
        g.globalAlpha = 1
      },
      look(t) {
        return t > STOP - 0.05 && t < GO ? { tag: '#E50914 · PAUSED' } : {}
      },
    }
  },
}
