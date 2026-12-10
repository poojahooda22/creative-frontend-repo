// Films the weight screen: the slider dragged, the unit switched to pounds and back, frame-exact.
//
// The page runs on a virtual clock: performance.now, Date.now, event time stamps, timers and animation
// frames move only when this script steps them, and every CSS transition and Web Animation is paused
// and set to the clock's time each frame. Input is real (DevTools mouse events through the page's own
// handlers), so the drag, its springs and the unit fade are the app's own. One step is one frame; the
// page is photographed after it. Frames are encoded to H.264 with WebCodecs in the same Chrome.
// (The clock is copied forward from the Lustre Wallet tour recorder.)
//
// usage (the dev server must be running, BASE defaults to http://127.0.0.1:4333/):
//   node check/film.mjs capture <frames dir>               one PNG per frame at 2x (786 by 1704), 60 fps
//   node check/film.mjs encode <frames dir> <out.mp4>      every .png/.jpg in the folder, in name order
//   node check/film.mjs verify <out.mp4>                   size, length, and one decoded frame as a JPEG
// env: FPS=60  MBPS=12  BASE=...
//
// Headless Chrome encodes H.264 in software only here. On the photograph film, at the default 12 Mbps
// it measured about 38 dB against the frames and smoothed away the screen's faint dot grid and faded
// end labels (constant bitrate gave the same bytes). At 40 Mbps the frames after the first reached about
// 43 dB and kept the dots, but the first frame stayed near 38.5 dB, a dip at every loop start. That is
// fine for checking a film; for one to post, encode the same frames with bake/encode_film.py (x264 in
// Blender's own FFmpeg), which held 46 to 48 dB on every frame.
import { mkdirSync, readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs'
import { createServer } from 'node:http'
import { basename, dirname, extname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { openChrome, sleep } from './cdp.mjs'

const here = dirname(fileURLToPath(import.meta.url))
const BASE = process.env.BASE ?? 'http://127.0.0.1:4333/'
const FPS = Number(process.env.FPS ?? 60)
const MBPS = Number(process.env.MBPS ?? 12)
for (const [name, value] of Object.entries({ FPS, MBPS })) {
  if (!Number.isFinite(value) || value <= 0) throw new Error(`${name} must be a positive number`)
}
const MUXER = resolve(here, '..', 'node_modules', 'mp4-muxer', 'build', 'mp4-muxer.js')

// The slider's drawing box and knob, in the drawing's units (src/slider/geometry.ts).
const VIEW = { x: 166, y: 17, width: 400, height: 500 }
const KNOB_X = 333 + 33 * 0.88
const ZERO_Y = 486
const STEP = 12.19
const KG_AT_ZERO = 57

// The film, in seconds. Drags move the pointer from one weight to the next (in kilograms; the knob
// follows the pointer 1:1), eased in and out. It ends where it starts, so it loops.
const LENGTH = 11.5
const SCRIPT = [
  { at: 0.8, press: 75 },
  { from: 0.8, to: 2.2, drag: [75, 71] },
  { from: 2.2, to: 3.8, drag: [71, 80] },
  { from: 3.8, to: 4.4, drag: [80, 78] },
  { at: 4.7, release: true },
  { at: 5.4, unit: 'lb' },
  { at: 6.4, press: 78 },
  { from: 6.4, to: 7.7, drag: [78, 74] },
  { at: 8.0, release: true },
  { at: 8.7, unit: 'kg' },
  { at: 9.6, press: 74 },
  { from: 9.6, to: 10.4, drag: [74, 75] },
  { at: 10.6, release: true },
]

// ---- the clock, installed before the page's own scripts run ----
const CLOCK = `(() => {
  if (window.__clock) return
  const realTimeout = window.setTimeout.bind(window)
  const realFrame = window.requestAnimationFrame.bind(window)
  const dateZero = Date.now()
  let now = 0
  let seq = 0
  const timers = new Map()
  let frames = new Map()
  performance.now = () => now
  Date.now = () => dateZero + now
  // The slider measures drag speed from event time stamps: they read the same clock.
  Object.defineProperty(Event.prototype, 'timeStamp', { get: () => now, configurable: true })
  window.setTimeout = (fn, ms, ...args) => { const id = ++seq; timers.set(id, { at: now + Math.max(0, Number(ms) || 0), fn, args, every: 0 }); return id }
  window.setInterval = (fn, ms, ...args) => { const every = Math.max(1, Number(ms) || 0); const id = ++seq; timers.set(id, { at: now + every, fn, args, every }); return id }
  window.clearTimeout = (id) => { timers.delete(id) }
  window.clearInterval = (id) => { timers.delete(id) }
  window.requestAnimationFrame = (fn) => { const id = ++seq; frames.set(id, fn); return id }
  window.cancelAnimationFrame = (id) => { frames.delete(id) }
  const errors = []
  const call = (fn, args) => { if (typeof fn !== 'function') return; try { fn(...args) } catch (error) { errors.push(String(error && error.stack || error)) } }
  const realTick = () => new Promise((resolve) => realTimeout(resolve, 0))
  const realPaint = () => new Promise((resolve) => realFrame(() => resolve()))
  const starts = new WeakMap()
  function hold() {
    for (const a of document.getAnimations()) {
      if (a.timeline !== document.timeline) continue
      let start = starts.get(a)
      if (start === undefined) { start = now; starts.set(a, start) }
      if (a.playState !== 'paused') a.pause()
      const t = (now - start) * (a.playbackRate || 1)
      const end = a.effect ? a.effect.getComputedTiming().endTime : Infinity
      if (Number.isFinite(end) && t >= end) a.finish()
      else a.currentTime = t
    }
  }
  async function step(ms) {
    const target = now + ms
    for (;;) {
      let pick = null
      for (const [id, timer] of timers) if (timer.at <= target && (!pick || timer.at < pick.timer.at)) pick = { id, timer }
      if (!pick) break
      now = Math.max(now, pick.timer.at)
      if (pick.timer.every) pick.timer.at += pick.timer.every
      else timers.delete(pick.id)
      call(pick.timer.fn, pick.timer.args)
      await realTick()
    }
    now = target
    const due = frames
    frames = new Map()
    for (const fn of due.values()) call(fn, [now])
    await realTick()
    await realPaint()
    await realTick()
    hold()
    return { now, errors: errors.splice(0) }
  }
  window.__clock = { step, hold, now: () => now }
})()`

const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2)

/** Where the pointer is at time t: on a drag, the eased weight between its ends; otherwise null. */
function dragWeight(t) {
  for (const item of SCRIPT) {
    if (item.drag && t >= item.from && t <= item.to) return item.drag[0] + (item.drag[1] - item.drag[0]) * ease((t - item.from) / (item.to - item.from))
  }
  return null
}

async function capture(dir) {
  mkdirSync(dir, { recursive: true })
  const page = await openChrome()
  try {
    await page.send('Page.addScriptToEvaluateOnNewDocument', { source: CLOCK })
    await page.send('Emulation.setDeviceMetricsOverride', { width: 393, height: 852, deviceScaleFactor: 2, mobile: true })
    await page.send('Page.navigate', { url: BASE })
    // Step the clock until the slider is drawn in its own font and its fade-in has finished.
    let ready = false
    for (let i = 0; i < 600 && !ready; i++) {
      await sleep(5)
      ready = await page.evaluate(`!!window.__clock && !!document.querySelector('.bend-slider[data-ready="true"]')`).catch(() => false)
      if (await page.evaluate(`!!window.__clock`).catch(() => false)) await page.evaluate(`window.__clock.step(${1000 / FPS})`)
    }
    if (!ready) throw new Error(`the slider at ${BASE} never became ready; is the dev server running?`)
    for (let i = 0; i < 60; i++) await page.evaluate(`window.__clock.step(${1000 / FPS})`)

    const box = await page.evaluate(`(() => { const r = document.querySelector('[data-part="art"]').getBoundingClientRect(); return { left: r.left, top: r.top, width: r.width, height: r.height } })()`)
    const scale = Math.min(box.width / VIEW.width, box.height / VIEW.height)
    const knobX = box.left + (box.width - VIEW.width * scale) / 2 + (KNOB_X - VIEW.x) * scale
    const yAt = (kg) => box.top + (box.height - VIEW.height * scale) / 2 + (ZERO_Y - (kg - KG_AT_ZERO) * STEP - VIEW.y) * scale
    const button = (unit) => page.evaluate(`(() => { const b = [...document.querySelectorAll('.units__option')].find((e) => e.textContent.trim() === ${JSON.stringify(unit)}); const r = b.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 } })()`)
    const mouse = (type, x, y, pressed) =>
      page.send('Input.dispatchMouseEvent', { type, x, y, button: type === 'mouseMoved' && !pressed ? 'none' : 'left', buttons: pressed ? 1 : 0, clickCount: type === 'mouseMoved' ? 0 : 1, pointerType: 'mouse' })

    const total = Math.round(LENGTH * FPS)
    let pressed = false
    const problems = []
    for (let i = 0; i < total; i++) {
      const t = i / FPS
      const previous = (i - 1) / FPS
      for (const item of SCRIPT) {
        if (item.at === undefined || item.at <= previous || item.at > t) continue
        if (item.press !== undefined) {
          await mouse('mouseMoved', knobX, yAt(item.press), false)
          await mouse('mousePressed', knobX, yAt(item.press), true)
          pressed = true
        } else if (item.release) {
          const weight = dragWeight(t - 1 / FPS) ?? SCRIPT.filter((s) => s.drag && s.to <= t).at(-1).drag[1]
          await mouse('mouseReleased', knobX, yAt(weight), false)
          pressed = false
        } else if (item.unit) {
          const { x, y } = await button(item.unit)
          await mouse('mouseMoved', x, y, false)
          await mouse('mousePressed', x, y, true)
          await mouse('mouseReleased', x, y, false)
        }
      }
      const weight = dragWeight(t)
      if (pressed && weight !== null) await mouse('mouseMoved', knobX, yAt(weight), true)
      const { errors } = await page.evaluate(`window.__clock.step(${1000 / FPS})`)
      problems.push(...errors)
      const { data } = await page.send('Page.captureScreenshot', { format: 'png' })
      writeFileSync(join(dir, `f_${String(i).padStart(5, '0')}.png`), Buffer.from(data, 'base64'))
      if (i % 120 === 0) console.log(`  frame ${i} of ${total}`)
    }
    writeFileSync(join(dir, 'capture.json'), JSON.stringify({ fps: FPS, frames: total, length: LENGTH, script: SCRIPT }, null, 2))
    const value = await page.evaluate(`document.querySelector('[role="slider"]').getAttribute('aria-valuetext')`)
    console.log(`${total} frames in ${dir}; the slider ends at ${value}`)
    const all = [...problems, ...page.problems]
    console.log(all.length ? `page problems:\n  ${all.join('\n  ')}` : 'page console: clean')
  } finally {
    await page.close()
  }
}

/** Serves one folder over HTTP, so the encoding page can fetch the frames instead of being sent them. */
function serve(dir) {
  return new Promise((resolveServer) => {
    const server = createServer((request, response) => {
      const name = basename(decodeURIComponent(new URL(request.url, 'http://x').pathname))
      if (name === 'favicon.ico') {
        // Chrome asks for one on every page; answering "no content" keeps the console report honest.
        response.writeHead(204)
        response.end()
        return
      }
      const file = join(dir, name)
      const types = { '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.mp4': 'video/mp4' }
      const type = types[extname(name).toLowerCase()]
      let body
      try {
        body = readFileSync(file)
      } catch {
        body = null
      }
      if (!type || !body) {
        response.writeHead(404)
        response.end()
        return
      }
      // Byte ranges, so Chrome's video player can seek in a film.
      const range = /^bytes=(\d*)-(\d*)$/.exec(request.headers.range ?? '')
      if (range) {
        const start = range[1] ? Number(range[1]) : Math.max(0, body.length - Number(range[2]))
        const end = range[1] && range[2] ? Math.min(Number(range[2]), body.length - 1) : body.length - 1
        response.writeHead(206, { 'content-type': type, 'content-range': `bytes ${start}-${end}/${body.length}`, 'accept-ranges': 'bytes', 'content-length': end - start + 1 })
        response.end(body.subarray(start, end + 1))
        return
      }
      response.writeHead(200, { 'content-type': type, 'accept-ranges': 'bytes', 'content-length': body.length, 'access-control-allow-origin': '*' })
      response.end(body)
    })
    server.listen(0, '127.0.0.1', () => resolveServer(server))
  })
}

async function encode(dir, out) {
  const names = readdirSync(dir).filter((name) => /\.(png|jpe?g)$/i.test(name)).sort()
  if (!names.length) throw new Error(`no frames in ${dir}`)
  const server = await serve(dir)
  const port = server.address().port
  const page = await openChrome()
  try {
    // A page on localhost is a secure context, where WebCodecs is available.
    await page.send('Page.navigate', { url: `http://127.0.0.1:${port}/${names[0]}` })
    await sleep(300)
    await page.evaluate(`${readFileSync(MUXER, 'utf8')}; window.Mp4Muxer = Mp4Muxer; 'ok'`)
    const size = await page.evaluate(`(async () => { const b = await createImageBitmap(await (await fetch(${JSON.stringify(names[0])})).blob()); return { width: b.width, height: b.height } })()`)
    if (size.width % 2 || size.height % 2) throw new Error(`H.264 needs even sides; the frames are ${size.width}x${size.height}`)
    const codec = await page.evaluate(`(async () => {
      const base = { width: ${size.width}, height: ${size.height}, bitrate: ${MBPS * 1e6}, framerate: ${FPS}, avc: { format: 'avc' } }
      let codec = ''
      for (const candidate of ['avc1.640033', 'avc1.64002A', 'avc1.4D402A']) {
        if ((await VideoEncoder.isConfigSupported({ ...base, codec: candidate })).supported) { codec = candidate; break }
      }
      if (!codec) throw new Error('this browser encodes no H.264 profile at ${size.width}x${size.height}')
      const target = new Mp4Muxer.ArrayBufferTarget()
      const mux = new Mp4Muxer.Muxer({ target, video: { codec: 'avc', width: ${size.width}, height: ${size.height}, frameRate: ${FPS} }, fastStart: 'in-memory' })
      const rec = { failure: null, frames: 0, chunks: 0, bytes: null }
      const encoder = new VideoEncoder({ output: (chunk, meta) => { rec.chunks++; mux.addVideoChunk(chunk, meta) }, error: (error) => { rec.failure = error } })
      encoder.configure({ ...base, codec, latencyMode: 'quality' })
      rec.push = async (name) => {
        const bitmap = await createImageBitmap(await (await fetch(name)).blob())
        const frame = new VideoFrame(bitmap, { timestamp: Math.round(rec.frames * 1e6 / ${FPS}), duration: Math.round(1e6 / ${FPS}) })
        encoder.encode(frame, { keyFrame: rec.frames % ${FPS * 2} === 0 })
        frame.close(); bitmap.close(); rec.frames++
        if (encoder.encodeQueueSize > 8) await new Promise((r) => setTimeout(r, 5))
        if (rec.failure) throw rec.failure
        return rec.frames
      }
      rec.finish = async () => {
        await encoder.flush()
        if (rec.failure) throw rec.failure
        // A rate-controlled encoder may drop frames to hold its bitrate; a dropped frame is a stutter.
        if (rec.chunks !== rec.frames) throw new Error(rec.frames + ' frames went in and ' + rec.chunks + ' came out')
        encoder.close(); mux.finalize(); rec.bytes = new Uint8Array(target.buffer); return rec.bytes.byteLength
      }
      rec.chunk = (index) => { const slice = rec.bytes.subarray(index * 262144, (index + 1) * 262144); let text = ''; for (let i = 0; i < slice.length; i += 32768) text += String.fromCharCode(...slice.subarray(i, i + 32768)); return btoa(text) }
      window.__rec = rec
      return codec
    })()`)
    for (const [index, name] of names.entries()) {
      await page.evaluate(`window.__rec.push(${JSON.stringify(name)})`)
      if (index % 120 === 0) console.log(`  frame ${index} of ${names.length}`)
    }
    const bytes = await page.evaluate('window.__rec.finish()')
    const parts = []
    for (let i = 0; i < Math.ceil(bytes / 262144); i++) parts.push(Buffer.from(await page.evaluate(`window.__rec.chunk(${i})`), 'base64'))
    mkdirSync(dirname(resolve(out)), { recursive: true })
    writeFileSync(out, Buffer.concat(parts))
    console.log(`${out}  ${size.width}x${size.height}  ${names.length} frames at ${FPS} fps  ${codec}  ${(bytes / 1e6).toFixed(2)} MB`)
    console.log(page.problems.length ? `page problems:\n  ${page.problems.join('\n  ')}` : 'page console: clean')
  } finally {
    await page.close()
    server.close()
  }
}

/** Plays the file back in Chrome's own decoder: size, length, and the frame shown at 72 % of the way. */
async function verify(file) {
  const dir = dirname(resolve(file))
  const server = await serve(dir)
  const port = server.address().port
  const page = await openChrome()
  try {
    await page.send('Emulation.setDeviceMetricsOverride', { width: 900, height: 900, deviceScaleFactor: 1, mobile: false })
    await page.send('Page.navigate', { url: `http://127.0.0.1:${port}/${basename(file)}` })
    let facts = null
    for (let attempt = 0; attempt < 100 && !facts; attempt++) {
      await sleep(60)
      facts = await page.evaluate(`(() => { const v = document.querySelector('video'); return v && v.readyState >= 1 ? { duration: v.duration, width: v.videoWidth, height: v.videoHeight } : null })()`).catch(() => null)
    }
    if (!facts) throw new Error(`${file} did not load as a video`)
    const shown = await page.evaluate(`new Promise((done) => { const v = document.querySelector('video'); v.pause(); v.currentTime = 0.72 * v.duration; v.requestVideoFrameCallback((_, meta) => done(meta.mediaTime)) ; v.play().then(() => v.pause()) })`)
    const { data } = await page.send('Page.captureScreenshot', { format: 'jpeg', quality: 88 })
    const still = file.replace(/\.mp4$/, '-verify.jpg')
    writeFileSync(still, Buffer.from(data, 'base64'))
    console.log(`${basename(file)}  ${facts.width}x${facts.height}  ${facts.duration.toFixed(3)} s  ${(statSync(file).size / 1e6).toFixed(2)} MB  frame shown at ${shown.toFixed(3)} s -> ${still}`)
  } finally {
    await page.close()
    server.close()
  }
}

const [command, ...args] = process.argv.slice(2)
if (command === 'capture' && args[0]) await capture(args[0])
else if (command === 'encode' && args[0] && args[1]) await encode(args[0], args[1])
else if (command === 'verify' && args[0]) await verify(args[0])
else {
  console.error('usage: node check/film.mjs capture <frames dir> | encode <frames dir> <out.mp4> | verify <out.mp4>')
  process.exit(1)
}
