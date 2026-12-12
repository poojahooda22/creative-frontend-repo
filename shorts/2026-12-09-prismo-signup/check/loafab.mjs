// A/B: the longest frame during Get started, with optional CSS injected before the click.
// usage: node check/loafab.mjs <url> '<css>' [runs=3]
import { load, openChrome, sleep } from './cdp.mjs'

const [url, css = '', runs = '3'] = process.argv.slice(2)
const out = []
for (let run = 0; run < Number(runs); run++) {
  const page = await openChrome()
  try {
    await page.send('Emulation.setDeviceMetricsOverride', { width: 1440, height: 960, deviceScaleFactor: 2, mobile: false })
    await page.send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'no-preference' }] })
    await load(page, url)
    await page.evaluate(`new Promise((resolve) => { const poll = () => document.querySelector('.sky canvas') ? resolve(true) : setTimeout(poll, 50); poll() })`)
    await sleep(2500)
    if (run === 0) out.push('renderer: ' + await page.evaluate(`(() => { const c = document.querySelector('.sky canvas'); const g = c.getContext('webgl2'); const d = g.getExtension('WEBGL_debug_renderer_info'); return d ? g.getParameter(d.UNMASKED_RENDERER_WEBGL) : 'unknown' })()`))
    await page.evaluate(`(() => { const s = document.createElement('style'); s.textContent = ${JSON.stringify(css)}; document.head.append(s) })()`)
    for (const [sel, value] of [['#signup-name', 'Maya Rao'], ['#signup-email', 'maya@example.com'], ['#signup-password', 'longenough1']]) {
      await page.evaluate(`document.querySelector('${sel}').focus()`)
      await page.send('Input.insertText', { text: value })
    }
    const longest = await page.evaluate(`new Promise((resolve) => {
      const long = []
      const observer = new PerformanceObserver((list) => { for (const e of list.getEntries()) long.push(Math.round(e.duration)) })
      observer.observe({ type: 'long-animation-frame', buffered: false })
      setTimeout(() => document.querySelector('.btn--primary').click(), 200)
      setTimeout(() => { observer.disconnect(); resolve(long) }, 2500)
    })`)
    out.push(`run ${run + 1}: long frames ${longest.length ? longest.join(', ') + ' ms' : 'none'}`)
  } finally {
    await page.close()
  }
}
console.log(out.join('\n'))
