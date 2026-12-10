// One pinned frame (?at=4.1, the trails meeting) at many screen sizes: document overflow, where
// the screen and the sheet sit, and a screenshot of each.
// usage: node check/sizes.mjs <url> <outDir>
import { writeFileSync } from 'node:fs'
import { load, openChrome, sleep } from './cdp.mjs'

const SIZES = [
  [360, 640, 3],
  [375, 667, 2],
  [390, 844, 3],
  [430, 932, 3],
  [768, 1024, 2],
  [1280, 720, 1],
  [1440, 960, 1],
  [1920, 1080, 1],
]

const [url, outDir] = process.argv.slice(2)
if (!url || !outDir) {
  console.error('usage: node check/sizes.mjs <url> <outDir>')
  process.exit(1)
}

const page = await openChrome()
try {
  for (const [w, h, dpr] of SIZES) {
    await page.send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: dpr, mobile: w < 520 })
    await load(page, `${url}${url.includes('?') ? '&' : '?'}at=4.1`)
    await page.evaluate(`new Promise((resolve) => { const t = performance.now(); const poll = () => (document.querySelector('.map canvas') || performance.now() - t > 8000) ? resolve(true) : setTimeout(poll, 50); poll() })`)
    await sleep(700)
    const r = await page.evaluate(`(() => {
      const box = (s) => { const el = document.querySelector(s); if (!el) return null; const b = el.getBoundingClientRect(); return [Math.round(b.left), Math.round(b.top), Math.round(b.width), Math.round(b.height)] }
      const de = document.documentElement
      return { overflowX: de.scrollWidth - de.clientWidth, overflowY: de.scrollHeight - de.clientHeight, screen: box('.device__screen'), sheet: box('.sheet'), pill: box('.topbar__set[data-active="true"] .safety, .topbar__set[data-active="true"] .pill'), names: document.querySelectorAll('.area[data-shown="true"]').length }
    })()`)
    console.log(`${w}x${h}@${dpr}`, JSON.stringify(r))
    const shot = await page.send('Page.captureScreenshot', { format: 'png' })
    writeFileSync(`${outDir}/size-${w}x${h}.png`, Buffer.from(shot.data, 'base64'))
  }
  console.log('problems:', page.problems.length ? page.problems : 'none')
} finally {
  await page.close()
}
