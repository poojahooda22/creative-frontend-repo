import * as THREE from 'three'
import { mixRgb, mulberry, outCubic, rgb, smooth, TAU, wrap, type Rgb } from '../engine/util'
import { Floor, Mark, Rings, Streaks, type World } from '../engine/world'
import type { Moment, Weather } from './model'

// The rain is the money. It falls while the payment is on its way, lands when it arrives,
// lifts away without landing when it fails, and hangs in the air while the phone is offline.

const TOP = 6.4 // height the drops fall from
const SPEED = 7.2
const RIPPLE = 0.9
const HOVER = 0.07 // the mark floats this far off the floor while money is moving

const BLUE = rgb('#2F5BF5')
const VIOLET = rgb('#6D3DF2')
const GREEN = rgb('#12A66A')
const GREY = rgb('#B4B8C7')
const SLATE = rgb('#8389A0') // rain that is held or lost: darker than the mark's grey so it still reads on the page
const WHITE = rgb('#FFFFFF')

interface Drop {
  x: number
  z: number
  land: number
  onMark: boolean
  seed: number
  offset: number
  period: number
  length: number
}

/** A six-armed asterisk with round ends: the glyph Lustre sets in place of the "o" in its headline. */
function asterisk(arms: number, reach: number, width: number): string {
  const half = width / 2
  const inner = half / Math.sin(Math.PI / arms)
  const at = (angle: number, radius: number): [number, number] => [Math.cos(angle) * radius, Math.sin(angle) * radius]
  const parts: string[] = []
  for (let k = 0; k < arms; k++) {
    const angle = (k / arms) * TAU - Math.PI / 2
    const [dx, dy] = at(angle, 1)
    const [cx, cy] = at(angle, reach - half)
    const before = at(angle - Math.PI / arms, inner)
    // The two shoulders of the arm, then a half circle round its tip.
    const a = [cx + dy * half, cy - dx * half]
    const b = [cx - dy * half, cy + dx * half]
    parts.push(`${k === 0 ? 'M' : 'L'}${before[0].toFixed(3)} ${before[1].toFixed(3)}`, `L${a[0].toFixed(3)} ${a[1].toFixed(3)}`, `A${half} ${half} 0 0 1 ${b[0].toFixed(3)} ${b[1].toFixed(3)}`)
  }
  return `${parts.join('')}Z`
}

/** One phone's weather: the mark, the floor and the rain. */
export class WeatherScene {
  readonly scene = new THREE.Scene()
  private readonly mark: Mark
  private readonly floor: Floor
  private readonly streaks: Streaks
  private readonly rings = new Rings(360)
  private readonly drops: Drop[] = []

  constructor(world: World) {
    this.mark = new Mark({ d: asterisk(6, 10, 4.7), top: '#2F5BF5', front: '#2344CF', right: '#1A2FB0', size: 3, depth: 0.52 })
    this.floor = new Floor({ dots: '#1D1E25', dotAlpha: 0.2, shadow: '#1D1E25', shadowAlpha: 0.28 }, this.mark)
    this.streaks = new Streaks(world, 360)
    this.scene.add(this.floor.mesh, this.mark.group, this.rings.mesh, this.streaks.mesh)

    const random = mulberry(4821)
    for (let i = 0; i < 112; i++) {
      // Most of the rain falls on and around the mark; the rest thins out toward the edges.
      const near = i % 5 < 3
      const angle = random() * TAU
      const reach = Math.sqrt(random())
      const x = Math.cos(angle) * reach * (near ? 2.1 : 3.2)
      const z = Math.sin(angle) * reach * (near ? 1.8 : 2.5)
      const onMark = this.mark.inside(x, z)
      // Both periods divide five seconds, so a phone that only ever shows "checking" loops cleanly.
      const period = random() < 0.5 ? 5 / 3 : 5 / 4
      this.drops.push({ x, z, land: onMark ? this.mark.depth : 0, onMark, seed: random(), offset: random() * period, period, length: 0.7 + random() * 0.9 })
    }
  }

  draw(moment: Moment): void {
    this.streaks.begin()
    this.rings.begin()
    this.pose(moment)
    this.rain(moment, 1)
    if (moment.ghost && moment.since < 0.35) this.rain(moment.ghost, 1 - smooth(0, 0.35, moment.since))
    this.streaks.end()
    this.rings.end()
  }

  /** How the mark itself carries the state: it floats while money moves, lands on success, goes grey on failure. */
  private pose(moment: Moment): void {
    const { phase, previous, since, rain } = moment
    const float = HOVER + 0.04 * Math.sin(rain * 2.6)
    let lift = 0
    let grey = 0
    let flash = 0
    if (phase === 'checking') {
      lift = float * (previous === 'offline' ? 1 : smooth(0, 0.4, since))
      if (previous === 'failed') grey = 0.82 * (1 - smooth(0, 0.3, since))
      if (previous === 'offline') grey = 0.5 * (1 - smooth(0, 0.3, since))
    } else if (phase === 'offline') {
      lift = float
      grey = 0.5 * smooth(0, 0.35, since)
    } else if (phase === 'failed') {
      lift = float * (1 - smooth(0, 0.3, since))
      grey = 0.82 * smooth(0, 0.45, since)
    } else if (phase === 'paid') {
      // It settles onto the floor with one small hop.
      lift = float * (1 - smooth(0, 0.18, since)) + 0.16 * Math.exp(-5 * since) * Math.abs(Math.sin(8 * since)) * smooth(0, 0.1, since)
      flash = 0.4 * smooth(0, 0.08, since) * (1 - smooth(0.1, 0.55, since))
      for (const delay of [0.12, 0.3]) {
        const k = (since - delay) / 0.9
        if (k > 0 && k < 1) this.rings.add([0, 0.004, 0], 1.3 + 2.1 * outCubic(k), 0.024, GREEN, 0.8 * (1 - k) * (1 - k))
      }
    }
    this.mark.group.position.y = lift
    this.floor.shadowAlpha = 0.28 * (1 - lift * 2.2)
    if (flash > 0.001) this.mark.tint(WHITE, flash)
    else this.mark.tint(GREY, grey)
  }

  private rain(weather: Weather, fade: number): void {
    const { phase, since, rain, until } = weather
    if (phase === 'review') return
    const failed = phase === 'failed'
    // A failed payment's rain rises a little and fades: it never reaches the ground.
    const rise = failed ? 0.7 * outCubic(since / 0.9) : 0
    const stay = (failed ? 1 - smooth(0.05, 0.8, since) : 1) * fade
    if (stay <= 0.003) return
    const quiet = phase === 'offline' ? smooth(0, 0.35, since) : failed ? smooth(0, 0.3, since) : 0
    const landed: Rgb = phase === 'paid' ? mixRgb(BLUE, GREEN, smooth(0, 0.2, since)) : BLUE

    for (const drop of this.drops) {
      const travel = (TOP - drop.land) / SPEED
      const color = mixRgb(drop.seed < 0.22 ? VIOLET : BLUE, SLATE, quiet)
      const width = 0.024 + drop.seed * 0.026
      const alpha = 0.92 * (1 - 0.15 * quiet) * stay
      const laps = Math.ceil((travel + RIPPLE) / drop.period)
      const sinceStart = wrap(rain + drop.offset, drop.period)
      for (let lap = 0; lap < laps; lap++) {
        const u = sinceStart + lap * drop.period
        const started = rain - u
        // Only drops that set off during this attempt, and before the rain was shut off.
        if (started < 0 || started >= until) continue
        const y = TOP - SPEED * u
        if (y > drop.land) {
          const length = Math.min(drop.length, TOP - y)
          this.streaks.add([drop.x, y + rise, drop.z], [0, length, 0], width, color, alpha * smooth(TOP, TOP - 1.3, y))
          continue
        }
        const age = u - travel
        const left = drop.length - SPEED * age
        if (left > 0.01) this.streaks.add([drop.x, drop.land, drop.z], [0, left, 0], width, color, alpha)
        if (age < RIPPLE) {
          const k = age / RIPPLE
          const reach = drop.onMark ? 0.1 + drop.seed * 0.08 : 0.16 + drop.seed * 0.22
          // On the mark's own blue top a blue ring would vanish, so those are white.
          const ring = drop.onMark ? mixRgb(WHITE, landed, phase === 'paid' ? 0.35 : 0) : mixRgb(landed, SLATE, quiet)
          this.rings.add([drop.x, drop.land + 0.004, drop.z], 0.03 + reach * outCubic(k), 0.016, ring, 0.7 * (1 - k) * (1 - k) * stay)
        }
      }
    }
  }

  dispose(): void {
    this.mark.dispose()
    this.floor.dispose()
    this.streaks.dispose()
    this.rings.dispose()
  }
}
