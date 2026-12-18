// Frame times of the live loop with the CPU slowed down (a stand-in for a mid-range phone, not a
// real device). Two passes in one browser: a fresh Chrome stalls while it compiles GPU programs on
// first load, so the second pass is the steady state. Long animation frames are listed with their
// script time, which separates our own work from the GPU warm-up.
// usage (a served build running): node check/frames.mjs [phone|desktop] [cpu slowdown=4] [seconds=5]
import { load, openChrome, sleep } from './cdp.mjs'

const BASE = process.env.BASE ?? 'http://127.0.0.1:5193/'
const [layout = 'phone', slowText = '4', secondsText = '5'] = process.argv.slice(2)
const slowdown = Number(slowText)
const seconds = Number(secondsText)
if (!['phone', 'desktop'].includes(layout)) throw new Error('layout must be phone or desktop')

const metrics =
  layout === 'phone'
    ? { width: 390, height: 844, deviceScaleFactor: 3, mobile: true }
    : { width: 1440, height: 1080, deviceScaleFactor: 1, mobile: false }

const page = await openChrome()
try {
  await page.send('Emulation.setDeviceMetricsOverride', metrics)
  const passes = []
  for (const pass of [1, 2]) {
    await load(page, BASE)
    await page.send('Emulation.setCPUThrottlingRate', { rate: slowdown })
    const result = await page.evaluate(`new Promise((resolve) => {
      const long = []
      const observer = new PerformanceObserver((list) => {
        for (const e of list.getEntries()) long.push({ duration: Math.round(e.duration), blocking: Math.round(e.blockingDuration), scripts: Math.round(e.scripts.reduce((s, x) => s + x.duration, 0)) })
      })
      observer.observe({ type: 'long-animation-frame', buffered: false })
      const gaps = []
      let last = -1
      const end = performance.now() + ${seconds * 1000}
      const step = (now) => {
        if (last >= 0) gaps.push(now - last)
        last = now
        if (now < end) requestAnimationFrame(step)
        else { observer.disconnect(); resolve({ gaps, long }) }
      }
      requestAnimationFrame(step)
    })`)
    await page.send('Emulation.setCPUThrottlingRate', { rate: 1 })
    const gaps = [...result.gaps].sort((a, b) => a - b)
    const at = (p) => gaps[Math.min(gaps.length - 1, Math.floor(p * gaps.length))].toFixed(1)
    passes.push({
      pass,
      frames: gaps.length,
      fps: (1000 / (result.gaps.reduce((s, g) => s + g, 0) / result.gaps.length)).toFixed(1),
      gapMs: { median: at(0.5), p95: at(0.95), p99: at(0.99), max: gaps[gaps.length - 1].toFixed(1) },
      over25ms: result.gaps.filter((g) => g > 25).length,
      longFrames: result.long.length,
      longWithScripts: result.long.filter((l) => l.scripts > 0).slice(0, 6),
    })
    await sleep(300)
  }
  console.log(JSON.stringify({ layout, cpuSlowdown: slowdown, seconds, passes, problems: page.problems.filter((p) => !p.includes('X4122')) }, null, 1))
} finally {
  await page.close()
}
