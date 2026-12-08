// Drives the short in headless Chrome over the DevTools protocol: screenshots at chosen moments,
// clicks and keys, console and exception capture, layout checks and frame timing.
// usage: node cdp.mjs <outDir> <baseUrl> <scenario>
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

async function open(query, settle = 600) {
  await send('Page.navigate', { url: baseUrl + query })
  for (let attempt = 0; attempt < 80; attempt++) {
    if (await evaluate('document.readyState === "complete" && !!document.querySelector("canvas")')) break
    await sleep(100)
  }
  await sleep(settle)
}

const clickTab = (index) => evaluate(`document.querySelectorAll('[role=tab]')[${index}].click()`)
const selected = () =>
  evaluate(`[...document.querySelectorAll('[role=tab]')].findIndex((tab) => tab.getAttribute('aria-selected') === 'true')`)

async function key(name, code) {
  await send('Input.dispatchKeyEvent', { type: 'keyDown', key: name, code: name, windowsVirtualKeyCode: code })
  await send('Input.dispatchKeyEvent', { type: 'keyUp', key: name, code: name, windowsVirtualKeyCode: code })
}

/** Frame times over `ms` of real time, measured in the page with requestAnimationFrame. */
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
    return {
      viewport: innerWidth + 'x' + innerHeight + ' @' + devicePixelRatio,
      canvas: canvas ? canvas.width + 'x' + canvas.height : 'none',
      gpu: info ? gl.getParameter(info.UNMASKED_RENDERER_WEBGL) : 'unknown',
      sidewaysScroll: root.scrollWidth > root.clientWidth,
      pageScroll: root.scrollHeight > root.clientHeight,
      h1Font: getComputedStyle(h1).fontFamily.split(',')[0],
      fontsLoaded: [...document.fonts].filter((f) => f.status === 'loaded').map((f) => f.family).filter((v, i, a) => a.indexOf(v) === i),
      h1Lines: Math.round(h1.getBoundingClientRect().height / parseFloat(getComputedStyle(h1).lineHeight)),
      coarse: matchMedia('(pointer: coarse)').matches,
    }
  })()`)

await send('Page.enable')
await send('Runtime.enable')
await send('Log.enable')

const report = {}
try {
  if (scenario === 'motion') {
    await viewport(1440, 900)
    await open('', 250)
    await shot('m-intro-1')
    await sleep(500)
    await shot('m-intro-2')
    await sleep(2400)
    await shot('m-rest-0')
    report.facts = await pageFacts()
    await clickTab(1)
    await sleep(520)
    await shot('m-0to1-a')
    await sleep(450)
    await shot('m-0to1-b')
    await sleep(1900)
    await shot('m-rest-1')
    await clickTab(2)
    await sleep(560)
    await shot('m-1to2-a')
    await sleep(500)
    await shot('m-1to2-b')
    await sleep(1900)
    await shot('m-rest-2')
    // Interrupt a move halfway with another choice.
    await clickTab(0)
    await sleep(420)
    await clickTab(1)
    await sleep(380)
    await shot('m-interrupt')
    await sleep(2400)
    await shot('m-after-interrupt')
    report.selectedAfterInterrupt = await selected()
  } else if (scenario === 'perf') {
    await viewport(1440, 900)
    await open('', 3200)
    report.facts = await pageFacts()
    report.idle = await frames(4000)
    await clickTab(1)
    report.transition = await frames(2200)
    await send('Emulation.setCPUThrottlingRate', { rate: 4 })
    await sleep(500)
    report.idleCpu4x = await frames(4000)
    await clickTab(2)
    report.transitionCpu4x = await frames(2200)
    await send('Emulation.setCPUThrottlingRate', { rate: 1 })
    await viewport(390, 844, 3, true)
    await open('', 3200)
    report.phoneFacts = await pageFacts()
    await send('Emulation.setCPUThrottlingRate', { rate: 4 })
    await sleep(500)
    report.phoneIdleCpu4x = await frames(4000)
    await clickTab(1)
    report.phoneTransitionCpu4x = await frames(2200)
    report.phoneCanvasAfter = (await pageFacts()).canvas
  } else if (scenario === 'uncapped') {
    // Run with CHROME_FLAGS="--disable-gpu-vsync --disable-frame-rate-limit" so frames are not held to 60.
    await viewport(390, 844, 3, true)
    await open('', 3400)
    report.phoneCanvas = (await pageFacts()).canvas
    report.phoneIdle = await frames(3000)
    await clickTab(1)
    report.phoneTransition = await frames(2200)
    report.phoneCanvasAfter = (await pageFacts()).canvas
    await viewport(1440, 900, 1, false)
    await open('', 3400)
    report.desktopCanvas = (await pageFacts()).canvas
    report.desktopIdle = await frames(3000)
    await clickTab(1)
    report.desktopTransition = await frames(2200)
    await viewport(1920, 1080, 2, false)
    await open('', 3400)
    report.largeCanvas = (await pageFacts()).canvas
    report.largeIdle = await frames(3000)
    await open('?post=0', 3400)
    report.largeIdleNoBloom = await frames(3000)
  } else if (scenario === 'tour') {
    // Untouched, the products take turns. After one click they stay where the visitor put them.
    await viewport(1440, 900)
    await open('', 1000)
    const first = await selected()
    await sleep(7600)
    const second = await selected()
    await sleep(7200)
    const third = await selected()
    await clickTab(0)
    await sleep(8400)
    report.tour = { first, second, third, afterClickAndWait: await selected() }
    report.heldFill = await evaluate(`getComputedStyle(document.querySelector('.tab__fill')).animationName`)
  } else if (scenario === 'fallback') {
    // Run with CHROME_FLAGS="--disable-3d-apis" so WebGL cannot start.
    await viewport(1440, 900)
    await open('', 1200)
    await shot('fallback')
    report.fallback = await evaluate(`({
      heroClass: document.querySelector('.hero').className,
      credit: document.querySelector('.credit').textContent,
      canvases: document.querySelectorAll('canvas').length,
      tabs: document.querySelectorAll('[role=tab]').length,
    })`)
    await clickTab(2)
    await sleep(300)
    report.fallbackSelectedAfterClick = await selected()
  } else if (scenario === 'phone') {
    await viewport(390, 844, 3, true)
    for (const state of [0, 1, 2]) {
      await open(`?still&state=${state}`, 900)
      await shot(`p-still-${state}`)
    }
    report.facts = await pageFacts()
    await open('', 3000)
    await shot('p-live-0')
    await clickTab(2)
    await sleep(600)
    await shot('p-live-0to2')
    await sleep(2200)
    await shot('p-live-2')
  } else if (scenario === 'behaviour') {
    await viewport(1440, 900)
    await open('', 2600)
    // Keyboard: focus the open tab, arrow down twice, then Home.
    await evaluate(`document.querySelector('[role=tab][aria-selected=true]').focus()`)
    await key('ArrowDown', 40)
    await sleep(150)
    report.afterArrowDown = { selected: await selected(), focused: await evaluate('document.activeElement.id') }
    await key('ArrowDown', 40)
    await key('ArrowDown', 40)
    await sleep(150)
    report.afterWrap = { selected: await selected(), focused: await evaluate('document.activeElement.id') }
    await key('End', 35)
    await sleep(150)
    report.afterEnd = { selected: await selected(), focused: await evaluate('document.activeElement.id') }
    await key('Home', 36)
    await sleep(150)
    report.afterHome = { selected: await selected(), focused: await evaluate('document.activeElement.id') }
    await key('ArrowUp', 38)
    await sleep(150)
    report.afterArrowUp = { selected: await selected(), focused: await evaluate('document.activeElement.id') }
    // The visitor has now chosen with the keyboard, so the products must stay put from here on.
    await evaluate('document.activeElement.blur()')
    const before = await selected()
    await sleep(8200)
    report.staysAfterKeys = { before, after: await selected() }
    // Resize: the picture should refit with no reload.
    await viewport(1024, 700)
    await sleep(700)
    await shot('b-resize-1024')
    report.resize1024 = await pageFacts()
    await viewport(1920, 1080)
    await sleep(700)
    await shot('b-resize-1920')
    // Reduced motion: one still frame, and a choice jumps straight to the new formation.
    await viewport(1440, 900)
    await send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] })
    await open('', 900)
    await shot('b-reduced-0')
    await clickTab(1)
    await sleep(400)
    await shot('b-reduced-1')
    report.reducedSelected = await selected()
    report.reducedFillAnimation = await evaluate(`getComputedStyle(document.querySelector('.tab__fill')).animationName`)
    await sleep(8000)
    report.reducedStaysPut = await selected()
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
