// Finds the font size whose glyph extent matches a width measured on the reference.
// usage: node check/textfit.mjs <url> '<json [{ label, text, font (CSS font with {size}), target, sizes: [..] }]>'
import { load, openChrome } from './cdp.mjs'

const [url, json] = process.argv.slice(2)
const jobs = JSON.parse(json)
const page = await openChrome()
try {
  await page.send('Emulation.setDeviceMetricsOverride', { width: 1440, height: 960, deviceScaleFactor: 1, mobile: false })
  await load(page, url)
  const results = await page.evaluate(`(async () => {
    const jobs = ${JSON.stringify(jobs)}
    const ctx = document.createElement('canvas').getContext('2d')
    const out = []
    for (const job of jobs) {
      const rows = []
      for (const size of job.sizes) {
        const font = job.font.replace('{size}', size + 'px')
        await document.fonts.load(font, job.text)
        ctx.font = font
        if (job.spacing) ctx.letterSpacing = job.spacing
        const m = ctx.measureText(job.text)
        const extent = m.actualBoundingBoxLeft + m.actualBoundingBoxRight
        rows.push({ size, extent: Math.round(extent * 10) / 10, advance: Math.round(m.width * 10) / 10, off: Math.round((extent - job.target) * 10) / 10 })
      }
      out.push({ label: job.label, target: job.target, rows })
    }
    return out
  })()`)
  for (const r of results) {
    console.log(`${r.label} (target ${r.target}):`, r.rows.map((x) => `${x.size}px=${x.extent} (${x.off >= 0 ? '+' : ''}${x.off})`).join('  '))
  }
} finally {
  await page.close()
}
