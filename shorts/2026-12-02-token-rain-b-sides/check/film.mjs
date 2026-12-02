// Drives the page's ?capture mode in headless Chrome and writes what it returns into captures/.
// usage: node check/film.mjs <command> [args]      (the dev server must be running: pnpm dev --port 4330)
//   sheet  <slug|all> [t ...]   contact sheet of one card at the given loop times (default: 12 spread over the loop)
//   strip  <slug> <from> <to>   contact sheet of every 60th of a second between two times
//   still  <slug> <t>           one full-size PNG
//   seam   [slug|all]           does the last frame meet the first?
//   record <slug|all|reel>      H.264 file per card, or one file with every card back to back
//   facts                       cards, GPU, console
//   verify [t]                  opens each recorded file in Chrome: size, length, and one decoded frame at t (default 3.5)
//   live [WxH@dpr]             the viewer page itself: console, overflow, frame times on first load and on reload, a screenshot
// env: BASE=http://localhost:4330/  SCALE=1.5  SS=2  FPS=60  MBPS=14  THROTTLE=4 (live only: slows the page's CPU that many times)  REDUCED=1 (live only: the visitor prefers reduced motion)
import { spawn } from 'node:child_process'
import { mkdirSync, mkdtempSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

const [command, ...rest] = process.argv.slice(2)
const COMMANDS = ['sheet', 'strip', 'still', 'seam', 'record', 'facts', 'verify', 'live']
if (!COMMANDS.includes(command)) {
  console.error(`film: unknown command "${command ?? ''}". One of: ${COMMANDS.join(', ')}`)
  process.exit(1)
}

const here = dirname(fileURLToPath(import.meta.url))
const out = resolve(here, '..', 'captures')
const BASE = process.env.BASE ?? 'http://localhost:4330/'
const SCALE = Number(process.env.SCALE ?? 1.5)
const SS = Number(process.env.SS ?? 2)
const FPS = Number(process.env.FPS ?? 60)
const MBPS = Number(process.env.MBPS ?? 14)
for (const [name, value] of Object.entries({ SCALE, SS, FPS, MBPS })) {
  if (!Number.isFinite(value) || value <= 0) {
    console.error(`film: ${name} must be a positive number`)
    process.exit(1)
  }
}

const CHROME = 'C:/Program Files/Google/Chrome/Application/chrome.exe'
const PORT = 9300 + Math.floor(Math.random() * 400)
const sleep = (ms) => new Promise((done) => setTimeout(done, ms))

const profile = mkdtempSync(join(tmpdir(), 'cdp-profile-'))
const chrome = spawn(
  CHROME,
  ['--headless=new', `--remote-debugging-port=${PORT}`, `--user-data-dir=${profile}`, '--disable-extensions', '--no-first-run', '--window-size=900,900', 'about:blank'],
  { stdio: 'ignore' },
)

async function pageTarget() {
  for (let attempt = 0; attempt < 80; attempt++) {
    try {
      const list = await (await fetch(`http://127.0.0.1:${PORT}/json/list`)).json()
      const page = list.find((entry) => entry.type === 'page')
      if (page) return page.webSocketDebuggerUrl
    } catch {
      // Chrome is still starting; ask again shortly.
    }
    await sleep(150)
  }
  throw new Error('Chrome did not open a debugging port')
}

const consoleLines = []
let socket
let nextId = 0
const pending = new Map()

function send(method, params = {}) {
  const id = ++nextId
  return new Promise((done, fail) => {
    pending.set(id, { done, fail, method })
    socket.send(JSON.stringify({ id, method, params }))
  })
}

async function evaluate(expression) {
  const result = await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true })
  if (result.exceptionDetails) throw new Error(`in the page: ${result.exceptionDetails.exception?.description ?? result.exceptionDetails.text}`)
  return result.result.value
}

function save(folder, name, base64) {
  const dir = join(out, folder)
  mkdirSync(dir, { recursive: true })
  const file = join(dir, name)
  writeFileSync(file, Buffer.from(base64, 'base64'))
  return file
}

const dataUrlBody = (dataUrl) => dataUrl.slice(dataUrl.indexOf(',') + 1)
const spread = (count) => Array.from({ length: count }, (_, i) => Number(((i * 5) / count + 0.05).toFixed(3)))

function times(values) {
  return values.map((value) => {
    const t = Number(value)
    if (!Number.isFinite(t) || t < 0 || t >= 5) throw new Error(`a loop time must be in [0, 5), got "${value}"`)
    return t
  })
}

async function run() {
  socket = new WebSocket(await pageTarget())
  await new Promise((done, fail) => {
    socket.addEventListener('open', done, { once: true })
    socket.addEventListener('error', fail, { once: true })
  })
  socket.addEventListener('message', (event) => {
    const message = JSON.parse(event.data)
    if (message.id !== undefined) {
      const waiter = pending.get(message.id)
      pending.delete(message.id)
      if (message.error) waiter.fail(new Error(`${waiter.method}: ${message.error.message}`))
      else waiter.done(message.result)
    } else if (message.method === 'Runtime.consoleAPICalled') {
      const line = message.params.args.map((arg) => arg.value ?? arg.description ?? '').join(' ')
      if (!/\[vite\]|React DevTools/.test(line)) consoleLines.push(`${message.params.type}: ${line.slice(0, 400)}`)
    } else if (message.method === 'Runtime.exceptionThrown') {
      const details = message.params.exceptionDetails
      consoleLines.push(`exception: ${details.exception?.description ?? details.text}`.slice(0, 600))
    }
  })
  await send('Runtime.enable')
  await send('Page.enable')
  if (command === 'verify') return verify()
  if (command === 'live') return live()
  await send('Page.navigate', { url: `${BASE}?capture&scale=${SCALE}&ss=${SS}` })

  let ready = false
  for (let attempt = 0; attempt < 400 && !ready; attempt++) {
    const state = await evaluate(`window.__filmError ? 'error:' + window.__filmError : window.__film ? 'ready' : 'wait'`).catch(() => 'wait')
    if (state.startsWith('error:')) throw new Error(`the page failed to start: ${state.slice(6)}`)
    ready = state === 'ready'
    if (!ready) await sleep(50)
  }
  if (!ready) throw new Error(`the page at ${BASE} did not start its capture mode; is the dev server running?`)

  const cards = await evaluate('window.__film.cards')
  const pick = (name) => {
    if (name === 'all' || name === undefined) return cards
    if (!cards.includes(name)) throw new Error(`no card "${name}". Cards: ${cards.join(', ')}`)
    return [name]
  }
  const number = (slug) => String(cards.indexOf(slug) + 1).padStart(2, '0')

  if (command === 'facts') {
    const gpu = await evaluate(`(() => { const gl = document.createElement('canvas').getContext('webgl2'); const info = gl.getExtension('WEBGL_debug_renderer_info'); return info ? gl.getParameter(info.UNMASKED_RENDERER_WEBGL) : 'unknown' })()`)
    console.log(JSON.stringify({ cards, gpu }, null, 2))
  } else if (command === 'sheet') {
    const [name, ...given] = rest
    const at = given.length ? times(given) : spread(12)
    for (const slug of pick(name)) {
      const url = await evaluate(`window.__film.sheet(${JSON.stringify(slug)}, ${JSON.stringify(at)}, 6, 300)`)
      console.log(save('sheets', `${number(slug)}-${slug}.jpg`, dataUrlBody(url)))
    }
  } else if (command === 'strip') {
    const [slug, from, to] = rest
    const [a, b] = times([from, to])
    const at = []
    for (let t = a; t <= b + 1e-9; t += 1 / 60) at.push(Number(t.toFixed(4)))
    pick(slug)
    const url = await evaluate(`window.__film.sheet(${JSON.stringify(slug)}, ${JSON.stringify(at)}, 8, 225)`)
    console.log(save('sheets', `${number(slug)}-${slug}-strip-${a}-${b}.jpg`, dataUrlBody(url)))
  } else if (command === 'still') {
    const [slug, value] = rest
    const [t] = times([value])
    pick(slug)
    const url = await evaluate(`window.__film.still(${JSON.stringify(slug)}, ${t})`)
    console.log(save('stills', `${number(slug)}-${slug}-${t}.png`, dataUrlBody(url)))
  } else if (command === 'seam') {
    for (const slug of pick(rest[0])) {
      const report = await evaluate(`window.__film.seam(${JSON.stringify(slug)}, ${FPS})`)
      console.log(`${slug.padEnd(12)} seam ${report.seam.toFixed(3)}  mid-loop step ${report.step.toFixed(3)}`)
    }
  } else if (command === 'record') {
    const reel = rest[0] === 'reel'
    const jobs = reel ? [{ slugs: cards, file: 'token-rain-b-sides.mp4' }] : pick(rest[0]).map((slug) => ({ slugs: [slug], file: `${number(slug)}-${slug}.mp4` }))
    for (const job of jobs) {
      const info = await evaluate(`window.__film.record(${JSON.stringify(job.slugs)}, ${FPS}, ${MBPS})`)
      const count = await evaluate('window.__film.chunkCount()')
      const parts = []
      for (let i = 0; i < count; i++) parts.push(Buffer.from(await evaluate(`window.__film.chunk(${i})`), 'base64'))
      mkdirSync(out, { recursive: true })
      const file = join(out, job.file)
      writeFileSync(file, Buffer.concat(parts))
      console.log(`${file}  ${info.width}x${info.height}  ${info.frames} frames at ${FPS} fps  ${info.codec}  ${(info.bytes / 1e6).toFixed(2)} MB`)
    }
  }
}

/** Plays back what was recorded, in Chrome's own decoder, without the page that made it. */
async function verify() {
  const [at = 3.5] = times(rest.slice(0, 1))
  const files = readdirSync(out).filter((name) => name.endsWith('.mp4')).sort()
  if (!files.length) throw new Error(`no .mp4 files in ${out}; run "record" first`)
  await send('Emulation.setDeviceMetricsOverride', { width: 720, height: 1080, deviceScaleFactor: 1, mobile: false })
  for (const name of files) {
    await send('Page.navigate', { url: pathToFileURL(join(out, name)).href })
    let facts = null
    for (let attempt = 0; attempt < 100 && !facts; attempt++) {
      await sleep(60)
      facts = await evaluate(`(() => { const v = document.querySelector('video'); return v && v.readyState >= 1 ? { duration: v.duration, width: v.videoWidth, height: v.videoHeight } : null })()`).catch(() => null)
    }
    if (!facts) throw new Error(`${name} did not load as a video`)
    const seekTo = Math.min(at, facts.duration - 0.05)
    await evaluate(`new Promise((done) => { const v = document.querySelector('video'); v.pause(); v.controls = false; v.addEventListener('seeked', () => setTimeout(done, 80), { once: true }); v.currentTime = ${seekTo} })`)
    const { data } = await send('Page.captureScreenshot', { format: 'jpeg', quality: 88 })
    save('verify', name.replace(/\.mp4$/, '.jpg'), data)
    console.log(`${name.padEnd(28)} ${facts.width}x${facts.height}  ${facts.duration.toFixed(3)} s  ${(statSync(join(out, name)).size / 1e6).toFixed(2)} MB`)
  }
}

/** The viewer as a visitor gets it. A fresh Chrome compiles its GPU programs during the first load, so frames are timed twice. */
async function live() {
  const view = /^(\d+)x(\d+)@([\d.]+)$/.exec(rest[0] ?? '1400x900@1')
  if (!view) throw new Error('live: the viewport must look like 1400x900@1')
  const [width, height, dpr] = [Number(view[1]), Number(view[2]), Number(view[3])]
  await send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: dpr, mobile: width < 600 })
  const throttle = Number(process.env.THROTTLE ?? 1)
  if (!Number.isFinite(throttle) || throttle < 1) throw new Error('live: THROTTLE must be a number of 1 or more')
  if (throttle > 1) await send('Emulation.setCPUThrottlingRate', { rate: throttle })
  const reduced = process.env.REDUCED === '1'
  if (reduced) await send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] })
  const timeFrames = `new Promise((done) => { const gaps = []; let last = 0; const end = performance.now() + 4000; const tick = (now) => { if (last) gaps.push(now - last); last = now; if (now < end) requestAnimationFrame(tick); else { gaps.sort((a, b) => a - b); done({ frames: gaps.length, median: gaps[Math.floor(gaps.length / 2)], p95: gaps[Math.floor(gaps.length * 0.95)], worst: gaps[gaps.length - 1], over25: gaps.filter((gap) => gap > 25).length }) } }; requestAnimationFrame(tick) })`
  const report = { cpuThrottle: throttle }
  for (const pass of ['firstLoad', 'reload']) {
    await send('Page.navigate', { url: BASE })
    for (let attempt = 0; attempt < 200; attempt++) {
      if (await evaluate(`!!document.querySelector('.stage canvas')`).catch(() => false)) break
      await sleep(50)
    }
    report[pass] = await evaluate(timeFrames)
  }
  report.layout = await evaluate(`(() => { const c = document.querySelector('.stage canvas'); const r = c.getBoundingClientRect(); const d = document.documentElement; return { canvas: c.width + 'x' + c.height, shown: Math.round(r.width) + 'x' + Math.round(r.height), overflowX: d.scrollWidth - d.clientWidth, overflowY: d.scrollHeight - d.clientHeight, buttons: document.querySelectorAll('.cards button').length } })()`)
  // Is a frame drawn, and does it hold still? Two readings of the poster, half a second apart.
  const reading = `(() => { const c = document.querySelector('.stage canvas'); const d = c.getContext('2d').getImageData(0, Math.floor(c.height * 0.55), c.width, 1).data; let sum = 0; const seen = new Set(); for (let i = 0; i < d.length; i += 4) { sum += d[i] * 3 + d[i + 1] * 5 + d[i + 2] * 7; seen.add((d[i] << 16) | (d[i + 1] << 8) | d[i + 2]) } return { sum, colours: seen.size } })()`
  const before = await evaluate(reading)
  await sleep(500)
  const after = await evaluate(reading)
  report.poster = { reducedMotion: reduced, coloursAcrossTheMiddle: before.colours, changedInHalfASecond: before.sum !== after.sum }
  const { data } = await send('Page.captureScreenshot', { format: 'png' })
  report.screenshot = save('live', `viewer-${width}x${height}${reduced ? '-reduced' : ''}.png`, data)
  console.log(JSON.stringify(report, null, 2))
}

let failed = false
try {
  await run()
  // Every command reports the page's console, so an error cannot hide behind a result that looks fine.
  console.log(consoleLines.length ? `page console:\n  ${consoleLines.join('\n  ')}` : 'page console: clean')
} catch (error) {
  failed = true
  console.error(`film: ${error instanceof Error ? error.message : error}`)
  if (consoleLines.length) console.error(`page console:\n  ${consoleLines.join('\n  ')}`)
} finally {
  socket?.close()
  chrome.kill()
  await sleep(300)
  try {
    rmSync(profile, { recursive: true, force: true })
  } catch {
    // Chrome can hold the profile folder for a moment after exit; a leftover temp folder is harmless.
  }
}
process.exit(failed ? 1 : 0)
