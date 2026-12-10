// Photographs the screen at pinned moments of the search (?at=<seconds>), on a phone-sized
// viewport, and reports console problems.
// usage: node check/stills.mjs <url> <outDir> [times=0.5,0.9,1.0,1.4,1.9,2.4] [width=390] [height=844] [dpr=2]
import { writeFileSync } from 'node:fs'
import { load, openChrome, sleep } from './cdp.mjs'

const [url, outDir, times = '0.5,0.9,1.0,1.4,1.9,2.4', width = '390', height = '844', dpr = '2'] = process.argv.slice(2)
if (!url || !outDir) {
  console.error('usage: node check/stills.mjs <url> <outDir> [times] [width] [height] [dpr]')
  process.exit(1)
}

const page = await openChrome()
try {
  await page.send('Emulation.setDeviceMetricsOverride', { width: Number(width), height: Number(height), deviceScaleFactor: Number(dpr), mobile: Number(width) < 520 })
  await page.send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'no-preference' }] })
  for (const t of times.split(',').map(Number)) {
    const sep = url.includes('?') ? '&' : '?'
    await load(page, `${url}${sep}at=${t}`)
    await page.evaluate(`new Promise((resolve) => { const started = performance.now(); const poll = () => (document.querySelector('.map canvas') || performance.now() - started > 8000) ? resolve(true) : setTimeout(poll, 50); poll() })`)
    await sleep(900)
    const shot = await page.send('Page.captureScreenshot', { format: 'png' })
    const file = `${outDir}/at-${t.toFixed(2)}.png`
    writeFileSync(file, Buffer.from(shot.data, 'base64'))
    console.log('wrote', file)
  }
  console.log('problems:', page.problems.length ? page.problems : 'none')
} finally {
  await page.close()
}
