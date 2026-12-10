// Drives the Daylight Homes page in headless Chrome over the DevTools protocol: screenshots down the
// page, the sun dial, layout facts, console capture and frame timing.
// usage: node page.mjs <outDir> <baseUrl> <scenario>
import { spawn } from 'node:child_process'
import { mkdtempSync, writeFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

const [outDir, baseUrl, scenario] = process.argv.slice(2)
const CHROME = 'C:/Program Files/Google/Chrome/Application/chrome.exe'
const PORT = 9300 + Math.floor(Math.random() * 400)
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms))

const profile = mkdtempSync(join(tmpdir(), 'cdp-profile-'))
const chrome = spawn(
  CHROME,
  [
    '--headless=new',
    `--remote-debugging-port=${PORT}`,
    `--user-data-dir=${profile}`,
    '--disable-extensions',
    '--no-first-run',
    '--no-default-browser-check',
    '--window-size=1440,900',
    ...(process.env.CHROME_FLAGS ? process.env.CHROME_FLAGS.split(' ') : []),
    'about:blank',
  ],
  { stdio: 'ignore' },
)

async function pageTarget() {
  for (let attempt = 0; attempt < 60; attempt++) {
    try {
      const list = await (await fetch(`http://127.0.0.1:${PORT}/json/list`)).json()
      const page = list.find((entry) => entry.type === 'page')
      if (page) return page.webSocketDebuggerUrl
    } catch {
      // Chrome is still starting; try again shortly.
    }
    await sleep(150)
  }
  throw new Error('Chrome did not open a debugging port')
}

const socket = new WebSocket(await pageTarget())
await new Promise((resolve, reject) => {
  socket.addEventListener('open', resolve, { once: true })
  socket.addEventListener('error', reject, { once: true })
})

let nextId = 0
const pending = new Map()
const consoleLines = []
socket.addEventListener('message', (event) => {
  const message = JSON.parse(event.data)
  if (message.id !== undefined) {
    const waiter = pending.get(message.id)
    pending.delete(message.id)
    if (message.error) waiter.reject(new Error(`${waiter.method}: ${message.error.message}`))
    else waiter.resolve(message.result)
    return
  }
  if (message.method === 'Runtime.consoleAPICalled') {
    const text = message.params.args.map((arg) => arg.value ?? arg.description ?? '').join(' ')
    consoleLines.push(`${message.params.type}: ${text.slice(0, 300)}`)
  } else if (message.method === 'Runtime.exceptionThrown') {
    const details = message.params.exceptionDetails
    consoleLines.push(`exception: ${details.exception?.description ?? details.text}`.slice(0, 400))
  } else if (message.method === 'Log.entryAdded') {
    const entry = message.params.entry
    consoleLines.push(`log-${entry.level}: ${entry.text.slice(0, 300)} ${entry.url ?? ''}`)
  }
})

function send(method, params = {}) {
  const id = ++nextId
  return new Promise((resolve, reject) => {
    pending.set(id, { resolve, reject, method })
    socket.send(JSON.stringify({ id, method, params }))
  })
}

async function evaluate(expression) {
  const result = await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true })
  if (result.exceptionDetails) throw new Error(`evaluate failed: ${result.exceptionDetails.exception?.description}`)
  return result.result.value
}

async function shot(name) {
  const { data } = await send('Page.captureScreenshot', { format: 'png' })
  writeFileSync(join(outDir, `${name}.png`), Buffer.from(data, 'base64'))
}

async function viewport(width, height, scale = 1, mobile = false) {
  await send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: scale, mobile })
  await send('Emulation.setTouchEmulationEnabled', { enabled: mobile })
}

async function open(query = '', settle = 2600) {
  await send('Page.navigate', { url: baseUrl + query })
  for (let attempt = 0; attempt < 100; attempt++) {
    const state = await evaluate(
      `document.readyState === 'complete' ? (document.querySelector('.hero__stage')?.dataset.status ?? 'none') : 'page loading'`,
    )
    if (state === 'ready' || state === 'failed') break
    await sleep(100)
  }
  await sleep(settle)
}

/** Sets the dial the way a person dragging it would: through the input's own value and an input event. */
const setDial = (progress) =>
  evaluate(`(() => {
    const input = document.querySelector('.dial__track')
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(input, String(Math.round(${progress} * 1000)))
    input.dispatchEvent(new Event('input', { bubbles: true }))
    return document.querySelector('.dial__clock').textContent + ' | ' + document.querySelector('.dial__where').textContent
  })()`)

const setSeason = (season) =>
  evaluate(`(() => { document.querySelector('input[name=season][value=${season}]').click(); return true })()`)

const dialText = () =>
  evaluate(`document.querySelector('.dial__clock').textContent + ' | ' + document.querySelector('.dial__where').textContent + ' | ' + document.querySelector('.dial__ends').textContent`)

const scrollToSelector = async (selector) => {
  await evaluate(`document.querySelector('${selector}').scrollIntoView({ behavior: 'instant', block: 'start' })`)
  await sleep(1300)
}

function frames(ms) {
  return evaluate(`new Promise((resolve) => {
    const deltas = []
    let last = performance.now()
    const start = last
    function tick(now) {
      deltas.push(now - last)
      last = now
      if (now - start < ${ms}) requestAnimationFrame(tick)
      else {
        const sorted = deltas.slice(1).sort((a, b) => a - b)
        const mean = sorted.reduce((sum, d) => sum + d, 0) / sorted.length
        resolve({
          frames: sorted.length,
          fps: +(1000 / mean).toFixed(1),
          meanMs: +mean.toFixed(2),
          p95Ms: +sorted[Math.floor(sorted.length * 0.95)].toFixed(2),
          maxMs: +sorted[sorted.length - 1].toFixed(2),
          over20ms: sorted.filter((d) => d > 20).length,
        })
      }
    }
    requestAnimationFrame(tick)
  })`)
}

const pageFacts = () =>
  evaluate(`(() => {
    const canvas = document.querySelector('canvas')
    const gl = document.createElement('canvas').getContext('webgl2')
    const info = gl && gl.getExtension('WEBGL_debug_renderer_info')
    const root = document.documentElement
    const h1 = document.querySelector('h1')
    const resources = performance.getEntriesByType('resource')
    const kb = (filter) => Math.round(resources.filter(filter).reduce((sum, r) => sum + r.transferSize, 0) / 1024)
    return {
      viewport: innerWidth + 'x' + innerHeight + ' @' + devicePixelRatio,
      canvas: canvas ? canvas.width + 'x' + canvas.height : 'none',
      gpu: info ? gl.getParameter(info.UNMASKED_RENDERER_WEBGL) : 'unknown',
      status: document.querySelector('.hero__stage').dataset.status,
      sidewaysScroll: root.scrollWidth > root.clientWidth,
      pageHeight: root.scrollHeight,
      h1Font: getComputedStyle(h1).fontFamily.split(',')[0],
      h1Lines: Math.round(h1.getBoundingClientRect().height / parseFloat(getComputedStyle(h1).lineHeight)),
      fontsLoaded: [...document.fonts].filter((f) => f.status === 'loaded').map((f) => f.family).filter((v, i, a) => a.indexOf(v) === i),
      transferKb: { all: kb(() => true), scripts: kb((r) => r.name.endsWith('.js')), images: kb((r) => /\\.(webp|png|jpg)$/.test(r.name)), model: kb((r) => r.name.endsWith('.glb')) },
      requests: resources.length,
    }
  })()`)

await send('Page.enable')
await send('Runtime.enable')
await send('Log.enable')

const report = {}
try {
  if (scenario === 'look') {
    await viewport(1440, 900)
    await open()
    report.facts = await pageFacts()
    report.morning = await setDial(0.12)
    await sleep(500)
    await shot('d-hero-morning')
    report.noon = await setDial(0.5)
    await sleep(500)
    await shot('d-hero-noon')
    report.evening = await setDial(0.9)
    await sleep(500)
    await shot('d-hero-evening')
    await scrollToSelector('#homes')
    await shot('d-homes')
    await scrollToSelector('.home:nth-child(3)')
    await shot('d-homes-2')
    await scrollToSelector('#light')
    await shot('d-light')
    await scrollToSelector('#questions')
    await shot('d-questions')
    await evaluate('window.scrollTo(0, document.documentElement.scrollHeight)')
    await sleep(1300)
    await shot('d-end')
  } else if (scenario === 'match') {
    // The model alone, at the size and camera of the Blender stills, at their two hours.
    await viewport(1120, 900)
    await open('?match&hour=8.4', 900)
    report.canvasAm = (await pageFacts()).canvas
    await shot('match-am')
    await open('?match&hour=17.2', 900)
    await shot('match-pm')
  } else if (scenario === 'phone') {
    await viewport(390, 844, 3, true)
    await open()
    report.facts = await pageFacts()
    report.morning = await setDial(0.15)
    await sleep(500)
    await shot('p-hero')
    await scrollToSelector('#homes')
    await shot('p-homes')
    await scrollToSelector('#light')
    await shot('p-light')
    await evaluate('window.scrollTo(0, document.documentElement.scrollHeight)')
    await sleep(1300)
    await shot('p-end')
    report.sidewaysAfterScroll = await evaluate('document.documentElement.scrollWidth > document.documentElement.clientWidth')
  } else if (scenario === 'dial') {
    await viewport(1440, 900)
    await open()
    report.start = await dialText()
    await sleep(2000)
    report.afterTwoSeconds = await dialText()
    report.scrubbed = await setDial(0.3)
    await sleep(1500)
    report.staysAfterScrub = await dialText()
    await setSeason('winter')
    await sleep(400)
    report.winter = await dialText()
    await shot('d-winter')
    await setSeason('summer')
    await sleep(400)
    report.summer = await dialText()
    await shot('d-summer')
    // Keyboard: focus the dial and press the right arrow five times.
    await evaluate(`document.querySelector('.dial__track').focus()`)
    for (let i = 0; i < 5; i++) {
      await send('Input.dispatchKeyEvent', { type: 'keyDown', key: 'ArrowRight', code: 'ArrowRight', windowsVirtualKeyCode: 39 })
      await send('Input.dispatchKeyEvent', { type: 'keyUp', key: 'ArrowRight', code: 'ArrowRight', windowsVirtualKeyCode: 39 })
    }
    report.afterArrows = await evaluate(`document.querySelector('.dial__track').value + ' | ' + document.querySelector('.dial__track').getAttribute('aria-valuetext')`)
    await evaluate(`document.querySelector('.dial__play').click()`)
    await sleep(1500)
    report.playingAgain = await dialText()
    // A home card: switch to its evening hour.
    await scrollToSelector('#homes')
    report.homeBefore = await evaluate(`document.querySelector('.home__line').textContent`)
    await evaluate(`document.querySelectorAll('.home .hours button')[1].click()`)
    await sleep(700)
    report.homeAfter = await evaluate(`document.querySelector('.home__line').textContent`)
    await shot('d-home-evening')
  } else if (scenario === 'perf') {
    await viewport(1440, 900)
    await open()
    report.facts = await pageFacts()
    report.heroPlaying = await frames(4000)
    await send('Emulation.setCPUThrottlingRate', { rate: 4 })
    await sleep(400)
    report.heroPlayingCpu4x = await frames(4000)
    await send('Emulation.setCPUThrottlingRate', { rate: 1 })
    await viewport(390, 844, 3, true)
    await open()
    report.phoneFacts = await pageFacts()
    await send('Emulation.setCPUThrottlingRate', { rate: 4 })
    await sleep(400)
    report.phonePlayingCpu4x = await frames(4000)
  } else if (scenario === 'reduced') {
    await viewport(1440, 900)
    await send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] })
    await open()
    report.start = await dialText()
    await sleep(2000)
    report.afterTwoSeconds = await dialText()
    await shot('r-start')
    report.scrubbed = await setDial(0.85)
    await sleep(400)
    await shot('r-evening')
    report.hidden = await evaluate(`[...document.querySelectorAll('.reveal')].filter((el) => getComputedStyle(el).opacity !== '1').length`)
  } else if (scenario === 'fallback') {
    await viewport(1440, 900)
    await open('', 1200)
    await shot('fallback')
    report.fallback = await evaluate(`({ status: document.querySelector('.hero__stage').dataset.status, where: document.querySelector('.dial__where').textContent, dialDisabled: document.querySelector('.dial__track').disabled, canvases: document.querySelectorAll('canvas').length, homes: document.querySelectorAll('.home').length })`)
  } else {
    throw new Error(`unknown scenario ${scenario}`)
  }
} finally {
  report.console = consoleLines
  console.log(JSON.stringify(report, null, 1))
  socket.close()
  chrome.kill()
  await sleep(300)
  try {
    rmSync(profile, { recursive: true, force: true })
  } catch {
    // The profile folder can stay locked for a moment after Chrome exits; it lives in the temp folder.
  }
}
