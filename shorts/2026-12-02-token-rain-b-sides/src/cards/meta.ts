import { siMeta } from 'simple-icons'
import type { CardDef } from '../engine/card'
import { drawDrop, makeDrops } from '../engine/rain'
import { panel, text } from '../engine/ui'
import { env, mulberry, outBack, outCubic, rgb, smooth, warp, warpSpan, wrap } from '../engine/util'
import { Kit, type Hole } from '../engine/world'

// The feed refreshes: for a moment everything runs faster.
const RUSH = 3.1
const RUSHING = 3.36
const EASE = 3.92
const CALM = 4.3
const RATE = 2.4
const SPEED = 8.4

const BLUE = rgb('#0467DF')
const SKY = rgb('#4C9BF5')
const SLATE = rgb('#8296AD')

interface Bead {
  x: number
  z: number
  top: number
  offset: number
  period: number
  seed: number
}

export const meta: CardDef = {
  meta: {
    slug: 'meta',
    name: 'Meta',
    label: 'INFINITE SCROLL',
    caption: 'The rain never lands. The feed has no bottom.',
    tag: '#0467DF · FEED',
    swatch: ['#0467DF'],
    theme: { bg: '#F0F3F7', ink: '#1C2B33', rule: 'rgba(28,43,51,0.13)', accent: '#0467DF' },
  },
  create(world) {
    const kit = new Kit(world)
    const logo = kit.logo({ size: 3.1, depth: 0.5, parts: [{ d: siMeta.path, top: '#0467DF', front: '#0353B6', right: '#023F8C' }] })
    if (logo.holes.length < 2) throw new Error(`meta: expected two openings in the mark, found ${logo.holes.length}`)
    const wells: Hole[] = [logo.holes[0], logo.holes[logo.holes.length - 1]]
    // Each opening is a well: the floor inside it is dark, with nothing to land on.
    kit.floor({ pattern: 'dots', line: '#1C2B33', lineAlpha: 0.2, cell: 0.5, shadow: '#1C2B33', shadowAlpha: 0.24, well: '#011F4B', wellAlpha: 0.92 }, logo)
    const marks = kit.marks(320)
    const streaks = kit.streaks(320)
    const span = warpSpan(RUSH, RUSHING, EASE, CALM, RATE)

    // A light rain everywhere else lands the ordinary way, so the two wells read against it.
    const drizzle = makeDrops(world, {
      count: 54,
      seed: 6301,
      rect: [24, 420, 696, 852],
      periods: [span / 3, span / 4],
      speed: [7.4, 9.2],
      length: [0.5, 1.2],
      logo,
      skip: (x, z) => wells.some((well) => Math.hypot(x - well.x, z - well.z) < well.radius * 1.25),
    })

    // The rain over each opening of the loop falls straight in and is never seen to land.
    const random = mulberry(6302)
    const pour: Bead[] = wells.flatMap((well) =>
      Array.from({ length: 42 }, () => {
        const angle = random() * Math.PI * 2
        const reach = Math.sqrt(random()) * well.radius * 0.6
        const x = well.x + Math.cos(angle) * reach
        const z = well.z + Math.sin(angle) * reach
        const period = random() < 0.5 ? span / 4 : span / 5
        return { x, z, top: (world.project(x, 0, z)[1] + 40) / world.rise, offset: random() * period, period, seed: random() }
      }),
    )

    return {
      kit,
      update(t) {
        const clock = warp(t, RUSH, RUSHING, EASE, CALM, RATE)
        const rush = env(t, RUSH, RUSHING, EASE, CALM)
        const stretch = 1 + rush * 0.9

        for (const drop of drizzle) {
          drawDrop(drop, clock, streaks, marks, { color: SLATE, alpha: 0.6, width: 0.013 + drop.seed * 0.014, rippleAlpha: 0.5 })
        }

        for (const bead of pour) {
          const u = wrap(clock + bead.offset, bead.period)
          const y = bead.top - SPEED * u
          const length = (0.7 + bead.seed * 0.8) * stretch
          const width = 0.018 + bead.seed * 0.02
          const color = bead.seed < 0.3 ? SKY : BLUE
          if (y > 0) {
            streaks.add([bead.x, y, bead.z], [0, Math.min(length, bead.top - y), 0], width, color, 0.95)
            continue
          }
          // The tail follows the head down the well; nothing marks where it went.
          const left = length + y
          if (left > 0.01) streaks.add([bead.x, 0, bead.z], [0, left, 0], width, color, 0.95)
        }

        // Each opening breathes a ring as the feed refreshes.
        for (const well of wells) {
          for (const delay of [0, 0.3]) {
            const k = (t - RUSH - delay) / 0.9
            if (k > 0 && k < 1) marks.add([well.x, logo.topY + 0.006, well.z], well.radius * (0.6 + 1.5 * outCubic(k)), 0.02, SKY, 0.8 * (1 - k))
          }
        }
      },
      overlay(g, t) {
        const show = env(t, RUSH - 0.08, RUSH + 0.08, CALM, CALM + 0.2)
        if (show <= 0.001) return
        const y = 122 - (1 - outBack(smooth(RUSH - 0.08, RUSH + 0.3, t))) * 18
        g.globalAlpha = show
        panel(g, 302, y, 116, 32, 16, '#FFFFFF', 'rgba(28,43,51,0.2)', 'rgba(28,43,51,0.06)')
        g.strokeStyle = '#0467DF'
        g.lineWidth = 1.8
        g.lineCap = 'round'
        g.lineJoin = 'round'
        g.beginPath()
        g.moveTo(323, y + 22)
        g.lineTo(323, y + 11)
        g.moveTo(318.5, y + 15.5)
        g.lineTo(323, y + 11)
        g.lineTo(327.5, y + 15.5)
        g.stroke()
        text(g, 'New posts', 336, y + 20.5, { size: 12.5, weight: 600, color: '#0467DF' })
        g.globalAlpha = 1
      },
      look(t) {
        return t > RUSH && t < CALM ? { tag: '#0467DF · REFRESH' } : {}
      },
    }
  },
}
