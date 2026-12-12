// Reports boxes of elements on the dashboard, and the advance width of text nodes, at one window size.
// usage: node check/measure.mjs <url> <width> <height> '<json [[label, selector]]>'
import { load, openChrome, sleep } from './cdp.mjs'

const [url, width, height, json] = process.argv.slice(2)
const page = await openChrome()
try {
  // PRISMO_MEMBER='{"name":"…","handle":"…","email":null,"avatarUrl":null}' signs the demo in as that member before it loads.
  if (process.env.PRISMO_MEMBER) {
    await page.send('Page.addScriptToEvaluateOnNewDocument', { source: `sessionStorage.setItem('prismo.member', ${JSON.stringify(process.env.PRISMO_MEMBER)})` })
  }
  await page.send('Emulation.setDeviceMetricsOverride', { width: Number(width), height: Number(height), deviceScaleFactor: 1, mobile: false })
  await page.send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] })
  await load(page, url, '.dash')
  await sleep(300)
  const rows = await page.evaluate(`(() => {
    const out = []
    for (const [label, sel] of ${json}) {
      const els = [...document.querySelectorAll(sel)]
      out.push([label, els.map((el) => { const r = el.getBoundingClientRect(); return [Math.round(r.left * 10) / 10, Math.round(r.top * 10) / 10, Math.round(r.width * 10) / 10, Math.round(r.height * 10) / 10] })])
    }
    return out
  })()`)
  for (const [label, boxes] of rows) console.log(label + ': ' + boxes.map((b) => b.join(',')).join('  '))
  console.log('problems:', page.problems.length ? page.problems : 'none')
} finally {
  await page.close()
}
