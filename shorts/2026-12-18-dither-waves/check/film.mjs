// Films the live page frame-exact on the virtual clock (check/clock.mjs): the demo restarts, one full loop
// plays as a warm-up, then the next loop is photographed frame by frame as PNG (lossless, so the small
// squares stay crisp until the one encode). Like the reference film, the loop cuts from the new states
// back to the first ones at its end.
// Frames are the 1000 x 750 stage at device scale SCALE: the default 1.6 gives 1600 x 1200 (Dribbble's shot
// size), with every card edge and the 5 px dither grid on whole device pixels.
//
// usage (a served build running; BASE defaults to http://127.0.0.1:5193/):
//   node check/film.mjs <frames dir> [start seconds]
//   env: FPS=60, SCALE=1.6
// The start shifts which moment is frame 0. Encode afterwards with bake/encode_film.py.
import { mkdirSync, readdirSync, rmSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { openChrome } from './cdp.mjs'
import { openOnClock } from './clock.mjs'

const BASE = process.env.BASE ?? 'http://127.0.0.1:5193/'
const FPS = Number(process.env.FPS ?? 60)
const SCALE = Number(process.env.SCALE ?? 1.6)
const LOOP = 5

const [outDir, startText = '0'] = process.argv.slice(2)
const start = Number(startText)
if (!outDir) throw new Error('usage: node check/film.mjs <frames dir> [start seconds]')
if (!Number.isFinite(FPS) || FPS <= 0) throw new Error('FPS must be a positive number')
if (!Number.isFinite(SCALE) || SCALE <= 0) throw new Error('SCALE must be a positive number')
// x264's 4:2:0 needs even frame sides.
const size = [Math.round(1000 * SCALE), Math.round(750 * SCALE)]
if (size.some((side) => side % 2)) throw new Error(`SCALE ${SCALE} gives ${size.join(' x ')}; both sides must be even`)
if (!Number.isFinite(start) || start < 0 || start >= LOOP) throw new Error(`start must be within the ${LOOP} s loop`)
mkdirSync(outDir, { recursive: true })
for (const name of readdirSync(outDir)) if (name.endsWith('.png')) rmSync(join(outDir, name))

const frames = Math.round(LOOP * FPS)
const page = await openChrome(['--force-color-profile=srgb'])
const began = Date.now()
try {
  await page.send('Emulation.setDeviceMetricsOverride', { width: 1000, height: 750, deviceScaleFactor: SCALE, mobile: false })
  const { step, problems } = await openOnClock(page, `${BASE}?film`, { fps: FPS })
  await page.evaluate('window.__demo.restart()')
  for (let i = 0; i < frames + Math.round(start * FPS); i++) await step()
  for (let i = 0; i < frames; i++) {
    const shot = await page.send('Page.captureScreenshot', { format: 'png', optimizeForSpeed: false })
    writeFileSync(join(outDir, `f${String(i).padStart(4, '0')}.png`), Buffer.from(shot.data, 'base64'))
    await step()
    if (i % 60 === 0) console.log(`  frame ${i} of ${frames}`)
  }
  const all = [...problems, ...page.problems]
  console.log(JSON.stringify({ frames, fps: FPS, size: size.join('x'), start, seconds: ((Date.now() - began) / 1000).toFixed(1), problems: all }))
} finally {
  await page.close()
}
