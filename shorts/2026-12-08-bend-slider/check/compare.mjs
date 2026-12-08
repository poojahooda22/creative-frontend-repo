// Renders the slider in headless Chrome at the reference video's scale (one drawing pixel per screen
// pixel) in a set of states, and saves a PNG of each, for side-by-side checks against the reference.
// usage: node check/compare.mjs <url> <out dir> [viewport WxH] [state ...]
// Prints each state's value and any console problems. REDUCED=1 turns reduced motion on; FULL=1
// photographs the whole screen instead of the slider's box.
import { writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { load, openChrome, sleep } from './cdp.mjs'

const [url, outDir, viewport = '720x612', ...only] = process.argv.slice(2)
if (!url || !outDir) throw new Error('usage: node check/compare.mjs <url> <out dir> [WxH] [state ...]')
const [width, height] = viewport.split('x').map(Number)
const STEP = 12.19
const VIEW = { x: 166, y: 17, width: 400, height: 500 }
const KNOB_X = 362
const yOf = (value) => 486 - value * STEP
const KEY_CODES = { ArrowUp: 38, ArrowDown: 40, PageUp: 33, PageDown: 34 }

const STATES = {
  'rest-18': [],
  'held-18': [['down', 18], ['wait', 600]],
  'held-26': [['down', 18], ['drag', 26], ['wait', 700]],
  'held-11': [['down', 18], ['drag', 11], ['wait', 700]],
  'released-26': [['down', 18], ['drag', 26], ['wait', 200], ['up'], ['wait', 1600]],
  keys: [['key', 'ArrowUp'], ['key', 'ArrowUp'], ['key', 'PageUp'], ['wait', 1200]],
  wheel: [['wheel', -100], ['wheel', -100], ['wheel', -100], ['wait', 1200]],
  // Pulled up past the top: the knob should give, then spring back to 30 once let go.
  'pull-past-top': [['down', 18], ['drag', 40], ['wait', 300]],
  'after-pull': [['down', 18], ['drag', 40], ['wait', 100], ['up'], ['wait', 1500]],
  // A flick down: released while moving, the knob should glide on and stop on a whole pound.
  flick: [['down', 18], ['flick', 12], ['up'], ['wait', 1500]],
  // The two ends, held and resting: the bend forms in full and the glow fades out where the line ends.
  'held-30': [['down', 18], ['drag', 30], ['wait', 700]],
  'rest-30': [['down', 18], ['drag', 30], ['wait', 200], ['up'], ['wait', 1600]],
  'held-6': [['down', 18], ['drag', 6], ['wait', 700]],
  'rest-6': [['down', 18], ['drag', 6], ['wait', 200], ['up'], ['wait', 1600]],
  // Pulled down past 6 towards the unit: the knob should give, then spring back to 6 once let go.
  'pull-past-bottom': [['down', 18], ['drag', -4], ['wait', 300]],
  'after-pull-bottom': [['down', 18], ['drag', -4], ['wait', 100], ['up'], ['wait', 1500]],
}

const page = await openChrome()
const mouse = (type, x, y, buttons = 0) =>
  page.send('Input.dispatchMouseEvent', { type, x, y, button: type === 'mouseMoved' ? 'none' : 'left', buttons, clickCount: type === 'mouseMoved' ? 0 : 1 })

try {
  await page.send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: false })
  // REDUCED=1 renders with the reduced-motion preference on.
  if (process.env.REDUCED) await page.send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] })
  for (const name of only.length ? only : Object.keys(STATES)) {
    const actions = STATES[name]
    if (!actions) throw new Error(`unknown state ${name}`)
    await load(page, url)
    await sleep(700) // the fade-in
    const rect = await page.evaluate(`(() => { const r = document.querySelector('[data-part="art"]').getBoundingClientRect(); return { left: r.left, top: r.top, width: r.width, height: r.height } })()`)
    const scale = Math.min(rect.width / VIEW.width, rect.height / VIEW.height)
    const screenX = (x) => rect.left + (rect.width - VIEW.width * scale) / 2 + (x - VIEW.x) * scale
    const screenY = (y) => rect.top + (rect.height - VIEW.height * scale) / 2 + (y - VIEW.y) * scale
    let pointerY = 0
    let down = false
    for (const [kind, arg] of actions) {
      if (kind === 'down') {
        pointerY = screenY(yOf(arg))
        await mouse('mouseMoved', screenX(KNOB_X), pointerY)
        await mouse('mousePressed', screenX(KNOB_X), pointerY, 1)
        down = true
      } else if (kind === 'drag' || kind === 'flick') {
        // A drag: 24 moves a frame apart. A flick: six quick moves, then let go without stopping.
        const moves = kind === 'drag' ? 24 : 6
        const to = screenY(yOf(arg))
        const from = pointerY
        for (let i = 1; i <= moves; i++) {
          pointerY = from + ((to - from) * i) / moves
          await mouse('mouseMoved', screenX(KNOB_X), pointerY, 1)
          await sleep(kind === 'drag' ? 16 : 8)
        }
      } else if (kind === 'up') {
        await mouse('mouseReleased', screenX(KNOB_X), pointerY, 0)
        down = false
      } else if (kind === 'wait') {
        await sleep(arg)
      } else if (kind === 'key') {
        await page.evaluate(`document.querySelector('[data-part="hit"]').focus()`)
        await page.send('Input.dispatchKeyEvent', { type: 'rawKeyDown', key: arg, code: arg, windowsVirtualKeyCode: KEY_CODES[arg] })
        await page.send('Input.dispatchKeyEvent', { type: 'keyUp', key: arg, code: arg, windowsVirtualKeyCode: KEY_CODES[arg] })
        await sleep(120)
      } else if (kind === 'wheel') {
        await page.send('Input.dispatchMouseEvent', { type: 'mouseWheel', x: screenX(KNOB_X), y: screenY(yOf(18)), deltaX: 0, deltaY: arg })
        await sleep(60)
      }
    }
    const state = await page.evaluate(`(() => { const hit = document.querySelector('[data-part="hit"]'); return { now: hit.getAttribute('aria-valuenow'), text: hit.getAttribute('aria-valuetext'), number: document.querySelector('[data-part="number"]').textContent } })()`)
    // FULL=1 photographs the whole screen, to see anything drawn outside the slider's box.
    const clip = process.env.FULL ? undefined : { x: rect.left, y: rect.top, width: rect.width, height: rect.height, scale: 1 }
    const shot = await page.send('Page.captureScreenshot', { format: 'png', ...(clip && { clip }) })
    writeFileSync(join(outDir, `${name}.png`), Buffer.from(shot.data, 'base64'))
    console.log(`${name}: value ${state.now} ("${state.text}"), number ${state.number}, drawn at ${rect.width.toFixed(0)}x${rect.height.toFixed(0)}`)
    if (down) await mouse('mouseReleased', screenX(KNOB_X), pointerY, 0)
  }
  const overflow = await page.evaluate(`({ x: document.documentElement.scrollWidth - document.documentElement.clientWidth, y: document.documentElement.scrollHeight - document.documentElement.clientHeight })`)
  console.log(`page overflow x ${overflow.x}, y ${overflow.y}`)
  console.log(page.problems.length ? `console problems:\n  ${page.problems.join('\n  ')}` : 'console: clean')
} finally {
  await page.close()
}
