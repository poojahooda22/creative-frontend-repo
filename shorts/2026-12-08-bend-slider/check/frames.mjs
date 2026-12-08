// Frame times while a finger drags the knob, on an emulated phone with its processor slowed.
// A drag up and down (1.6 s), let go, then the glide and the knob sinking; run twice in one page,
// because Chrome's first use of each kind of drawing stalls on its GPU process (not the page).
// usage: node check/frames.mjs <url> [cpu slowdown, default 4]
import { load, openChrome, sleep } from './cdp.mjs'

const [url, slowdownText = '4'] = process.argv.slice(2)
if (!url) throw new Error('usage: node check/frames.mjs <url> [cpu slowdown]')
const STEP = 12.19
const VIEW = { x: 166, y: 17, width: 400, height: 500 }
const KNOB_X = 362
const yOf = (value) => 486 - value * STEP

const page = await openChrome()
try {
  await page.send('Emulation.setDeviceMetricsOverride', { width: 393, height: 852, deviceScaleFactor: 3, mobile: true })
  await page.send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 })
  await load(page, url)
  await sleep(800)
  await page.send('Emulation.setCPUThrottlingRate', { rate: Number(slowdownText) })
  const rect = await page.evaluate(`(() => { const r = document.querySelector('[data-part="art"]').getBoundingClientRect(); return { left: r.left, top: r.top, width: r.width, height: r.height } })()`)
  const scale = Math.min(rect.width / VIEW.width, rect.height / VIEW.height)
  const sx = rect.left + (rect.width - VIEW.width * scale) / 2 + (KNOB_X - VIEW.x) * scale
  const sy = (value) => rect.top + (rect.height - VIEW.height * scale) / 2 + (yOf(value) - VIEW.y) * scale

  for (const pass of [1, 2]) {
    await page.evaluate(`(() => {
      window.__frames = []
      window.__loaf = []
      const tick = (t) => { window.__frames.push(t); if (window.__recording) requestAnimationFrame(tick) }
      window.__recording = true
      requestAnimationFrame(tick)
      try {
        window.__observer = new PerformanceObserver((list) => { for (const e of list.getEntries()) window.__loaf.push({ duration: e.duration, blocking: e.blockingDuration, scripts: e.scripts.length }) })
        window.__observer.observe({ type: 'long-animation-frame' })
      } catch (error) { window.__loaf = null }
      return true
    })()`)
    // 18 -> 28 -> 8 -> 18 over about 1.6 s of touch moves, then let go mid-move.
    await page.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: sx, y: sy(18) }] })
    const moves = 96
    for (let i = 1; i <= moves; i++) {
      const value = 18 + 10 * Math.sin((i / moves) * 2 * Math.PI)
      await page.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: sx, y: sy(value) }] })
      await sleep(16)
    }
    await page.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
    await sleep(1400)
    const stats = await page.evaluate(`(() => {
      window.__recording = false
      window.__observer?.disconnect()
      const f = window.__frames
      const gaps = f.slice(1).map((t, i) => t - f[i]).sort((a, b) => a - b)
      const pct = (p) => gaps[Math.min(gaps.length - 1, Math.floor(p * gaps.length))]
      return {
        frames: f.length, mean: gaps.reduce((a, b) => a + b, 0) / gaps.length, p95: pct(0.95), max: gaps[gaps.length - 1],
        over20: gaps.filter((g) => g > 20).length, over34: gaps.filter((g) => g > 34).length,
        loaf: window.__loaf, value: document.querySelector('[data-part="hit"]').getAttribute('aria-valuenow'),
      }
    })()`)
    const loaf = stats.loaf === null ? 'not supported' : `${stats.loaf.length} long frames (${stats.loaf.map((l) => `${l.duration.toFixed(0)} ms, ${l.scripts} scripts, blocking ${l.blocking.toFixed(0)}`).join('; ') || 'none'})`
    console.log(`pass ${pass}: ${stats.frames} frames, mean ${stats.mean.toFixed(1)} ms, p95 ${stats.p95.toFixed(1)}, max ${stats.max.toFixed(1)}, over 20 ms ${stats.over20}, over 34 ms ${stats.over34}; ${loaf}; ended on ${stats.value}`)
  }
  console.log(page.problems.length ? `console problems:\n  ${page.problems.join('\n  ')}` : 'console: clean')
} finally {
  await page.close()
}
