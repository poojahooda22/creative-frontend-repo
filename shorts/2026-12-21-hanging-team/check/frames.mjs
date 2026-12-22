// Frame times while the section works hardest: the cursor sweeping back and forth across the cards, so every
// card swings and turns to its WebGL back as the cursor passes over it and back again as it leaves. Headless Chrome
// on this PC's GPU with the CPU slowed, standing in for a mid-range phone; two passes in one browser, because
// a fresh Chrome stalls while its GPU process compiles programs for the first time.
// usage (a served build running): node check/frames.mjs [phone|desktop] [cpu slowdown=4] [seconds=5]
import { openChrome, load, sleep } from './cdp.mjs'

const [layout = 'desktop', slowText = '4', secondsText = '5'] = process.argv.slice(2)
const slow = Number(slowText)
const seconds = Number(secondsText)
const base = process.env.BASE ?? 'http://127.0.0.1:5195/'
const page = await openChrome()
const report = { layout, cpuSlowdown: slow, seconds, passes: [] }

try {
  if (layout === 'phone') await page.send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 3, mobile: true })
  else await page.send('Emulation.setDeviceMetricsOverride', { width: 1429, height: 992, deviceScaleFactor: 2, mobile: false })
  await load(page, base)
  await page.send('Emulation.setCPUThrottlingRate', { rate: slow })
  const cards = await page.evaluate(`[...document.querySelectorAll('[data-card]')].map((c) => { const r = c.getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2] })`)
  for (let pass = 1; pass <= 2; pass++) {
    // One logger per pass: each new pass ends the last one's loop.
    await page.evaluate(`window.__gaps = []; window.__run = (window.__run ?? 0) + 1; (() => { const run = window.__run; let last = 0; const tick = (t) => { if (window.__run !== run) return; if (last) window.__gaps.push(t - last); last = t; requestAnimationFrame(tick) }; requestAnimationFrame(tick) })()`)
    const started = Date.now()
    let k = 0
    while (Date.now() - started < seconds * 1000) {
      const [x0, y0] = cards[0]
      const [x1] = cards[cards.length - 1]
      const phase = (k % 60) / 60
      const x = x0 + (x1 - x0) * (phase < 0.5 ? phase * 2 : 2 - phase * 2)
      const y = y0 + (layout === 'phone' ? (k % 120 < 60 ? 0 : cards[2][1] - y0) : 40)
      await page.send('Input.dispatchMouseEvent', { type: 'mouseMoved', x, y })
      await sleep(16)
      k++
    }
    const gaps = await page.evaluate(`window.__gaps.splice(0)`)
    const sorted = [...gaps].sort((a, b) => a - b)
    const q = (f) => sorted[Math.min(sorted.length - 1, Math.floor(f * sorted.length))]
    report.passes.push({
      pass,
      frames: gaps.length,
      fps: (1000 / (gaps.reduce((a, b) => a + b, 0) / gaps.length)).toFixed(1),
      gapMs: { median: q(0.5).toFixed(1), p95: q(0.95).toFixed(1), p99: q(0.99).toFixed(1), max: sorted.at(-1).toFixed(1) },
      over25ms: gaps.filter((g) => g > 25).length,
    })
  }
} finally {
  report.problems = page.problems
  console.log(JSON.stringify(report))
  await page.close()
}
