// Drives the Lustre Pay page in headless Chrome. The screens are real HTML, so a recording is made by
// stopping the page's clock, asking for one instant at a time, and photographing the page.
// usage: node check/film.mjs <command> [args]      (the dev server must be running: pnpm dev --port 4331)
//   shots  <tour|sheet> t ...   one PNG per time, for review
//   record <tour|sheet>         an H.264 file of one full loop (tour: 1080x1620, sheet: 1600x1200)
//   seam   <tour|sheet>         does the last frame meet the first?
//   verify                      opens each recorded file in Chrome: size, length, one decoded frame
//   live   [WxH@dpr]            the app itself: console, overflow, frame times, and a walk through all three outcomes
//   cost   [WxH@dpr]            how busy the page's main thread is at rest and while it rains (THROTTLE applies)
// env: BASE=http://localhost:4331/  FPS=60  MBPS=12  THROTTLE=4 (live: slows the CPU)  REDUCED=1 (live: reduced motion)
import { spawn } from 'node:child_process'
import { mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

const [command, ...rest] = process.argv.slice(2)
const COMMANDS = ['shots', 'record', 'seam', 'verify', 'live', 'cost']
if (!COMMANDS.includes(command)) {
  console.error(`film: unknown command "${command ?? ''}". One of: ${COMMANDS.join(', ')}`)
  process.exit(1)
}

const here = dirname(fileURLToPath(import.meta.url))
const out = resolve(here, '..', 'captures')
const BASE = process.env.BASE ?? 'http://localhost:4331/'
const FPS = Number(process.env.FPS ?? 60)
const MBPS = Number(process.env.MBPS ?? 12)
for (const [name, value] of Object.entries({ FPS, MBPS })) {
  if (!Number.isFinite(value) || value <= 0) {
    console.error(`film: ${name} must be a positive number`)
    process.exit(1)
  }
}
// CSS size of the page for each film; photographed at twice that.
const FILMS = { tour: { width: 540, height: 810, file: 'lustre-pay-flow.mp4' }, sheet: { width: 800, height: 600, file: 'lustre-pay-states.mp4' } }

const CHROME = 'C:/Program Files/Google/Chrome/Application/chrome.exe'
const PORT = 9300 + Math.floor(Math.random() * 400)
const sleep = (ms) => new Promise((done) => setTimeout(done, ms))

const profile = mkdtempSync(join(tmpdir(), 'cdp-profile-'))
const chrome = spawn(CHROME, ['--headless=new', `--remote-debugging-port=${PORT}`, `--user-data-dir=${profile}`, '--disable-extensions', '--no-first-run', '--hide-scrollbars', '--window-size=1200,1000', 'about:blank'], {
  stdio: 'ignore',
})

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

function film(name) {
  if (!Object.hasOwn(FILMS, name)) throw new Error(`the film must be "tour" or "sheet", got "${name ?? ''}"`)
  return { name, ...FILMS[name] }
}

/** Open one of the film pages with its clock stopped, fonts loaded, at the film's size. */
async function openFilm(spec) {
  await send('Emulation.setDeviceMetricsOverride', { width: spec.width, height: spec.height, deviceScaleFactor: 2, mobile: false })
  await send('Page.navigate', { url: `${BASE}?film=${spec.name}` })
  let length = 0
  for (let attempt = 0; attempt < 400 && !length; attempt++) {
    await sleep(50)
    length = await evaluate(`window.__flow && document.querySelector('.screen canvas') ? window.__flow.length : 0`).catch(() => 0)
  }
  if (!length) throw new Error(`the page at ${BASE} did not start its film mode; is the dev server running?`)
  await evaluate(`document.fonts.ready.then(() => document.fonts.load('600 16px "Outfit Variable"'))`)
  return length
}

/** Show one instant and photograph it once the browser has drawn it. */
async function frameAt(t, format = 'png') {
  await evaluate(`new Promise((done) => { window.__flow.seek(${t}); requestAnimationFrame(() => requestAnimationFrame(done)) })`)
  const { data } = await send('Page.captureScreenshot', format === 'png' ? { format: 'png' } : { format: 'jpeg', quality: 96 })
  return data
}

/** The encoder lives in the page, where WebCodecs is. The muxer is read from node_modules and injected. */
async function startEncoder(width, height) {
  const muxer = readFileSync(resolve(here, '..', 'node_modules', 'mp4-muxer', 'build', 'mp4-muxer.js'), 'utf8')
  await evaluate(`${muxer}; window.Mp4Muxer = Mp4Muxer; 'ok'`)
  return evaluate(`(async () => {
    const base = { width: ${width}, height: ${height}, bitrate: ${MBPS * 1e6}, framerate: ${FPS}, avc: { format: 'avc' } }
    let codec = ''
    for (const candidate of ['avc1.640033', 'avc1.64002A', 'avc1.4D402A', 'avc1.42E02A']) {
      if ((await VideoEncoder.isConfigSupported({ ...base, codec: candidate })).supported) { codec = candidate; break }
    }
    if (!codec) throw new Error('this browser encodes no H.264 profile at ${width}x${height}')
    const target = new Mp4Muxer.ArrayBufferTarget()
    const mux = new Mp4Muxer.Muxer({ target, video: { codec: 'avc', width: ${width}, height: ${height}, frameRate: ${FPS} }, fastStart: 'in-memory' })
    const rec = { failure: null, frames: 0, bytes: null }
    const encoder = new VideoEncoder({ output: (chunk, meta) => mux.addVideoChunk(chunk, meta), error: (error) => { rec.failure = error } })
    encoder.configure({ ...base, codec, latencyMode: 'quality' })
    rec.push = async (base64) => {
      const bitmap = await createImageBitmap(await (await fetch('data:image/jpeg;base64,' + base64)).blob())
      const frame = new VideoFrame(bitmap, { timestamp: Math.round(rec.frames * 1e6 / ${FPS}), duration: Math.round(1e6 / ${FPS}) })
      encoder.encode(frame, { keyFrame: rec.frames % ${FPS * 2} === 0 })
      frame.close(); bitmap.close(); rec.frames++
      if (rec.failure) throw rec.failure
      return rec.frames
    }
    rec.finish = async () => { await encoder.flush(); if (rec.failure) throw rec.failure; encoder.close(); mux.finalize(); rec.bytes = new Uint8Array(target.buffer); return rec.bytes.byteLength }
    rec.chunk = (index) => { const slice = rec.bytes.subarray(index * 262144, (index + 1) * 262144); let text = ''; for (let i = 0; i < slice.length; i += 32768) text += String.fromCharCode(...slice.subarray(i, i + 32768)); return btoa(text) }
    window.__rec = rec
    return codec
  })()`)
}

async function record() {
  const spec = film(rest[0])
  const length = await openFilm(spec)
  const codec = await startEncoder(spec.width * 2, spec.height * 2)
  const total = Math.round(length * FPS)
  for (let i = 0; i < total; i++) {
    const jpeg = await frameAt(i / FPS, 'jpeg')
    await evaluate(`window.__rec.push(${JSON.stringify(jpeg)})`)
    if (i % 120 === 0) console.log(`  frame ${i} of ${total}`)
  }
  const bytes = await evaluate('window.__rec.finish()')
  const parts = []
  for (let i = 0; i < Math.ceil(bytes / 262144); i++) parts.push(Buffer.from(await evaluate(`window.__rec.chunk(${i})`), 'base64'))
  mkdirSync(out, { recursive: true })
  const file = join(out, spec.file)
  writeFileSync(file, Buffer.concat(parts))
  console.log(`${file}  ${spec.width * 2}x${spec.height * 2}  ${total} frames at ${FPS} fps  ${codec}  ${(bytes / 1e6).toFixed(2)} MB`)
}

async function shots() {
  const spec = film(rest[0])
  const length = await openFilm(spec)
  const times = rest.slice(1).map(Number)
  if (!times.length || times.some((t) => !Number.isFinite(t) || t < 0 || t >= length)) throw new Error(`give loop times in [0, ${length})`)
  for (const t of times) console.log(save('shots', `${spec.name}-${t.toFixed(2)}.png`, await frameAt(t)))
}

async function seam() {
  const spec = film(rest[0])
  const length = await openFilm(spec)
  const difference = `(a, b) => Promise.all([a, b].map(async (data) => { const bitmap = await createImageBitmap(await (await fetch('data:image/png;base64,' + data)).blob()); const c = new OffscreenCanvas(360, Math.round(360 * bitmap.height / bitmap.width)); const g = c.getContext('2d'); g.drawImage(bitmap, 0, 0, c.width, c.height); return g.getImageData(0, 0, c.width, c.height).data })).then(([p, q]) => { let sum = 0; for (let i = 0; i < p.length; i += 4) sum += Math.abs(p[i] - q[i]) + Math.abs(p[i + 1] - q[i + 1]) + Math.abs(p[i + 2] - q[i + 2]); return sum / (p.length / 4 * 3) })`
  // A moment when it is raining, so the step is a fair measure of ordinary motion.
  const middle = Math.round(length * FPS * 0.2) / FPS
  const [last, first, midA, midB] = [await frameAt(length - 1 / FPS), await frameAt(0), await frameAt(middle), await frameAt(middle + 1 / FPS)]
  const seamChange = await evaluate(`(${difference})(${JSON.stringify(last)}, ${JSON.stringify(first)})`)
  const stepChange = await evaluate(`(${difference})(${JSON.stringify(midA)}, ${JSON.stringify(midB)})`)
  console.log(`${spec.name}: seam ${seamChange.toFixed(3)}  mid-loop step ${stepChange.toFixed(3)}  (mean pixel change, 0 to 255)`)
}

/** Plays back what was recorded, in Chrome's own decoder, without the page that made it. */
async function verify() {
  const files = readdirSync(out).filter((name) => name.endsWith('.mp4')).sort()
  if (!files.length) throw new Error(`no .mp4 files in ${out}; run "record" first`)
  for (const name of files) {
    await send('Emulation.setDeviceMetricsOverride', { width: 800, height: 800, deviceScaleFactor: 1, mobile: false })
    await send('Page.navigate', { url: pathToFileURL(join(out, name)).href })
    let facts = null
    for (let attempt = 0; attempt < 100 && !facts; attempt++) {
      await sleep(60)
      facts = await evaluate(`(() => { const v = document.querySelector('video'); return v && v.readyState >= 1 ? { duration: v.duration, width: v.videoWidth, height: v.videoHeight } : null })()`).catch(() => null)
    }
    if (!facts) throw new Error(`${name} did not load as a video`)
    await evaluate(`new Promise((done) => { const v = document.querySelector('video'); v.pause(); v.controls = false; v.addEventListener('seeked', () => setTimeout(done, 80), { once: true }); v.currentTime = ${(0.72).toFixed(2)} * v.duration })`)
    const { data } = await send('Page.captureScreenshot', { format: 'jpeg', quality: 88 })
    save('verify', name.replace('.mp4', '.jpg'), data)
    console.log(`${name.padEnd(26)} ${facts.width}x${facts.height}  ${facts.duration.toFixed(3)} s  ${(statSync(join(out, name)).size / 1e6).toFixed(2)} MB`)
  }
}

/** The app as a visitor gets it: layout, console, frame times twice, then every outcome pressed through. */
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
  const open = async () => {
    await send('Page.navigate', { url: BASE })
    for (let attempt = 0; attempt < 200; attempt++) {
      if (await evaluate(`!!document.querySelector('.screen canvas') && document.querySelector('.screen canvas').width > 2`).catch(() => false)) return
      await sleep(50)
    }
    throw new Error(`the app at ${BASE} did not start; is the dev server running?`)
  }
  const status = () => evaluate(`document.querySelector('[role="status"]').textContent.trim()`)
  const press = (label) => evaluate(`(() => { const b = [...document.querySelectorAll('.button')].find((b) => !b.inert && b.textContent.trim().startsWith(${JSON.stringify(label)})); if (!b) throw new Error('no reachable button "${label}"'); b.click(); return true })()`)
  const choose = (value) => evaluate(`(() => { const s = document.querySelector('#demo-outcome'); const set = Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, 'value').set; set.call(s, ${JSON.stringify(value)}); s.dispatchEvent(new Event('change', { bubbles: true })); return s.value })()`)
  const timeFrames = `new Promise((done) => { const gaps = []; let last = 0; const end = performance.now() + 4000; const tick = (now) => { if (last) gaps.push(now - last); last = now; if (now < end) requestAnimationFrame(tick); else { gaps.sort((a, b) => a - b); done({ frames: gaps.length, median: gaps[Math.floor(gaps.length / 2)], worst: gaps[gaps.length - 1], over25: gaps.filter((gap) => gap > 25).length }) } }; requestAnimationFrame(tick) })`

  const report = { viewport: `${width}x${height}@${dpr}`, cpuThrottle: throttle, reducedMotion: reduced }
  // Frames are timed while it rains, on a first load and again after a reload.
  for (const pass of ['firstLoad', 'reload']) {
    await open()
    await choose('offline')
    await press('Pay')
    report[pass] = await evaluate(timeFrames)
  }
  report.layout = await evaluate(`(() => { const d = document.documentElement; const s = document.querySelector('.screen').getBoundingClientRect(); const c = document.querySelector('.screen canvas'); return { overflowX: d.scrollWidth - d.clientWidth, overflowY: d.scrollHeight - d.clientHeight, screen: Math.round(s.width) + 'x' + Math.round(s.height), canvas: c.width + 'x' + c.height } })()`)

  // Walk the three outcomes and read what the screen says at each stop.
  const walk = {}
  await open()
  await choose('pays')
  await press('Pay')
  await sleep(600)
  walk.afterPay = await status()
  await sleep(2600)
  walk.pays = await status()
  await press('Done')
  await sleep(700)
  await choose('timeout')
  await press('Pay')
  await sleep(3300)
  walk.timeout = await status()
  await press('Try again')
  await sleep(3200)
  walk.afterRetry = await status()
  await press('Done')
  await sleep(700)
  await choose('offline')
  await press('Pay')
  await sleep(2000)
  walk.offline = await status()
  const { data: offlineShot } = await send('Page.captureScreenshot', { format: 'png' })
  save('live', `app-${width}x${height}${reduced ? '-reduced' : ''}-offline.png`, offlineShot)
  await sleep(4300)
  walk.backOnline = await status()
  const { data } = await send('Page.captureScreenshot', { format: 'png' })
  report.screenshot = save('live', `app-${width}x${height}${reduced ? '-reduced' : ''}-paid.png`, data)
  report.walk = walk
  console.log(JSON.stringify(report, null, 2))
}

/** Main-thread time the page spends per second of wall clock, with nothing happening and with rain falling. */
async function cost() {
  const view = /^(\d+)x(\d+)@([\d.]+)$/.exec(rest[0] ?? '1400x900@1')
  if (!view) throw new Error('cost: the viewport must look like 1400x900@1')
  const [width, height, dpr] = [Number(view[1]), Number(view[2]), Number(view[3])]
  await send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: dpr, mobile: width < 600 })
  const throttle = Number(process.env.THROTTLE ?? 1)
  if (!Number.isFinite(throttle) || throttle < 1) throw new Error('cost: THROTTLE must be a number of 1 or more')
  if (throttle > 1) await send('Emulation.setCPUThrottlingRate', { rate: throttle })
  await send('Performance.enable')
  await send('Page.navigate', { url: BASE })
  for (let attempt = 0; attempt < 200; attempt++) {
    if (await evaluate(`!!document.querySelector('.screen canvas') && document.querySelector('.screen canvas').width > 2`).catch(() => false)) break
    await sleep(50)
  }
  await sleep(1500)
  const read = async () => Object.fromEntries((await send('Performance.getMetrics')).metrics.map((metric) => [metric.name, metric.value]))
  const span = async (ms) => {
    const before = await read()
    const started = Date.now()
    await sleep(ms)
    const after = await read()
    const seconds = (Date.now() - started) / 1000
    const share = (name) => `${(((after[name] - before[name]) / seconds) * 100).toFixed(1)}%`
    return { mainThreadBusy: share('TaskDuration'), script: share('ScriptDuration'), layoutAndStyle: `${((((after.LayoutDuration - before.LayoutDuration) + (after.RecalcStyleDuration - before.RecalcStyleDuration)) / seconds) * 100).toFixed(1)}%` }
  }
  const report = { viewport: `${width}x${height}@${dpr}`, cpuThrottle: throttle }
  report.atRest = await span(3000)
  await evaluate(`[...document.querySelectorAll('.button')].find((b) => !b.inert).click()`)
  await sleep(250)
  report.raining = await span(1900)
  const heap = await read()
  report.jsHeapMB = (heap.JSHeapUsedSize / 1e6).toFixed(1)
  console.log(JSON.stringify(report, null, 2))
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
  await { shots, record, seam, verify, live, cost }[command]()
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
