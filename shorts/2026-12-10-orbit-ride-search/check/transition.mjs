// Frame times while the view moves on the live clock: press Choose (the zoom out to the search),
// and optionally wait for the match (the pull back to the driver). Long animation frames listed.
// usage: node check/transition.mjs <url> [cpuThrottle=1] [match=0]
import { load, openChrome, sleep } from './cdp.mjs'

const [url, throttle = '1', match = '0'] = process.argv.slice(2)
const MEASURE = (seconds) => `new Promise((resolve) => {
  const long = []
  const observer = new PerformanceObserver((list) => {
    for (const e of list.getEntries()) {
      const at = (t) => Math.round(t - e.startTime)
      const scripts = e.scripts.map((sc) => \`\${sc.invokerType}:\${(sc.sourceFunctionName || sc.invoker || '').slice(0, 40)} \${Math.round(sc.duration)}ms\`).join('; ')
      long.push(\`\${Math.round(e.duration)} (blocking \${Math.round(e.blockingDuration)}, render at \${at(e.renderStart)}, style+layout at \${at(e.styleAndLayoutStart)}\${scripts ? ', scripts: ' + scripts : ''})\`)
    }
  })
  observer.observe({ type: 'long-animation-frame', buffered: false })
  const stamps = []
  const end = performance.now() + ${seconds * 1000}
  const tick = (t) => { stamps.push(t); if (t < end) requestAnimationFrame(tick); else { observer.disconnect(); resolve({ stamps, long }) } }
  requestAnimationFrame(tick)
})`
const summarise = (label, { stamps, long }) => {
  const d = stamps.slice(1).map((t, i) => t - stamps[i]).sort((a, b) => a - b)
  const q = (p) => d[Math.min(d.length - 1, Math.floor(p * d.length))].toFixed(1)
  console.log(`${label}: ${d.length} frames, median ${q(0.5)} ms, p95 ${q(0.95)} ms, max ${d[d.length - 1].toFixed(1)} ms, over 20 ms: ${d.filter((x) => x > 20).length}, long animation frames: ${long.length ? long.join(', ') + ' ms' : 'none'}`)
}
const page = await openChrome()
try {
  await page.send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 2, mobile: true })
  await page.send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'no-preference' }] })
  for (const pass of ['first load', 'reload']) {
    await load(page, url)
    await page.evaluate(`new Promise((resolve) => { const poll = () => performance.getEntriesByName('orbit:started').length ? resolve(true) : setTimeout(poll, 50); poll() })`)
    await sleep(1500)
    if (Number(throttle) > 1) await page.send('Emulation.setCPUThrottlingRate', { rate: Number(throttle) })
    await page.evaluate(`document.querySelector('.cta__main').click()`)
    summarise(`CPU x${throttle}, ${pass}, Choose and zoom out`, await page.evaluate(MEASURE(2)))
    if (Number(match)) {
      await sleep(6400)
      summarise(`CPU x${throttle}, ${pass}, the match`, await page.evaluate(MEASURE(3)))
    }
    await page.send('Emulation.setCPUThrottlingRate', { rate: 1 })
  }
  console.log('problems:', page.problems.length ? page.problems : 'none')
} finally {
  await page.close()
}
