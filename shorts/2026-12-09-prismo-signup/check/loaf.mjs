// What the long animation frames during Get started spend their time on.
// usage: node check/loaf.mjs <url>
import { load, openChrome, sleep } from './cdp.mjs'

const [url] = process.argv.slice(2)
const page = await openChrome()
try {
  await page.send('Emulation.setDeviceMetricsOverride', { width: 1440, height: 960, deviceScaleFactor: 2, mobile: false })
  await page.send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'no-preference' }] })
  await load(page, url)
  await page.evaluate(`new Promise((resolve) => { const poll = () => document.querySelector('.sky canvas') ? resolve(true) : setTimeout(poll, 50); poll() })`)
  await sleep(2500)
  for (const [sel, value] of [['#signup-name', 'Maya Rao'], ['#signup-email', 'maya@example.com'], ['#signup-password', 'longenough1']]) {
    await page.evaluate(`document.querySelector('${sel}').focus()`)
    await page.send('Input.insertText', { text: value })
  }
  const report = await page.evaluate(`new Promise((resolve) => {
    const frames = []
    const observer = new PerformanceObserver((list) => {
      for (const e of list.getEntries()) frames.push({
        duration: Math.round(e.duration), blocking: Math.round(e.blockingDuration),
        scriptsMs: Math.round(e.scripts.reduce((s, x) => s + x.duration, 0)),
        untilRender: Math.round(e.renderStart - e.startTime),
        styleLayout: Math.round(e.duration - (e.styleAndLayoutStart - e.startTime)),
        scripts: e.scripts.map((x) => ({ invoker: x.invoker, fn: x.sourceFunctionName, src: (x.sourceURL || '').split('/').pop(), ms: Math.round(x.duration), forcedLayout: Math.round(x.forcedStyleAndLayoutDuration) })),
      })
    })
    observer.observe({ type: 'long-animation-frame', buffered: false })
    setTimeout(() => document.querySelector('.btn--primary').click(), 200)
    setTimeout(() => { observer.disconnect(); resolve(frames) }, 2500)
  })`)
  console.log(JSON.stringify(report, null, 1))
} finally {
  await page.close()
}
