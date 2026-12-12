// Screenshots the dashboard at one size and reports document overflow, fonts and console problems.
// usage: node check/dash.mjs <url> <out.png> [width=1440] [height=960] [dpr=1] [motion=reduce] [waitMs=400]
import { writeFileSync } from 'node:fs'
import { load, openChrome, sleep } from './cdp.mjs'

const [url, out, width = '1440', height = '960', dpr = '1', motion = 'reduce', waitMs = '400'] = process.argv.slice(2)
if (!url || !out) {
  console.error('usage: node check/dash.mjs <url> <out.png> [width] [height] [dpr] [motion] [waitMs]')
  process.exit(1)
}

const page = await openChrome()
try {
  // PRISMO_MEMBER='{"name":"…","handle":"…","email":null,"avatarUrl":null}' signs the demo in as that member before it loads.
  if (process.env.PRISMO_MEMBER) {
    await page.send('Page.addScriptToEvaluateOnNewDocument', { source: `sessionStorage.setItem('prismo.member', ${JSON.stringify(process.env.PRISMO_MEMBER)})` })
  }
  await page.send('Emulation.setDeviceMetricsOverride', { width: Number(width), height: Number(height), deviceScaleFactor: Number(dpr), mobile: Number(width) < 768 })
  await page.send('Emulation.setEmulatedMedia', {
    features: [
      { name: 'prefers-reduced-motion', value: motion },
      { name: 'prefers-color-scheme', value: 'dark' },
    ],
  })
  await load(page, url, '.dash')
  await page.evaluate(`Promise.all([...document.images].map((img) => img.complete ? null : new Promise((r) => { img.onload = img.onerror = r })))`)
  await sleep(Number(waitMs))
  const report = await page.evaluate(`(() => {
    const de = document.documentElement
    const body = document.querySelector('.dash__body')
    const fonts = [...document.fonts].filter((f) => f.status === 'loaded').map((f) => f.family + ' ' + f.weight)
    return {
      title: document.title,
      overflow: { scrollW: de.scrollWidth, clientW: de.clientWidth, scrollH: de.scrollHeight, clientH: de.clientHeight },
      bodyScroll: body ? { scrollH: body.scrollHeight, clientH: body.clientHeight, scrollW: body.scrollWidth, clientW: body.clientWidth } : null,
      fonts: [...new Set(fonts)],
    }
  })()`)
  const shot = await page.send('Page.captureScreenshot', { format: 'png' })
  writeFileSync(out, Buffer.from(shot.data, 'base64'))
  console.log(JSON.stringify(report))
  console.log('problems:', page.problems.length ? page.problems : 'none')
} finally {
  await page.close()
}
