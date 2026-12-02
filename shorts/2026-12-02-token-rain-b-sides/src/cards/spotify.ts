import { siSpotify } from 'simple-icons'
import type { CardDef } from '../engine/card'
import { LANDING } from '../engine/rain'
import { hash, inCubic, lerp, LOOP, mixRgb, mulberry, outCubic, rgb, smooth, TAU, wrap } from '../engine/util'
import { Kit } from '../engine/world'

// 120 beats a minute: a beat every half second, ten to the loop.
const BEAT = 0.5
// Beats 6 and 7 are held back; everything they owed lands together on beat 8.
const PLAYED = [0, 1, 2, 3, 4, 5, 8, 9]
const THE_DROP = 8
const SPEED = 9
const BARS = 40
const RING = 2.42

const GREEN = rgb('#1ED760')
const DEEP = rgb('#0C3A1D')
const WHITE = rgb('#F2F5F2')

interface Note {
  x: number
  z: number
  land: number
  top: number
  onLogo: boolean
  beat: number
  seed: number
  white: boolean
}

/** The most recent played beat at loop time t, and the seconds since it. */
function lastBeat(t: number): { beat: number; since: number } {
  const now = Math.floor(t / BEAT + 1e-6)
  let beat = PLAYED[0]
  for (const candidate of PLAYED) if (candidate <= now) beat = candidate
  return { beat, since: t - beat * BEAT }
}

export const spotify: CardDef = {
  meta: {
    slug: 'spotify',
    name: 'Spotify',
    label: 'BEAT DROP',
    caption: 'It only rains on the beat.',
    tag: '#1ED760 · 120 BPM',
    swatch: ['#1ED760'],
    theme: { bg: '#0A0E0B', ink: '#F2F5F2', rule: 'rgba(242,245,242,0.12)', accent: '#1ED760' },
  },
  create(world) {
    const kit = new Kit(world)
    const logo = kit.logo({ size: 2.5, parts: [{ d: siSpotify.path, top: '#1ED760', front: '#17A84B', right: '#0F7E37' }] })
    const floor = kit.floor({ pattern: 'none', line: '#F2F5F2', lineAlpha: 0, shadow: '#000000', shadowAlpha: 0.42, glow: '#F2F5F2', glowAlpha: 0.03 }, logo)
    const boxes = kit.boxes(BARS)
    const marks = kit.marks(320)
    const streaks = kit.streaks(320)

    const random = mulberry(1206)
    const notes: Note[] = []
    for (const beat of PLAYED) {
      const count = beat === THE_DROP ? 78 : 24
      while (notes.filter((note) => note.beat === beat).length < count) {
        const px = LANDING[0] + random() * (LANDING[2] - LANDING[0])
        const py = LANDING[1] + random() * (LANDING[3] - LANDING[1])
        const [x, z] = world.unproject(px, py)
        const fromCentre = Math.hypot(x, z)
        // Keep the bar ring clear so the bars read as one line.
        if (Math.abs(fromCentre - RING) < 0.2) continue
        const onLogo = logo.inside(x, z)
        notes.push({ x, z, land: onLogo ? logo.topY : 0, top: (py + 40) / world.rise, onLogo, beat, seed: random(), white: random() < 0.16 })
      }
    }

    return {
      kit,
      update(t) {
        const { beat, since } = lastBeat(t)
        const hit = Math.exp(-5.2 * since)
        const isDrop = beat === THE_DROP
        const riser = inCubic(smooth(3.05, 3.98, t)) * (t < THE_DROP * BEAT ? 1 : 0)

        // The mark rises through the held beats and comes down on the drop.
        const lift = riser * 0.2 + hit * (isDrop ? 0.05 : 0.025)
        logo.group.position.y = lift
        floor.shadowAlpha = 0.42 * (1 - riser * 0.55)

        for (let i = 0; i < BARS; i++) {
          const angle = (i / BARS) * TAU
          const level = (hash(i - 1, beat) + 2 * hash(i, beat) + hash(i + 1, beat)) / 4
          const sweep = 0.5 + 0.5 * Math.sin(angle * 3 - t * 9)
          const height = 0.05 + level * hit * (isDrop ? 1.5 : 0.82) + riser * 0.16 * sweep
          const glow = Math.min(1, height / 0.9)
          boxes.add([Math.cos(angle) * RING, 0, Math.sin(angle) * RING], [0.13, height, 0.13], mixRgb(DEEP, GREEN, 0.25 + 0.75 * glow))
        }

        for (const note of notes) {
          const landing = note.beat * BEAT
          const travel = (note.top - note.land) / SPEED
          const u = wrap(t - (landing - travel))
          const color = note.white ? WHITE : GREEN
          const length = note.beat === THE_DROP ? 1.5 : 0.95
          if (u < travel) {
            const y = note.top - SPEED * u
            streaks.add([note.x, y, note.z], [0, Math.min(length, note.top - y), 0], 0.014 + note.seed * 0.02, color, note.white ? 0.6 : 0.92)
            continue
          }
          const age = u - travel
          const left = length - SPEED * age
          if (left > 0.01) streaks.add([note.x, note.land, note.z], [0, left, 0], 0.014 + note.seed * 0.02, color, note.white ? 0.6 : 0.92)
          const life = note.beat === THE_DROP ? 1.05 : 0.8
          if (age < life) {
            const k = age / life
            const reach = note.onLogo ? 0.1 + note.seed * 0.08 : 0.16 + note.seed * 0.26
            marks.add([note.x, note.land + 0.004, note.z], 0.03 + reach * outCubic(k), 0.014, color, 0.62 * (1 - k) * (1 - k))
          }
        }

        // The drop sends two rings out from under the mark.
        const after = t - THE_DROP * BEAT
        if (after >= 0 && after < LOOP - THE_DROP * BEAT) {
          for (const delay of [0, 0.14]) {
            const k = (after - delay) / 0.95
            if (k > 0 && k < 1) marks.add([0, 0.004, 0], lerp(1.2, 4.6, outCubic(k)), 0.022, GREEN, 0.7 * (1 - k) * (1 - k))
          }
        }
      },
    }
  },
}
