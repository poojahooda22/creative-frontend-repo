// The focus ring round the knob must show for keyboard focus only. This clicks the knob, leaves the
// page and comes back (the way back that used to show the ring after a click), then tabs in with the
// keyboard, leaves and comes back again, and prints what the ring did each time.
//
// Leaving and coming back is replayed with the events Chrome sends when its window or tab loses focus
// and gets it back: blur on the slider then on the window; later focus on the window then on the
// slider, which is still the page's focused element. (Headless Chrome moves focus between its own
// tabs late and unreliably, so a real tab switch does not make a dependable check.)
// usage: node check/focus.mjs <url>
import { load, openChrome, sleep } from './cdp.mjs'

const [url] = process.argv.slice(2)
if (!url) throw new Error('usage: node check/focus.mjs <url>')

const VIEW = { x: 166, y: 17, width: 400, height: 500 }
const KNOB = { x: 362, y: 486 - 18 * 12.19 }

const page = await openChrome()
const ring = () => page.evaluate(`document.querySelector('[data-part="focus-ring"]').getAttribute('opacity')`)
const focused = () => page.evaluate(`document.activeElement === document.querySelector('[data-part="hit"]')`)
const failures = []
async function expect(step, wanted) {
  await sleep(150)
  const [shown, isFocused] = [await ring(), await focused()]
  const ok = shown === wanted
  if (!ok) failures.push(step)
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${step.padEnd(40)} ring ${shown} (want ${wanted}), slider focused ${isFocused}`)
}
const leaveAndReturn = () =>
  page.evaluate(`(() => {
    const hit = document.querySelector('[data-part="hit"]')
    hit.dispatchEvent(new FocusEvent('blur'))
    window.dispatchEvent(new FocusEvent('blur'))
    window.dispatchEvent(new FocusEvent('focus'))
    hit.dispatchEvent(new FocusEvent('focus'))
  })()`)
const key = async (name, code) => {
  await page.send('Input.dispatchKeyEvent', { type: 'rawKeyDown', key: name, code: name, windowsVirtualKeyCode: code })
  await page.send('Input.dispatchKeyEvent', { type: 'keyUp', key: name, code: name, windowsVirtualKeyCode: code })
}

try {
  await page.send('Emulation.setDeviceMetricsOverride', { width: 720, height: 612, deviceScaleFactor: 1, mobile: false })
  await load(page, url)
  await sleep(700)
  const rect = await page.evaluate(`(() => { const r = document.querySelector('[data-part="art"]').getBoundingClientRect(); return { left: r.left, top: r.top, width: r.width, height: r.height } })()`)
  const scale = Math.min(rect.width / VIEW.width, rect.height / VIEW.height)
  const x = rect.left + (rect.width - VIEW.width * scale) / 2 + (KNOB.x - VIEW.x) * scale
  const y = rect.top + (rect.height - VIEW.height * scale) / 2 + (KNOB.y - VIEW.y) * scale
  const click = async () => {
    await page.send('Input.dispatchMouseEvent', { type: 'mousePressed', x, y, button: 'left', buttons: 1, clickCount: 1 })
    await page.send('Input.dispatchMouseEvent', { type: 'mouseReleased', x, y, button: 'left', buttons: 0, clickCount: 1 })
  }

  await click()
  await expect('click on the knob', '0')
  await leaveAndReturn()
  await expect('leave the page and come back', '0')

  // A click on the empty page above the slider moves focus off it and starts Tab from there.
  await page.send('Input.dispatchMouseEvent', { type: 'mousePressed', x: 8, y: 8, button: 'left', buttons: 1, clickCount: 1 })
  await page.send('Input.dispatchMouseEvent', { type: 'mouseReleased', x: 8, y: 8, button: 'left', buttons: 0, clickCount: 1 })
  await expect('click on the empty page', '0')
  await key('Tab', 9)
  await expect('tab in with the keyboard', '1')
  await leaveAndReturn()
  await expect('leave the page and come back', '1')

  await click()
  await expect('click on the knob again', '0')
  await key('ArrowUp', 38)
  await expect('press an arrow key', '1')
  await click()
  await key('Alt', 18)
  await leaveAndReturn()
  await expect('click, then Alt (as in Alt+Tab), leave, return', '0')

  console.log(page.problems.length ? `console problems:\n  ${page.problems.join('\n  ')}` : 'console: clean')
  if (failures.length) process.exitCode = 1
} finally {
  await page.close()
}
