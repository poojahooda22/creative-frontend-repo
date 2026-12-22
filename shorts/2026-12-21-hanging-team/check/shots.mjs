// Screenshots of the section in the states that matter, at the reference film's viewport (1429 x 992 at 2x):
// at rest, the mouse over a card (it turns to its holographic back), the back with the cursor moving on it, the
// card turned back after the mouse leaves, mid-swing after a fast sideways sweep, and the phone layout.
// Reports WebGL and any console problems.
// usage (a served build running): node check/shots.mjs <out dir> [base url]
import { mkdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { openChrome, load, sleep } from './cdp.mjs'

const [out, base = 'http://127.0.0.1:5195/'] = process.argv.slice(2)
if (!out) throw new Error('usage: node check/shots.mjs <out dir> [base url]')
mkdirSync(out, { recursive: true })

const page = await openChrome()
const shot = async (name, full = false) => {
  const params = { format: 'png' }
  if (full) {
    const size = await page.evaluate(`[document.documentElement.scrollWidth, document.documentElement.scrollHeight]`)
    Object.assign(params, { captureBeyondViewport: true, clip: { x: 0, y: 0, width: size[0], height: size[1], scale: 1 } })
  }
  const shotData = await page.send('Page.captureScreenshot', params)
  writeFileSync(join(out, `${name}.png`), Buffer.from(shotData.data, 'base64'))
}
const mouse = (x, y, type = 'mouseMoved', button = 'none') => page.send('Input.dispatchMouseEvent', { type, x, y, button, clickCount: button === 'none' ? 0 : 1 })
const report = {}

try {
  await page.send('Emulation.setDeviceMetricsOverride', { width: 1429, height: 992, deviceScaleFactor: 2, mobile: false })
  await load(page, base)
  await sleep(1500)
  report.webgl = await page.evaluate(`document.querySelector('.rig')?.dataset.webgl ?? 'unset'`)
  await shot('rest')

  const centres = await page.evaluate(`[...document.querySelectorAll('[data-card]')].map((c) => { const r = c.getBoundingClientRect(); return [Math.round(r.x + r.width / 2), Math.round(r.y + r.height / 2)] })`)
  report.centres = centres
  const [cx, cy] = centres[1]
  // The mouse over card 2 turns it to its back (as on the reference); moving over the back moves its light.
  for (let k = 0; k < 12; k++) {
    await mouse(cx - 40 + k * 6, cy - 30 + k * 2)
    await sleep(16)
  }
  await sleep(600)
  report.flipped = await page.evaluate(`document.querySelectorAll('[data-card]')[1].dataset.side`)
  await shot('back')
  for (let k = 0; k < 10; k++) {
    await mouse(cx - 50 + k * 10, cy + 40 - k * 6)
    await sleep(16)
  }
  await sleep(300)
  await shot('back-hover')
  // Leaving turns it back to its front.
  await mouse(cx, 5)
  await sleep(700)
  report.leftSide = await page.evaluate(`document.querySelectorAll('[data-card]')[1].dataset.side`)
  await shot('left')

  await mouse(5, 5)
  await sleep(300)
  const y = centres[0][1] + 60
  for (let x = 60; x < 1400; x += 45) {
    await mouse(x, y)
    await sleep(16)
  }
  await mouse(1420, 5)
  await sleep(150)
  await shot('swing')

  await page.send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 3, mobile: true })
  await sleep(900)
  report.phone = await page.evaluate(`({ overflowX: document.documentElement.scrollWidth > innerWidth, height: document.documentElement.scrollHeight })`)
  await shot('phone', true)
} finally {
  report.problems = page.problems
  writeFileSync(join(out, 'report.json'), JSON.stringify(report, null, 1))
  console.log(JSON.stringify(report))
  await page.close()
}
