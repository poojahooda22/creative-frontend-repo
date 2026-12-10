// Long tasks on the page's main thread while it loads and the map starts, and the map's own
// timing marks (orbit:*), measured twice in one browser: a fresh Chrome stalls in its first
// second while its GPU process compiles programs of its own, so the reload is the page's own cost.
// usage: node check/load.mjs <url> [cpuThrottle=1]
import { openChrome, sleep } from './cdp.mjs'

const [url, throttle = '1'] = process.argv.slice(2)
if (!url) {
  console.error('usage: node check/load.mjs <url> [cpuThrottle]')
  process.exit(1)
}

const page = await openChrome()
try {
  await page.send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 2, mobile: true })
  if (Number(throttle) > 1) await page.send('Emulation.setCPUThrottlingRate', { rate: Number(throttle) })
  // Long tasks are only reported to an observer that exists before they happen.
  await page.send('Page.addScriptToEvaluateOnNewDocument', {
    source: `window.__long = []; new PerformanceObserver((list) => { for (const e of list.getEntries()) window.__long.push([Math.round(e.startTime), Math.round(e.duration)]) }).observe({ type: 'longtask', buffered: true })`,
  })
  for (const pass of ['first load', 'reload']) {
    await page.send('Page.navigate', { url })
    await sleep(300)
    const result = await page.evaluate(`new Promise((resolve) => {
      const started = performance.now()
      const poll = () => {
        const done = performance.getEntriesByName('orbit:started').length > 0
        if (done || performance.now() - started > 20000) {
          setTimeout(() => {
            const marks = Object.fromEntries(performance.getEntriesByType('mark').filter((m) => m.name.startsWith('orbit:')).map((m) => [m.name.slice(6), Math.round(m.startTime)]))
            resolve({ domContentLoaded: Math.round(performance.getEntriesByType('navigation')[0].domContentLoadedEventEnd), marks, longTasks: window.__long })
          }, 600)
        } else setTimeout(poll, 20)
      }
      poll()
    })`)
    console.log(`CPU x${throttle}, ${pass}:`, JSON.stringify(result))
  }
  console.log('problems:', page.problems.length ? page.problems : 'none')
} finally {
  await page.close()
}
