// Evaluates one expression on the dashboard and prints the result as JSON.
// usage: node check/eval.mjs <url> <width> <height> '<expression>'
import { load, openChrome, sleep } from './cdp.mjs'

const [url, width, height, expression] = process.argv.slice(2)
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
  console.log(JSON.stringify(await page.evaluate(expression), null, 1))
  console.log('problems:', page.problems.length ? page.problems : 'none')
} finally {
  await page.close()
}
