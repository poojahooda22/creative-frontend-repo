// Photographs the screen at the phone's own resolution (393 by 852 points at 3x: 1179 by 2556
// pixels) for Blender to lay on the phone. HOLD=1 presses the knob first, for its held look.
// usage: node check/screen.mjs <url> <out png>
import { writeFileSync } from 'node:fs'
import { load, openChrome, sleep } from './cdp.mjs'

const [url, out] = process.argv.slice(2)
if (!url || !out) throw new Error('usage: node check/screen.mjs <url> <out png>')

// The slider's drawing box and the knob's centre at 75 kg (tick 18), in the drawing's units.
const VIEW = { x: 166, y: 17, width: 400, height: 500 }
const KNOB = { x: 333 + 33 * 0.88, y: 486 - 18 * 12.19 }

const page = await openChrome()
try {
  await page.send('Emulation.setDeviceMetricsOverride', { width: 393, height: 852, deviceScaleFactor: 3, mobile: true })
  await load(page, url)
  await sleep(800) // the slider fades in once its font is ready
  if (process.env.HOLD) {
    const box = await page.evaluate(`(() => { const r = document.querySelector('[data-part="art"]').getBoundingClientRect(); return { left: r.left, top: r.top, width: r.width, height: r.height } })()`)
    const scale = Math.min(box.width / VIEW.width, box.height / VIEW.height)
    const x = box.left + (box.width - VIEW.width * scale) / 2 + (KNOB.x - VIEW.x) * scale
    const y = box.top + (box.height - VIEW.height * scale) / 2 + (KNOB.y - VIEW.y) * scale
    await page.send('Input.dispatchMouseEvent', { type: 'mouseMoved', x, y })
    await page.send('Input.dispatchMouseEvent', { type: 'mousePressed', x, y, button: 'left', buttons: 1, clickCount: 1 })
    await sleep(700) // the knob lifts into its held look in 0.35 s
  }
  const shot = await page.send('Page.captureScreenshot', { format: 'png' })
  writeFileSync(out, Buffer.from(shot.data, 'base64'))
  console.log(`wrote ${out}`)
  console.log(page.problems.length ? `console problems:\n  ${page.problems.join('\n  ')}` : 'console: clean')
} finally {
  await page.close()
}
