// Frame times across the sign-up-to-dashboard transition and on the dashboard: Get started is
// clicked 300 ms into the measurement, so the sky's teardown, the dashboard's mount and its
// entrance all fall inside it; then a wheel scroll of the content and a watchlist opening.
// usage: node check/dashframes.mjs <url> [width=1440] [height=960] [dpr=2] [cpuThrottle=1]
import { load, openChrome, sleep } from './cdp.mjs'

const [url, width = '1440', height = '960', dpr = '2', throttle = '1'] = process.argv.slice(2)

const measure = (ms, action) => `new Promise((resolve) => {
  const long = []
  const observer = new PerformanceObserver((list) => { for (const e of list.getEntries()) long.push(Math.round(e.duration)) })
  observer.observe({ type: 'long-animation-frame', buffered: false })
  const stamps = []
  const end = performance.now() + ${ms}
  setTimeout(() => { ${action} }, 300)
  const tick = (t) => { stamps.push(t); if (t < end) requestAnimationFrame(tick); else { observer.disconnect(); resolve({ stamps, long }) } }
  requestAnimationFrame(tick)
})`

function summarise(label, { stamps, long }) {
  const deltas = stamps.slice(1).map((t, i) => t - stamps[i]).sort((a, b) => a - b)
  const pick = (q) => deltas[Math.min(deltas.length - 1, Math.floor(q * deltas.length))].toFixed(1)
  console.log(`${label}: ${deltas.length} frames, median ${pick(0.5)} ms, p95 ${pick(0.95)} ms, max ${deltas[deltas.length - 1].toFixed(1)} ms, over 20 ms: ${deltas.filter((d) => d > 20).length}, long animation frames: ${long.length ? long.join(', ') + ' ms' : 'none'}`)
}

const page = await openChrome()
try {
  await page.send('Emulation.setDeviceMetricsOverride', { width: Number(width), height: Number(height), deviceScaleFactor: Number(dpr), mobile: false })
  await page.send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'no-preference' }] })
  await load(page, url)
  await page.evaluate(`new Promise((resolve) => { const poll = () => document.querySelector('.sky canvas') ? resolve(true) : setTimeout(poll, 50); poll() })`)
  await sleep(2500)
  // Fill the form the way React sees typing, then start throttling.
  for (const [sel, value] of [['#signup-name', 'Maya Rao'], ['#signup-email', 'maya@example.com'], ['#signup-password', 'longenough1']]) {
    await page.evaluate(`document.querySelector('${sel}').focus()`)
    await page.send('Input.insertText', { text: value })
  }
  if (Number(throttle) > 1) await page.send('Emulation.setCPUThrottlingRate', { rate: Number(throttle) })
  summarise(`Get started into the dashboard, ${width}x${height} @${dpr}x, CPU x${throttle}`, await page.evaluate(measure(2500, `document.querySelector('.btn--primary').click()`)))
  await sleep(300)
  const [x, y] = await page.evaluate(`(() => { const r = document.querySelector('.explore__main').getBoundingClientRect(); return [r.left + 200, r.top + 300] })()`)
  const wheel = (async () => {
    await sleep(300)
    for (let i = 0; i < 16; i++) {
      await page.send('Input.dispatchMouseEvent', { type: 'mouseWheel', x, y, deltaX: 0, deltaY: i < 8 ? 60 : -60 })
      await sleep(60)
    }
  })()
  summarise('wheel scrolling the content', await page.evaluate(measure(1800, '')))
  await wheel
  summarise('opening a watchlist', await page.evaluate(measure(1200, `document.querySelector('.wl__list:nth-child(3) .wl__toggle').click()`)))
  console.log('problems:', page.problems.length ? page.problems : 'none')
} finally {
  await page.close()
}
