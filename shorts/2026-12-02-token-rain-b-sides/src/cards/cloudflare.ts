import { siCloudflare } from 'simple-icons'
import type { CardDef } from '../engine/card'
import { makeDrops } from '../engine/rain'
import { check, panel, text } from '../engine/ui'
import { subpaths } from '../engine/svg'
import { env, outBack, outCubic, rgb, smooth, TAU, wrap } from '../engine/util'
import { Kit } from '../engine/world'

// An unseen checkpoint hangs over the mark; only the challenge box shows where it is. Rain is grey
// above it and orange below it. While the challenge is up, drops wait there in mid-air, and all of
// them fall together once it passes.
const ASK = 2.7
const SPIN = 2.98
const PASS = 3.84
const GONE = 4.4
const GATE = 3.1 // height of the checkpoint above the floor
const REACH = 2.2 // half the width of the area it covers
const STUB = 0.3 // what shows of a drop while it waits
const RIPPLE = 0.9
// The longest a held drop can add to its cycle: the whole challenge, the stagger, then its ripple.
const HELD_LIFE = PASS - ASK + 0.3 + RIPPLE

const ORANGE = rgb('#F38020')
const AMBER = rgb('#FAAE40')
const GREY = rgb('#8C9198')

export const cloudflare: CardDef = {
  meta: {
    slug: 'cloudflare',
    name: 'Cloudflare',
    label: 'ORANGE CLOUD',
    caption: 'Rain must verify it is human before landing.',
    tag: '#F38020 · PROXIED',
    swatch: ['#F38020'],
    theme: { bg: '#F5F6F7', ink: '#1F2023', rule: 'rgba(31,32,35,0.13)', accent: '#E8730F' },
  },
  create(world) {
    const kit = new Kit(world)
    const [cloud, wisp] = subpaths(siCloudflare.path)
    const logo = kit.logo({
      size: 3,
      depth: 0.5,
      parts: [
        { d: cloud, top: '#F38020', front: '#D2690F', right: '#A9530A' },
        { d: wisp, top: '#FAAE40', front: '#DE9126', right: '#B87418' },
      ],
    })
    kit.floor({ pattern: 'dots', line: '#1F2023', lineAlpha: 0.2, cell: 0.5, shadow: '#3A2A1A', shadowAlpha: 0.26 }, logo)
    const marks = kit.marks(520)
    const streaks = kit.streaks(520)
    const drops = makeDrops(world, {
      count: 128,
      seed: 5220,
      rect: [24, 420, 696, 852],
      periods: [5 / 3, 5 / 4, 5 / 2],
      speed: [7.6, 9.8],
      length: [0.6, 1.5],
      logo,
    })

    return {
      kit,
      update(t) {
        for (const drop of drops) {
          const gated = Math.abs(drop.x) < REACH && Math.abs(drop.z) < REACH
          const width = 0.013 + drop.seed * 0.017
          const toGate = (drop.top - GATE) / drop.speed
          const natural = (drop.top - drop.land) / drop.speed
          const cycles = Math.ceil((natural + (gated ? HELD_LIFE : RIPPLE)) / drop.period)
          const sinceStart = wrap(t + drop.offset, drop.period)

          for (let lap = 0; lap < cycles; lap++) {
            const u = sinceStart + lap * drop.period
            // When this cycle reached the checkpoint, on the same timeline as t.
            const reached = t - u + toGate
            const reachedInLoop = wrap(reached)
            const held = gated && reachedInLoop > ASK && reachedInLoop < PASS

            if (!held) {
              const y = drop.top - drop.speed * u
              const through = gated && y < GATE
              if (y > drop.land) {
                streaks.add([drop.x, y, drop.z], [0, Math.min(drop.length, drop.top - y), 0], width, through ? ORANGE : GREY, through ? 0.95 : 0.62)
                continue
              }
              const age = u - natural
              const left = drop.length - drop.speed * age
              if (left > 0.01) streaks.add([drop.x, drop.land, drop.z], [0, left, 0], width, gated ? ORANGE : GREY, gated ? 0.95 : 0.62)
              if (age < RIPPLE) ripple(drop.x, drop.land, drop.z, age, drop.onLogo, drop.seed, gated)
              continue
            }

            // Held: it falls to the checkpoint, waits, and is let go a moment after the tick.
            const release = PASS + 0.04 + drop.seed * 0.24 + (reached - reachedInLoop)
            if (t < reached) {
              const y = drop.top - drop.speed * u
              streaks.add([drop.x, y, drop.z], [0, Math.min(drop.length, drop.top - y), 0], width, GREY, 0.62)
            } else if (t < release) {
              const waited = t - reached
              streaks.add([drop.x, GATE, drop.z], [0, Math.max(STUB, drop.length - drop.speed * waited), 0], width, GREY, 0.7)
            } else {
              const fallen = (t - release) * drop.speed
              const y = GATE - fallen
              if (y > drop.land) {
                streaks.add([drop.x, y, drop.z], [0, Math.min(drop.length, STUB + fallen), 0], width, ORANGE, 0.95)
              } else {
                const age = t - release - (GATE - drop.land) / drop.speed
                const left = drop.length - drop.speed * age
                if (left > 0.01) streaks.add([drop.x, drop.land, drop.z], [0, left, 0], width, ORANGE, 0.95)
                if (age < RIPPLE) ripple(drop.x, drop.land, drop.z, age, drop.onLogo, drop.seed, true)
              }
            }
          }
        }

        function ripple(x: number, land: number, z: number, age: number, onLogo: boolean, seed: number, proxied: boolean): void {
          const k = age / RIPPLE
          const reach = onLogo ? 0.1 + seed * 0.08 : 0.16 + seed * 0.24
          // On the mark's own orange top an orange ring would vanish, so those are amber.
          const color = !proxied ? GREY : onLogo ? AMBER : ORANGE
          marks.add([x, land + 0.004, z], 0.03 + reach * outCubic(k), 0.014, color, (proxied ? 0.72 : 0.5) * (1 - k) * (1 - k))
        }
      },
      overlay(g, t) {
        const show = env(t, ASK, ASK + 0.14, GONE, GONE + 0.18)
        if (show <= 0.001) return
        const pop = 0.92 + 0.08 * outBack(smooth(ASK, ASK + 0.34, t))
        const w = 262
        const h = 62
        // The box sits at the middle of the checkpoint.
        const [cx, cy] = world.project(0, GATE, 0)
        g.globalAlpha = show
        g.translate(cx, cy)
        g.scale(pop, pop)
        g.translate(-w / 2, -h / 2)
        panel(g, 0, 0, w, h, 4, '#FAFAFA', 'rgba(31,32,35,0.2)', '#D8DADD')

        const passed = t >= PASS
        if (passed) {
          g.beginPath()
          g.arc(31, 31, 13, 0, TAU)
          g.fillStyle = '#0B8A3E'
          g.fill()
          check(g, 31, 31, 12, smooth(PASS, PASS + 0.24, t), '#FFFFFF', 2.3)
        } else if (t >= SPIN) {
          g.lineWidth = 2.6
          g.lineCap = 'round'
          g.beginPath()
          g.arc(31, 31, 11.5, 0, TAU)
          g.strokeStyle = '#E3E5E8'
          g.stroke()
          const turn = (t - SPIN) * TAU * 1.5
          g.beginPath()
          g.arc(31, 31, 11.5, turn, turn + TAU * 0.3)
          g.strokeStyle = '#F38020'
          g.stroke()
        } else {
          g.beginPath()
          g.roundRect(19.5, 19.5, 23, 23, 3)
          g.fillStyle = '#FFFFFF'
          g.fill()
          g.strokeStyle = '#6B6F76'
          g.lineWidth = 1.5
          g.stroke()
        }
        text(g, passed ? 'Success!' : t >= SPIN ? 'Verifying...' : 'Verify you are human', 56, 36, { size: 14, weight: 500, color: '#1F2023' })
        text(g, 'CLOUDFLARE', w - 13, 31, { size: 7.5, weight: 700, color: '#6B6F76', align: 'right', spacing: 0.7 })
        text(g, 'Privacy · Terms', w - 13, 43, { size: 7, weight: 500, color: '#8B9097', align: 'right' })
        g.globalAlpha = 1
      },
      look(t) {
        return t > ASK && t < PASS ? { tag: '#F38020 · CHALLENGE' } : {}
      },
    }
  },
}
