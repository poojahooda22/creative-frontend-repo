import type { CardDef } from '../engine/card'
import { drawDrop, makeDrops, type Drop } from '../engine/rain'
import { measure, roundRect, text } from '../engine/ui'
import { env, LOOP, mulberry, outBack, outCubic, rgb, smooth, wrap, type Rgb } from '../engine/util'
import { Kit } from '../engine/world'

// A light drizzle of pings, until someone types @channel.
const TYPING = 2.2
const SENT = 2.95
const POUR_FROM = 3.2
const POUR_TO = 4.35
const READ = 4.7
const POUR_SPEED = 10.5

const COLORS: Rgb[] = [rgb('#E01E5A'), rgb('#36C5F0'), rgb('#2EB67D'), rgb('#ECB22E')]

interface Pour {
  drop: Drop
  /** Loop time it lands. */
  landing: number
}

export const slack: CardDef = {
  meta: {
    slug: 'slack',
    name: 'Slack',
    label: '@CHANNEL',
    caption: 'Someone typed @channel. Now it pours.',
    tag: '#E01E5A · 0 UNREAD',
    swatch: ['#36C5F0', '#2EB67D', '#E01E5A', '#ECB22E'],
    theme: { bg: '#2A0E2C', ink: '#FBF7FB', rule: 'rgba(251,247,251,0.15)', accent: '#ECB22E' },
  },
  create(world) {
    const kit = new Kit(world)
    // The mark is one motif turned four times: a bar and a drop in each colour.
    const logo = kit.logo({
      size: 2.5,
      depth: 0.44,
      parts: [
        {
          d: 'M25.8 77.6c0 7.1-5.8 12.9-12.9 12.9S0 84.7 0 77.6s5.8-12.9 12.9-12.9h12.9v12.9zm6.5 0c0-7.1 5.8-12.9 12.9-12.9s12.9 5.8 12.9 12.9v32.3c0 7.1-5.8 12.9-12.9 12.9s-12.9-5.8-12.9-12.9V77.6z',
          top: '#E01E5A',
        },
        {
          d: 'M45.2 25.8c-7.1 0-12.9-5.8-12.9-12.9S38.1 0 45.2 0s12.9 5.8 12.9 12.9v12.9H45.2zm0 6.5c7.1 0 12.9 5.8 12.9 12.9s-5.8 12.9-12.9 12.9H12.9C5.8 58.1 0 52.3 0 45.2s5.8-12.9 12.9-12.9h32.3z',
          top: '#36C5F0',
        },
        {
          d: 'M97 45.2c0-7.1 5.8-12.9 12.9-12.9s12.9 5.8 12.9 12.9-5.8 12.9-12.9 12.9H97V45.2zm-6.5 0c0 7.1-5.8 12.9-12.9 12.9s-12.9-5.8-12.9-12.9V12.9C64.7 5.8 70.5 0 77.6 0s12.9 5.8 12.9 12.9v32.3z',
          top: '#2EB67D',
        },
        {
          d: 'M77.6 97c7.1 0 12.9 5.8 12.9 12.9s-5.8 12.9-12.9 12.9-12.9-5.8-12.9-12.9V97h12.9zm0-6.5c-7.1 0-12.9-5.8-12.9-12.9s5.8-12.9 12.9-12.9h32.3c7.1 0 12.9 5.8 12.9 12.9s-5.8 12.9-12.9 12.9H77.6z',
          top: '#ECB22E',
        },
      ],
    })
    kit.floor({ pattern: 'dots', line: '#FBF7FB', lineAlpha: 0.14, cell: 0.5, shadow: '#0E0310', shadowAlpha: 0.75, glow: '#FBF7FB', glowAlpha: 0.08 }, logo)
    const marks = kit.marks(420)
    const streaks = kit.streaks(420)

    const drizzle = makeDrops(world, { count: 26, seed: 4801, rect: [24, 420, 696, 852], periods: [5 / 2, 5 / 3], speed: [7, 8.6], length: [0.4, 0.9], logo })
    const random = mulberry(4802)
    const pour: Pour[] = makeDrops(world, { count: 190, seed: 4803, rect: [24, 420, 696, 852], periods: [LOOP], speed: [POUR_SPEED, POUR_SPEED], length: [0.9, 2], logo }).map((drop) => {
      // Thick at the start, thinning out.
      const share = Math.pow(random(), 1.7)
      return { drop, landing: POUR_FROM + share * (POUR_TO - POUR_FROM) }
    })

    // Every landing is an unread message, until the channel is marked read.
    const landings: number[] = [
      ...pour.map((item) => item.landing),
      ...drizzle.flatMap((drop) => {
        const first = wrap((drop.top - drop.land) / drop.speed - drop.offset, drop.period)
        const times: number[] = []
        for (let at = first; at < LOOP; at += drop.period) times.push(at)
        return times
      }),
    ]
    const unread = (t: number): number => landings.reduce((count, at) => count + (wrap(at - READ) <= wrap(t - READ) ? 1 : 0), 0)
    const beforeRead = landings.length
    const firstAfterRead = Math.min(...landings.map((at) => wrap(at - READ)))

    return {
      kit,
      update(t) {
        for (const drop of drizzle) {
          drawDrop(drop, t, streaks, marks, { color: COLORS[Math.floor(drop.tone * 4)], alpha: 0.85, width: 0.016 + drop.seed * 0.012, rippleAlpha: 0.7 })
        }
        for (const { drop, landing } of pour) {
          const travel = (drop.top - drop.land) / POUR_SPEED
          const u = t - (landing - travel)
          if (u < 0 || u > travel + 1.2) continue
          const color = COLORS[Math.floor(drop.tone * 4)]
          const width = 0.02 + drop.seed * 0.022
          if (u < travel) {
            const y = drop.top - POUR_SPEED * u
            streaks.add([drop.x, y, drop.z], [0, Math.min(drop.length, drop.top - y), 0], width, color, 0.95)
            continue
          }
          const age = u - travel
          const left = drop.length - POUR_SPEED * age
          if (left > 0.01) streaks.add([drop.x, drop.land, drop.z], [0, left, 0], width, color, 0.95)
          if (age < 0.9) {
            const k = age / 0.9
            const reach = drop.onLogo ? 0.1 + drop.seed * 0.1 : 0.18 + drop.seed * 0.3
            marks.add([drop.x, drop.land + 0.004, drop.z], 0.03 + reach * outCubic(k), 0.016, color, 0.75 * (1 - k) * (1 - k))
          }
        }
      },
      overlay(g, t) {
        // The message that starts it.
        const typing = env(t, TYPING, TYPING + 0.12, SENT - 0.06, SENT)
        if (typing > 0.001) {
          g.globalAlpha = typing
          const width = text(g, 'Priya is typing', 232, 164, { size: 12.5, weight: 500, color: 'rgba(251,247,251,0.6)' })
          for (let i = 0; i < 3; i++) {
            const bob = Math.max(0, Math.sin((t - TYPING) * 9 - i * 0.9))
            g.beginPath()
            g.arc(232 + width + 8 + i * 7, 160 - bob * 3, 2, 0, Math.PI * 2)
            g.fillStyle = 'rgba(251,247,251,0.6)'
            g.fill()
          }
        }
        const sent = env(t, SENT, SENT + 0.1, READ - 0.1, READ + 0.08)
        if (sent > 0.001) {
          const settle = (1 - outBack(smooth(SENT, SENT + 0.3, t))) * 10
          const y = 132 + settle
          g.globalAlpha = sent
          roundRect(g, 232, y, 38, 38, 8)
          g.fillStyle = '#36C5F0'
          g.fill()
          text(g, 'P', 251, y + 26, { size: 19, weight: 700, color: '#2A0E2C', align: 'center' })
          const name = text(g, 'Priya Nair', 282, y + 15, { size: 14.5, weight: 700, color: '#FBF7FB' })
          text(g, '9:41 AM', 282 + name + 8, y + 15, { size: 11, weight: 400, color: 'rgba(251,247,251,0.5)' })
          const mention = measure(g, '@channel', { size: 15, weight: 500 })
          roundRect(g, 280, y + 21, mention + 6, 20, 4)
          g.fillStyle = 'rgba(236,178,46,0.22)'
          g.fill()
          text(g, '@channel', 283, y + 36, { size: 15, weight: 500, color: '#ECB22E' })
          text(g, 'quick question', 283 + mention + 9, y + 36, { size: 15, weight: 400, color: '#FBF7FB' })
        }
        g.globalAlpha = 1

        // The badge on the corner of the mark: it counts up, then shrinks away when the channel is read.
        const sinceRead = wrap(t - READ)
        const clearing = sinceRead < 0.18
        const count = clearing ? beforeRead : unread(t)
        const scale = clearing ? 1 - smooth(0, 0.18, sinceRead) : outBack(smooth(0, 0.28, sinceRead - firstAfterRead))
        if (count > 0 && scale > 0.01) {
          const [bx, by] = world.project(logo.half[0] * 0.8, logo.topY + 0.3, -logo.half[1] * 0.8)
          const label = count > 99 ? '99+' : String(count)
          const width = Math.max(24, measure(g, label, { size: 13, weight: 700 }) + 14)
          g.translate(bx, by)
          g.scale(scale, scale)
          roundRect(g, -width / 2, -12, width, 24, 12)
          g.fillStyle = '#E01E5A'
          g.fill()
          g.strokeStyle = '#2A0E2C'
          g.lineWidth = 2.5
          g.stroke()
          text(g, label, 0, 4.8, { size: 13, weight: 700, color: '#FFFFFF', align: 'center' })
        }
      },
      look(t) {
        const count = unread(t)
        return { tag: `#E01E5A · ${count > 99 ? '99+' : count} UNREAD` }
      },
    }
  },
}
