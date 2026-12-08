// Loads the page at a set of screen sizes (phones as phones: touch, their pixel density) and reports,
// for each: the slider's size, the smallest text drawn, whether the hint clears the slider, page
// overflow and console problems. Saves a screenshot of each at one CSS pixel per pixel.
// usage: node check/screens.mjs <url> <out dir>
import { writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { load, openChrome, sleep } from './cdp.mjs'

const [url, outDir] = process.argv.slice(2)
if (!url || !outDir) throw new Error('usage: node check/screens.mjs <url> <out dir>')

const SCREENS = [
  ['iphone-se', 375, 667, 2, true],
  ['iphone-15', 393, 852, 3, true],
  ['iphone-15-landscape', 852, 393, 3, true],
  ['pixel-7', 412, 915, 2.625, true],
  ['galaxy-fold', 344, 882, 3, true],
  ['ipad', 820, 1180, 2, true],
  ['ipad-landscape', 1180, 820, 2, true],
  ['laptop', 1440, 900, 2, false],
  ['desktop', 1920, 1080, 1, false],
  ['4k', 3840, 2160, 1, false],
]

const page = await openChrome()
try {
  for (const [name, width, height, deviceScaleFactor, mobile] of SCREENS) {
    await page.send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor, mobile })
    await page.send('Emulation.setTouchEmulationEnabled', mobile ? { enabled: true, maxTouchPoints: 5 } : { enabled: false })
    await load(page, url)
    await sleep(650)
    const report = await page.evaluate(`(() => {
      const box = (el) => { const r = el.getBoundingClientRect(); return { left: r.left, top: r.top, right: r.right, bottom: r.bottom, width: r.width, height: r.height } }
      const art = document.querySelector('[data-part="art"]')
      const slider = box(art)
      const scale = Math.min(slider.width / 400, slider.height / 500)
      const hint = [...document.querySelectorAll('.hint span')].find((s) => getComputedStyle(s).display !== 'none')
      const hintBox = box(hint)
      const texts = [...art.querySelectorAll('text')].map((t) => ({ text: t.textContent, px: parseFloat(t.getAttribute('font-size')) * scale }))
      const smallest = texts.reduce((a, b) => (b.px < a.px ? b : a))
      const doc = document.documentElement
      return {
        slider: Math.round(slider.width) + 'x' + Math.round(slider.height),
        stepPx: (12.19 * scale).toFixed(1),
        smallest: smallest.text + ' ' + smallest.px.toFixed(1) + 'px',
        hint: hint.textContent + ' ' + getComputedStyle(hint).fontSize,
        hintGap: Math.round(hintBox.top - slider.bottom),
        inView: slider.top >= 0 && slider.bottom <= innerHeight && hintBox.bottom <= innerHeight,
        overflow: (doc.scrollWidth - doc.clientWidth) + ',' + (doc.scrollHeight - doc.clientHeight),
      }
    })()`)
    console.log(`${name.padEnd(20)} ${width}x${height}@${deviceScaleFactor}  slider ${report.slider} (pound ${report.stepPx}px)  smallest ${report.smallest}  hint "${report.hint}" gap ${report.hintGap}px  in view ${report.inView}  overflow ${report.overflow}`)
    await page.send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile })
    await sleep(200)
    const shot = await page.send('Page.captureScreenshot', { format: 'png' })
    writeFileSync(join(outDir, `${name}.png`), Buffer.from(shot.data, 'base64'))
  }
  console.log(page.problems.length ? `console problems:\n  ${page.problems.join('\n  ')}` : 'console: clean')
} finally {
  await page.close()
}
