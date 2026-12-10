// Photographs the phone screen inside the desktop frame at 3x density, so it comes out at an
// iPhone screenshot's 1170 x 2532 px and can sit beside one. `at` pins the search clock; `click`
// presses Choose first (the trip screen otherwise).
// usage: node check/screen.mjs <url> <out.png> [at] [waitMs=1200]
import { writeFileSync } from 'node:fs'
import { load, openChrome, sleep } from './cdp.mjs'

const [url, out, at = '', waitMs = '1200'] = process.argv.slice(2)
if (!url || !out) {
  console.error('usage: node check/screen.mjs <url> <out.png> [at] [waitMs]')
  process.exit(1)
}

const page = await openChrome()
try {
  await page.send('Emulation.setDeviceMetricsOverride', { width: 1440, height: 960, deviceScaleFactor: 3, mobile: false })
  await page.send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'no-preference' }] })
  await load(page, at ? `${url}${url.includes('?') ? '&' : '?'}at=${at}` : url)
  await page.evaluate(`new Promise((resolve) => { const t = performance.now(); const poll = () => (document.querySelector('.map canvas') || performance.now() - t > 8000) ? resolve(true) : setTimeout(poll, 50); poll() })`)
  await sleep(Number(waitMs))
  const clip = await page.evaluate(`(() => { const r = document.querySelector('.device__screen').getBoundingClientRect(); return { x: r.left, y: r.top, width: r.width, height: r.height, scale: 1 } })()`)
  const shot = await page.send('Page.captureScreenshot', { format: 'png', clip })
  writeFileSync(out, Buffer.from(shot.data, 'base64'))
  console.log('wrote', out, JSON.stringify(clip))
  console.log('problems:', page.problems.length ? page.problems : 'none')
} finally {
  await page.close()
}
