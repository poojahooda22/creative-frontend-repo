// Photographs the stage on the virtual clock at chosen loop times, for comparing against the reference film.
// usage (a served build or the dev server running; BASE defaults to http://127.0.0.1:5193/):
//   node check/stills.mjs <out dir> <seconds,seconds,...>
//   env: SCALE=1.6 (device px per CSS px; 1.6 gives the film's 1600 x 1200)
import { mkdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { openChrome } from './cdp.mjs'
import { openOnClock } from './clock.mjs'

const BASE = process.env.BASE ?? 'http://127.0.0.1:5193/'
const SCALE = Number(process.env.SCALE ?? 1.6)
const FPS = 60

const [outDir, timesText] = process.argv.slice(2)
if (!outDir || !timesText) throw new Error('usage: node check/stills.mjs <out dir> <seconds,seconds,...>')
const times = timesText.split(',').map(Number)
if (times.some((t) => !Number.isFinite(t) || t < 0)) throw new Error(`times must be seconds >= 0, got "${timesText}"`)
times.sort((a, b) => a - b)
mkdirSync(outDir, { recursive: true })

const page = await openChrome(['--force-color-profile=srgb'])
try {
  await page.send('Emulation.setDeviceMetricsOverride', { width: 1000, height: 750, deviceScaleFactor: SCALE, mobile: false })
  const { step, problems } = await openOnClock(page, `${BASE}?film`)
  await page.evaluate('window.__demo.restart()')
  let frame = 0
  for (const t of times) {
    const target = Math.round(t * FPS)
    while (frame < target) {
      await step()
      frame++
    }
    const shot = await page.send('Page.captureScreenshot', { format: 'png', optimizeForSpeed: false })
    writeFileSync(join(outDir, `s${t.toFixed(2).padStart(5, '0')}.png`), Buffer.from(shot.data, 'base64'))
  }
  console.log(JSON.stringify({ times, scale: SCALE, problems: [...problems, ...page.problems] }))
} finally {
  await page.close()
}
