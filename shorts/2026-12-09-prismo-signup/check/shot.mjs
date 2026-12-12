// Screenshots the page at one size and reports layout facts: document overflow, element boxes,
// loaded fonts and console problems.
// usage: node check/shot.mjs <url> <out.png> [width=1440] [height=960] [dpr=1] [motion=reduce|no-preference] [waitMs=600]
import { writeFileSync } from 'node:fs'
import { load, openChrome, sleep } from './cdp.mjs'

const [url, out, width = '1440', height = '960', dpr = '1', motion = 'reduce', waitMs = '600'] = process.argv.slice(2)
if (!url || !out) {
  console.error('usage: node check/shot.mjs <url> <out.png> [width] [height] [dpr] [motion] [waitMs]')
  process.exit(1)
}

const BOXES = ['.auth__brand', '.auth__title', '.auth__lede', '.field__input', '.btn--primary', '.btn--secondary', '.auth__switch', '.auth__footer', '.panel', '.pcard', '.chart', '.tile--intraday', '.tile--strategies', '.tile--charts', '.tile--goals', '.caption__slide[data-state="current"] .caption__title', '.caption__slide[data-state="current"] .caption__body', '.caption__dots']

const page = await openChrome()
try {
  await page.send('Emulation.setDeviceMetricsOverride', { width: Number(width), height: Number(height), deviceScaleFactor: Number(dpr), mobile: Number(width) < 768 })
  await page.send('Emulation.setEmulatedMedia', {
    features: [
      { name: 'prefers-reduced-motion', value: motion },
      { name: 'prefers-color-scheme', value: 'dark' },
    ],
  })
  await load(page, url)
  await page.evaluate(`new Promise((resolve) => {
    const started = performance.now()
    const poll = () => {
      const wide = matchMedia('(min-width: 1024px)').matches
      if (!wide || document.querySelector('.sky canvas') || performance.now() - started > 6000) requestAnimationFrame(() => requestAnimationFrame(resolve))
      else setTimeout(poll, 50)
    }
    poll()
  })`)
  await sleep(Number(waitMs))
  const report = await page.evaluate(`(() => {
    const r = (el) => { const b = el.getBoundingClientRect(); return [Math.round(b.left * 10) / 10, Math.round(b.top * 10) / 10, Math.round(b.width * 10) / 10, Math.round(b.height * 10) / 10] }
    const boxes = {}
    for (const sel of ${JSON.stringify(BOXES)}) { const el = document.querySelector(sel); boxes[sel] = el ? r(el) : null }
    const fonts = [...document.fonts].filter((f) => f.status === 'loaded').map((f) => f.family + ' ' + f.weight)
    const de = document.documentElement
    return { overflow: { scrollW: de.scrollWidth, clientW: de.clientWidth, scrollH: de.scrollHeight, clientH: de.clientHeight }, boxes, fonts: [...new Set(fonts)] }
  })()`)
  const shot = await page.send('Page.captureScreenshot', { format: 'png' })
  writeFileSync(out, Buffer.from(shot.data, 'base64'))
  console.log(JSON.stringify(report, null, 1))
  console.log('problems:', page.problems.length ? page.problems : 'none')
} finally {
  await page.close()
}
