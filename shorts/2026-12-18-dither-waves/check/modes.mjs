// The live page outside the film, with real clicks:
//   reduced - prefers-reduced-motion: no demo (two shots 1.5 s apart match) and a tap swaps the state at once.
//   pause   - the Pause demo button stops the loop (two shots match); Play starts it again (shots differ).
//   back    - with the demo paused, the new state's button sends the wave back to the first state.
//   phone   - 390 x 844 at 3x: one column, no sideways scroll, a tap runs the wave (squares lit mid-wave).
//   sizes   - 1280 x 720 to 2560 x 1440: the stage fits the window with no scrollbars.
// usage (a served build running; BASE defaults to http://127.0.0.1:5193/): node check/modes.mjs
import { load, openChrome, sleep } from './cdp.mjs'

const BASE = process.env.BASE ?? 'http://127.0.0.1:5193/'

const shot = async (page) => (await page.send('Page.captureScreenshot', { format: 'png' })).data

async function click(page, selector) {
  const at = await page.evaluate(`(() => {
    const el = document.querySelector(${JSON.stringify(selector)})
    if (!el) return null
    el.scrollIntoView({ block: 'center' })
    const r = el.getBoundingClientRect()
    return { x: r.x + r.width / 2, y: r.y + r.height / 2 }
  })()`)
  if (!at) throw new Error(`nothing matches ${selector}`)
  for (const type of ['mousePressed', 'mouseReleased']) {
    await page.send('Input.dispatchMouseEvent', { type, x: at.x, y: at.y, button: 'left', clickCount: 1 })
  }
}

const overflow = `(() => {
  const d = document.documentElement
  return { x: d.scrollWidth > d.clientWidth, y: d.scrollHeight > d.clientHeight }
})()`

const results = {}
const problems = []
const page = await openChrome()
try {
  // Reduced motion
  await page.send('Emulation.setDeviceMetricsOverride', { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false })
  await page.send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] })
  await load(page, BASE)
  const r1 = await shot(page)
  await sleep(1500)
  const r2 = await shot(page)
  await click(page, '.wave-card--flight [data-face-id="a"] [data-wave-button]')
  await sleep(50)
  results.reduced = {
    still: r1 === r2,
    tapSwapsAtOnce: (await page.evaluate(`document.querySelector('.wave-card--flight').dataset.face`)) === 'b',
    noWave: (await page.evaluate(`document.querySelector('.wave-card--flight').dataset.phase`)) === undefined,
  }
  await page.send('Emulation.setEmulatedMedia', { features: [] })

  // Pause and play
  await load(page, BASE)
  await click(page, '.toggle')
  await sleep(400)
  const p1 = await shot(page)
  await sleep(1000)
  const p2 = await shot(page)
  const pausedLabel = await page.evaluate(`document.querySelector('.toggle').textContent`)
  await click(page, '.toggle')
  await sleep(900)
  const p3 = await shot(page)
  await sleep(300)
  const p4 = await shot(page)
  results.pause = { stops: p1 === p2, label: pausedLabel, playsAgain: p3 !== p4 }

  // There and back
  await load(page, BASE)
  await click(page, '.toggle')
  await sleep(300)
  const flight = `(() => { const c = document.querySelector('.wave-card--flight'); return { face: c.dataset.face, phase: c.dataset.phase ?? null } })()`
  await click(page, '.wave-card--flight [data-face-id="a"] [data-wave-button]')
  await sleep(2400)
  const there = await page.evaluate(flight)
  await click(page, '.wave-card--flight [data-face-id="b"] [data-wave-button]')
  await sleep(700)
  const midway = await page.evaluate(flight)
  await sleep(1700)
  const back = await page.evaluate(flight)
  results.back = { there: there.face === 'b' && there.phase === null, wavesBack: midway.phase === 'wave', back: back.face === 'a' && back.phase === null }

  // Phone
  await page.send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 3, mobile: true })
  await load(page, BASE)
  await page.evaluate(`window.__demo && (document.querySelector('.toggle')?.click())`)
  await sleep(200)
  await click(page, '.wave-card--deploy [data-face-id="a"] [data-wave-button]')
  await sleep(700)
  const lit = await page.evaluate(`(() => {
    const c = document.querySelector('.wave-card--deploy .wave-card__dither')
    const data = c.getContext('2d').getImageData(0, 0, c.width, c.height).data
    let n = 0
    for (let i = 3; i < data.length; i += 4) if (data[i] > 0) n++
    return { canvas: c.width + 'x' + c.height, litPixels: n }
  })()`)
  const cards = await page.evaluate(`[...document.querySelectorAll('.wave-card')].map((c) => {
    const r = c.getBoundingClientRect()
    return { card: c.getAttribute('aria-label'), x: Math.round(r.x), w: Math.round(r.width), h: Math.round(r.height) }
  })`)
  results.phone = { overflow: await page.evaluate(overflow), cards, wave: lit, inside: cards.every((c) => c.x >= 0 && c.x + c.w <= 390) }

  // Window sizes
  results.sizes = []
  for (const [width, height] of [[1280, 720], [1440, 900], [1920, 1080], [2560, 1440]]) {
    await page.send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: false })
    await load(page, BASE)
    const stage = await page.evaluate(`(() => {
      const r = document.querySelector('.stage').getBoundingClientRect()
      return { x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height) }
    })()`)
    results.sizes.push({ size: `${width}x${height}`, stage, overflow: await page.evaluate(overflow), fits: stage.x >= 0 && stage.y >= 0 && stage.x + stage.w <= width && stage.y + stage.h <= height })
  }
  problems.push(...page.problems)
  console.log(JSON.stringify({ ...results, problems }, null, 1))
} finally {
  await page.close()
}
