// Keyboard and reduced motion. Tabs to the first card's "View profile" button and presses Enter: the card must
// turn to its back with focus on the back's return button, and Enter there must turn it back. Tabbing on through
// every card must slide each one fully inside the endless row's edges, then reach the row's Pause button. Then,
// with prefers-reduced-motion, the row must start still (its button offering Play), a click must turn a card at
// once and the cards must hold still.
// usage (a served build running): node check/keys.mjs [base url]
import { openChrome, load, sleep } from './cdp.mjs'

const base = process.argv[2] ?? 'http://127.0.0.1:5195/'
const page = await openChrome()
const key = async (code, keyName, text) => {
  await page.send('Input.dispatchKeyEvent', { type: 'keyDown', code, key: keyName, text, windowsVirtualKeyCode: code === 'Tab' ? 9 : 13 })
  await page.send('Input.dispatchKeyEvent', { type: 'keyUp', code, key: keyName, windowsVirtualKeyCode: code === 'Tab' ? 9 : 13 })
}
const focused = () => page.evaluate(`document.activeElement?.getAttribute('aria-label') ?? document.activeElement?.tagName`)
const side = (i) => page.evaluate(`document.querySelectorAll('[data-card]')[${i}].dataset.side ?? 'front'`)
const report = { tabs: [] }
const fail = []

try {
  await page.send('Emulation.setDeviceMetricsOverride', { width: 1429, height: 992, deviceScaleFactor: 1, mobile: false })
  await load(page, base)
  for (let k = 0; k < 6; k++) {
    await key('Tab', 'Tab')
    const label = await focused()
    report.tabs.push(label)
    if (String(label).startsWith('View ')) break
  }
  if (!String(report.tabs.at(-1)).startsWith('View ')) fail.push('Tab never reached a card')
  await key('Enter', 'Enter', '\r')
  await sleep(1300)
  report.afterEnter = { side: await side(0), focus: await focused() }
  if (report.afterEnter.side !== 'back') fail.push('Enter did not turn the card')
  if (!String(report.afterEnter.focus).startsWith('Back to ')) fail.push('focus did not move to the back')
  await key('Enter', 'Enter', '\r')
  await sleep(1300)
  report.afterSecondEnter = { side: await side(0), focus: await focused() }
  if (report.afterSecondEnter.side !== 'front') fail.push('Enter on the back did not turn it back')

  const cardCount = await page.evaluate(`document.querySelectorAll('[data-card]').length`)
  report.revealed = []
  for (let k = 1; k <= cardCount; k++) {
    await key('Tab', 'Tab')
    await sleep(1300)
    const at = await page.evaluate(`(() => {
      const a = document.activeElement
      const card = a.closest('[data-card]')
      if (!card) return { focus: a.textContent.trim() }
      const r = card.getBoundingClientRect()
      const s = document.querySelector('.stage').getBoundingClientRect()
      return { focus: a.getAttribute('aria-label'), inView: r.left >= s.left - 1 && r.right <= s.right + 1 }
    })()`)
    report.revealed.push(at)
    if (k < cardCount && at.inView !== true) fail.push(`Tab ${k}: ${at.focus} is not fully in view`)
  }
  if (report.revealed.at(-1)?.focus !== 'Pause') fail.push('Tab after the last card did not reach the Pause button')

  await page.send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] })
  await load(page, base)
  await sleep(600)
  report.reducedButton = await page.evaluate(`document.querySelector('.loop-toggle').textContent.trim()`)
  if (report.reducedButton !== 'Play') fail.push('reduced motion: the row did not start paused')
  const c = await page.evaluate(`(() => { const r = document.querySelectorAll('[data-card]')[2].getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2] })()`)
  await page.send('Input.dispatchMouseEvent', { type: 'mousePressed', x: c[0], y: c[1], button: 'left', clickCount: 1 })
  await page.send('Input.dispatchMouseEvent', { type: 'mouseReleased', x: c[0], y: c[1], button: 'left', clickCount: 1 })
  await sleep(120)
  report.reducedSide = await side(2)
  if (report.reducedSide !== 'back') fail.push('reduced motion: the card did not turn at once')
  await page.send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: 5, y: 5 })
  await sleep(500)
  const a = await page.evaluate(`[...document.querySelectorAll('[data-hanger]')].map((h) => h.style.transform).join('|')`)
  await sleep(1000)
  const b = await page.evaluate(`[...document.querySelectorAll('[data-hanger]')].map((h) => h.style.transform).join('|')`)
  report.reducedStill = a === b
  if (!report.reducedStill) fail.push('reduced motion: the cards kept moving')
} finally {
  report.problems = page.problems
  report.fail = fail
  console.log(JSON.stringify(report, null, 1))
  await page.close()
}
if (fail.length) process.exitCode = 1
