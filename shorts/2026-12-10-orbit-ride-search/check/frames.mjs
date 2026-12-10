// Frame times with the map animating: requestAnimationFrame intervals over a few seconds, plus
// long animation frames, measured twice in one browser (first load, then a reload) because a
// fresh headless Chrome stalls while its GPU process compiles programs.
// usage: node check/frames.mjs <url> [width=1440] [height=960] [dpr=2] [seconds=4] [cpuThrottle=1]
import { load, openChrome, sleep } from './cdp.mjs'

const [url, width = '1440', height = '960', dpr = '2', seconds = '4', throttle = '1'] = process.argv.slice(2)

const MEASURE = `new Promise((resolve) => {
  const long = []
  const observer = new PerformanceObserver((list) => { for (const e of list.getEntries()) long.push(Math.round(e.duration)) })
  observer.observe({ type: 'long-animation-frame', buffered: false })
  const stamps = []
  const end = performance.now() + ${Number(seconds) * 1000}
  const tick = (t) => { stamps.push(t); if (t < end) requestAnimationFrame(tick); else { observer.disconnect(); resolve({ stamps, long }) } }
  requestAnimationFrame(tick)
})`

function summarise(label, { stamps, long }) {
  const deltas = stamps.slice(1).map((t, i) => t - stamps[i]).sort((a, b) => a - b)
  const pick = (q) => deltas[Math.min(deltas.length - 1, Math.floor(q * deltas.length))].toFixed(1)
  const over = deltas.filter((d) => d > 20).length
  console.log(`${label}: ${deltas.length} frames, median ${pick(0.5)} ms, p95 ${pick(0.95)} ms, max ${deltas[deltas.length - 1].toFixed(1)} ms, frames over 20 ms: ${over}, long animation frames: ${long.length ? long.join(', ') + ' ms' : 'none'}`)
}

const page = await openChrome()
try {
  await page.send('Emulation.setDeviceMetricsOverride', { width: Number(width), height: Number(height), deviceScaleFactor: Number(dpr), mobile: Number(width) < 520 })
  await page.send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'no-preference' }] })
  if (Number(throttle) > 1) await page.send('Emulation.setCPUThrottlingRate', { rate: Number(throttle) })
  const gl = async () =>
    page.evaluate(`(() => { const c = document.querySelector('.map canvas'); if (!c) return 'no canvas'; const g = c.getContext('webgl2'); const d = g && g.getExtension('WEBGL_debug_renderer_info'); return d ? g.getParameter(d.UNMASKED_RENDERER_WEBGL) : 'unknown' })()`)
  for (const pass of ['first load', 'reload']) {
    await load(page, url)
    await page.evaluate(`new Promise((resolve) => { const poll = () => document.querySelector('.map canvas') ? resolve(true) : setTimeout(poll, 50); poll() })`)
    await sleep(2500)
    if (pass === 'first load') console.log('WebGL renderer:', await gl())
    summarise(`${width}x${height} @${dpr}x, CPU x${throttle}, ${pass}`, await page.evaluate(MEASURE))
  }
  console.log('problems:', page.problems.length ? page.problems : 'none')
} finally {
  await page.close()
}
