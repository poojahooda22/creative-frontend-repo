// Films the section frame-exact on the virtual clock (check/clock.mjs) with a drawn cursor whose every move is a
// real mouse event, so the rig reacts to it exactly as to a person: the endless row drifts, the cursor turns Kai's
// card and wanders over its foil, moves on to Ravi's, leaves so the row drifts on, then sweeps fast across the
// row (each card turns and swings as it passes) and leaves. About 14 s; it does not loop seamlessly.
// Frames are the 1000 x 750 (4:3) page at device scale SCALE, as PNG: 1.6 gives 1600 x 1200 for Dribbble, 1.44
// gives 1440 x 1080 for X and LinkedIn; the layout is the same and the type is drawn at each size.
//
// usage (a served build running; BASE defaults to http://127.0.0.1:5195/):
//   node check/film.mjs <frames dir>
//   env: FPS=60, SCALE=1.6
// Encode afterwards with bake/encode_film.py.
import { mkdirSync, readdirSync, rmSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { openChrome } from './cdp.mjs'
import { openOnClock } from './clock.mjs'

const BASE = process.env.BASE ?? 'http://127.0.0.1:5195/'
const FPS = Number(process.env.FPS ?? 60)
const SCALE = Number(process.env.SCALE ?? 1.6)
const VIEW = [1000, 750]

const [outDir] = process.argv.slice(2)
if (!outDir) throw new Error('usage: node check/film.mjs <frames dir>')
if (!Number.isFinite(FPS) || FPS <= 0) throw new Error('FPS must be a positive number')
if (!Number.isFinite(SCALE) || SCALE <= 0) throw new Error('SCALE must be a positive number')
// x264's 4:2:0 needs even frame sides.
const size = VIEW.map((side) => Math.round(side * SCALE))
if (size.some((side) => side % 2)) throw new Error(`SCALE ${SCALE} gives ${size.join(' x ')}; both sides must be even`)
mkdirSync(outDir, { recursive: true })
for (const name of readdirSync(outDir)) if (name.endsWith('.png')) rmSync(join(outDir, name))

// The cursor's path. A point is either fixed [x, y] (CSS px) or on a card: { card, u, v } (0..1 across and down
// its badge, followed live as the card moves). Each move eases from where the cursor is to its target. Between
// cards the cursor rests in the band between the heading and the wire (y 178; the wire is at about 208 and the
// cards start below it) and reaches the sweep's start down the margin outside the row's left edge (x 26), so only
// the sweep itself crosses the cards.
const OFF = [1060, 820]
const ABOVE = 178
const PLAN = [
  { until: 1.4, hold: OFF },
  { until: 2.5, to: { card: 1, u: 0.62, v: 0.56 } },
  { until: 4.6, wander: { card: 1, u: 0.55, v: 0.52 }, r: [44, 30] },
  { until: 5.3, to: { card: 2, u: 0.42, v: 0.5 } },
  { until: 6.9, wander: { card: 2, u: 0.45, v: 0.48 }, r: [38, 34] },
  { until: 7.6, to: [700, ABOVE] },
  { until: 9.2, hold: [700, ABOVE] },
  { until: 9.9, to: [26, ABOVE] },
  { until: 10.4, to: [26, 'sweep'] },
  { until: 10.85, to: [974, 'sweep'], ease: 'linear' },
  { until: 11.6, to: OFF },
  { until: 14.2, hold: OFF },
]
const DURATION = PLAN.at(-1).until

const easeInOut = (t) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2)
const lerp = (a, b, t) => a + (b - a) * t

const page = await openChrome(['--force-color-profile=srgb'])
const began = Date.now()
try {
  await page.send('Emulation.setDeviceMetricsOverride', { width: VIEW[0], height: VIEW[1], deviceScaleFactor: SCALE, mobile: false })
  // Three seconds of warm-up so the row's start (the cards lag as the wire starts moving) has settled.
  const { step, problems } = await openOnClock(page, BASE, { fps: FPS, warm: 3 })
  // The drawn cursor, white with a dark edge: Phosphor's Cursor (fill) as the arrow, and its HandPointing (fill)
  // wherever the page itself shows a pointer (the cards and their buttons have cursor: pointer). Each shape's
  // hot spot sits on the pointer: the arrow's tip, the hand's fingertip (104, 16 in the icon's 256 grid). The
  // shape is chosen from what is under the pointer before the frame is painted, and changes only once the new
  // shape has held for two frames: a fast sweep crosses the gap between two cards in a single frame, and a
  // swinging card's edge can pass under the pointer for one, and a one-frame flash reads as a glitch.
  await page.evaluate(`(() => {
    const el = document.createElement('div')
    el.id = 'film-cursor'
    el.style.cssText = 'position:fixed;left:0;top:0;z-index:100;pointer-events:none;will-change:transform;filter:drop-shadow(0 1px 1.5px rgb(0 0 0 / 0.3))'
    const arrow = '<svg viewBox="24 24 208 208" width="20" height="20" style="display:block"><path d="M219.31,192a16,16,0,0,1,0,22.63l-4.68,4.68a16,16,0,0,1-22.63,0l-55.25-55.24-21.88,50.34A15.84,15.84,0,0,1,100.26,224l-.78,0a15.82,15.82,0,0,1-14.41-11L32.8,52.92A15.95,15.95,0,0,1,52.92,32.8L213,85.07a16,16,0,0,1,1.41,29.8l-50.34,21.88Z" fill="#fff" stroke="#111113" stroke-width="20" stroke-linejoin="round" paint-order="stroke"/></svg>'
    const hand = '<svg viewBox="18 4 208 240" width="21" height="24.2" style="display:block"><path d="M216,104v50.93c0,46.2-36.85,84.55-83,85.06A83.71,83.71,0,0,1,72.6,215.4C50.79,192.33,26.15,136,26.15,136a16,16,0,0,1,6.53-22.23c7.66-4,17.1-.84,21.4,6.62l21,36.44a6.09,6.09,0,0,0,6,3.09l.12,0A8.19,8.19,0,0,0,88,151.74V32a16,16,0,0,1,16.77-16c8.61.4,15.23,7.82,15.23,16.43V104a8,8,0,0,0,8.53,8,8.17,8.17,0,0,0,7.47-8.25V88a16,16,0,0,1,16.77-16c8.61.4,15.23,7.82,15.23,16.43V112a8,8,0,0,0,8.53,8,8.17,8.17,0,0,0,7.47-8.25v-7.28c0-8.61,6.62-16,15.23-16.43A16,16,0,0,1,216,104Z" fill="#fff" stroke="#111113" stroke-width="18" stroke-linejoin="round" paint-order="stroke"/></svg>'
    // Hot spots in px: the arrow's tip (about 36, 36 in its grid) and the hand's fingertip (104, 16).
    const shapes = { arrow: { html: arrow, dx: 1.2, dy: 1.2 }, hand: { html: hand, dx: ((104 - 18) / 208) * 21, dy: ((16 - 4) / 240) * 24.2 } }
    let kind = ''
    let pending = ''
    let held = 0
    document.body.append(el)
    window.__cursorTo = (x, y) => {
      const under = document.elementFromPoint(x, y)
      const next = under && getComputedStyle(under).cursor === 'pointer' ? 'hand' : 'arrow'
      if (next === kind) held = 0
      else {
        held = next === pending ? held + 1 : 1
        pending = next
        if (!kind || held >= 2) { kind = next; held = 0; el.innerHTML = shapes[kind].html }
      }
      el.style.transform = 'translate(' + (x - shapes[kind].dx) + 'px,' + (y - shapes[kind].dy) + 'px)'
      return kind
    }
  })()`)

  // The sweep runs across the cards' lower half, at the height measured once the row is in the film.
  const sweepY = await page.evaluate(`(() => { const b = [...document.querySelectorAll('[data-badge]')].map((e) => e.getBoundingClientRect()); return Math.round(Math.max(...b.map((r) => r.top)) + 0.62 * b[0].height) })()`)
  const cardPoint = async ({ card, u, v }) =>
    page.evaluate(`(() => { const r = document.querySelectorAll('[data-badge]')[${card}].getBoundingClientRect(); return [r.left + ${u} * r.width, r.top + ${v} * r.height] })()`)
  const resolve = async (point) => {
    if (Array.isArray(point)) return [point[0], point[1] === 'sweep' ? sweepY : point[1]]
    return cardPoint(point)
  }

  const frames = Math.round(DURATION * FPS)
  let pos = OFF
  let from = OFF
  let segment = -1
  const handFrames = []
  for (let i = 0; i < frames; i++) {
    const t = i / FPS
    const index = PLAN.findIndex((s) => t < s.until)
    const s = PLAN[index]
    if (index !== segment) {
      segment = index
      from = pos
    }
    const t0 = index === 0 ? 0 : PLAN[index - 1].until
    const k = (t - t0) / (s.until - t0)
    if (s.hold) pos = await resolve(s.hold)
    else if (s.to) {
      const target = await resolve(s.to)
      const e = s.ease === 'linear' ? k : easeInOut(k)
      pos = [lerp(from[0], target[0], e), lerp(from[1], target[1], e)]
    } else if (s.wander) {
      // A slow loop over the card, faded in so it starts where the glide ended.
      const base = await resolve(s.wander)
      const fade = Math.min(1, (t - t0) / 0.35)
      const a = (t - t0) * Math.PI * 2
      const target = [base[0] + fade * s.r[0] * Math.sin(a / 1.7), base[1] + fade * s.r[1] * Math.sin(a / 1.15)]
      pos = [lerp(from[0], target[0], fade), lerp(from[1], target[1], fade)]
    }
    const [x, y] = pos
    const onScreen = x >= 0 && y >= 0 && x < VIEW[0] && y < VIEW[1]
    if (onScreen) await page.send('Input.dispatchMouseEvent', { type: 'mouseMoved', x, y })
    if ((await page.evaluate(`window.__cursorTo(${x.toFixed(2)}, ${y.toFixed(2)})`)) === 'hand') handFrames.push(i)
    await step()
    const shot = await page.send('Page.captureScreenshot', { format: 'png', optimizeForSpeed: false })
    writeFileSync(join(outDir, `f${String(i).padStart(4, '0')}.png`), Buffer.from(shot.data, 'base64'))
    if (i % 120 === 0) console.log(`  frame ${i} of ${frames}`)
  }
  const all = [...problems, ...page.problems]
  // The stretches of frames with the hand showing, as [first, last].
  const handRuns = handFrames.reduce((runs, f) => { const last = runs.at(-1); if (last && last[1] === f - 1) last[1] = f; else runs.push([f, f]); return runs }, [])
  console.log(JSON.stringify({ frames, fps: FPS, size: size.join('x'), handRuns, seconds: ((Date.now() - began) / 1000).toFixed(1), problems: all }))
  if (all.length) process.exitCode = 1
} finally {
  await page.close()
}
