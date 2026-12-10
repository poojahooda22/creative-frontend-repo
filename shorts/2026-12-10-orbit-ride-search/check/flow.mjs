// Walks the ride on the live clock as a rider would: the trip screen, Choose, the search, the
// driver found on its own, the demo controls, Search again; then the reduced-motion path (a still
// map, the driver card after a timer). Prints each check.
// usage: node check/flow.mjs <url>
import { load, openChrome, sleep } from './cdp.mjs'

const [url] = process.argv.slice(2)
if (!url) {
  console.error('usage: node check/flow.mjs <url>')
  process.exit(1)
}

const results = []
const expect = (label, actual, wanted) => {
  const ok = JSON.stringify(actual) === JSON.stringify(wanted)
  results.push(ok)
  console.log(`${ok ? 'pass' : 'FAIL'}  ${label}: ${JSON.stringify(actual)}${ok ? '' : `  (wanted ${JSON.stringify(wanted)})`}`)
}

const page = await openChrome()
const title = () => page.evaluate(`document.querySelector('.sheet__view[data-active="true"] .sheet__title')?.textContent`)
const shown = (sel) => page.evaluate(`Number(getComputedStyle(document.querySelector(${JSON.stringify(sel)})).opacity) > 0.9`)
// Scrolls the control into view inside its sheet first, as a rider would.
const click = async (selector) => {
  const box = await page.evaluate(`(() => { const el = document.querySelector(${JSON.stringify(selector)}); el.scrollIntoView({ block: 'nearest' }); const r = el.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2] })()`)
  for (const type of ['mouseMoved', 'mousePressed', 'mouseReleased']) await page.send('Input.dispatchMouseEvent', { type, x: box[0], y: box[1], button: 'left', clickCount: 1 })
  await sleep(150)
}
const waitFor = async (wanted, limit) => {
  const started = Date.now()
  while (Date.now() - started < limit) {
    if ((await title()) === wanted) return (Date.now() - started) / 1000
    await sleep(100)
  }
  return null
}

try {
  await page.send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 2, mobile: true })
  await page.send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'no-preference' }] })
  await load(page, url)
  await page.evaluate(`new Promise((resolve) => { const poll = () => document.querySelector('.map canvas') ? resolve(true) : setTimeout(poll, 50); poll() })`)
  await sleep(800)
  expect('trip screen', await title(), 'Choose a trip')
  expect('pill shows the trip', await page.evaluate(`document.querySelector('.pill').textContent`), 'From 100 Feet RoadTo Ulsoor Lake')
  expect('search and found sheets are inert', await page.evaluate(`[...document.querySelectorAll('.sheet__view')].map((v) => v.inert)`), [false, true, true])
  expect('area names on the map', await page.evaluate(`document.querySelectorAll('.area[data-shown="true"]').length > 4`), true)

  await click('.cta__icon')
  expect('schedule note', await page.evaluate(`document.querySelector('.note').textContent`), 'Scheduling is not part of this demo.')

  await click('.cta__main')
  const started = Date.now()
  expect('search sheet', await title(), 'Ride requested')
  expect('Safety shows', await page.evaluate(`document.querySelector('.topbar__set:last-child').dataset.active`), 'true')
  await sleep(1500)
  expect('pickup tag shows while searching', await shown('.tag--pickup'), true)
  await click('.extra__option')
  expect('extra chosen', await page.evaluate(`document.querySelector('.extra__option').getAttribute('aria-pressed')`), 'true')
  await click('.extra__confirm')
  expect('new price', await page.evaluate(`document.querySelector('.extra__price').textContent`), 'New price:₹158.20')

  const left = 16000 - (Date.now() - started)
  const after = await waitFor('Ravi is on the way', left)
  const at = after === null ? null : (Date.now() - started) / 1000
  console.log(`      the driver card appeared ${at === null ? 'never' : `${at.toFixed(1)} s`} after Choose`)
  expect('driver found on its own', at !== null && at > 8.6 && at < 11, true)
  await sleep(1500) // the sheet settles and the car fades in (it comes 0.55 s after the card)
  expect('car shown', await shown('.car'), true)
  await click('.action')
  expect('demo note for Call', await page.evaluate(`document.querySelector('.note').textContent`), 'Calls are not connected in this demo.')
  await click('.again')
  await sleep(700)
  expect('search again returns to the trip', await title(), 'Choose a trip')
  expect('car hidden again', await page.evaluate(`Number(getComputedStyle(document.querySelector('.car')).opacity) < 0.05`), true)

  // Reduced motion: a still map; the driver card arrives after the same time, on a timer.
  await page.send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] })
  await load(page, url)
  await sleep(1500)
  expect('reduced motion: trip screen', await title(), 'Choose a trip')
  await click('.cta__main')
  expect('reduced motion: searching', await title(), 'Ride requested')
  expect('reduced motion: driver card after the timer', (await waitFor('Ravi is on the way', 14000)) !== null, true)

  const overflow = await page.evaluate(`[document.documentElement.scrollWidth, document.documentElement.clientWidth, document.documentElement.scrollHeight, document.documentElement.clientHeight]`)
  expect('no page overflow', overflow[0] === overflow[1] && overflow[2] === overflow[3], true)
  console.log('problems:', page.problems.length ? page.problems : 'none')
  console.log(`${results.filter(Boolean).length} of ${results.length} checks passed`)
} finally {
  await page.close()
}
