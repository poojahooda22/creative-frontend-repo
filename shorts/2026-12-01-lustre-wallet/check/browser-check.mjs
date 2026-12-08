// Drives the Lustre Wallet page in headless Chrome.
// usage: node lustre.mjs <outDir> <baseUrl> <scenario> [args]
//   intro            screenshots of the hero while it builds, at the reference video's times
//   handover t1 ..   screenshots of the film handing over to the still, at ms into the fade
//   pointer          whether the hero's cards move when the mouse crosses the screen
//   hover sel t1 ..  a button's hover photographed at ms into its transitions (SCROLL=<screens> first)
//   scroll s1 s2 ..  screenshots at scroll positions given in screens (0 to 6.6), after settling
//   tour t1 t2 ..    runs the auto-play and takes a screenshot at each time (seconds of the video)
//   facts            layout facts, console, frame timing
// env: VIEW=1400x1000@1 (default), REDUCED=1, THROTTLE=4, INJECT_CSS='<a style for the page>', CHROME_FLAGS
import { spawn } from 'node:child_process'
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

const [outDir, baseUrl, scenario, ...rest] = process.argv.slice(2)
const CHROME = 'C:/Program Files/Google/Chrome/Application/chrome.exe'
const PORT = 9300 + Math.floor(Math.random() * 400)
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms))
const view = /^(\d+)x(\d+)@([\d.]+)$/.exec(process.env.VIEW ?? '1400x1000@1')
const [vw, vh, dpr] = [Number(view[1]), Number(view[2]), Number(view[3])]
const mobile = vw < 600

mkdirSync(outDir, { recursive: true })
const profile = mkdtempSync(join(tmpdir(), 'cdp-profile-'))
const chrome = spawn(
  CHROME,
  ['--headless=new', `--remote-debugging-port=${PORT}`, `--user-data-dir=${profile}`, '--disable-extensions', '--no-first-run', '--hide-scrollbars',
    `--window-size=${vw},${vh}`, ...(process.env.CHROME_FLAGS ? process.env.CHROME_FLAGS.split(' ') : []), 'about:blank'],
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
    if (!/\[vite\]|React DevTools/.test(text)) consoleLines.push(`${message.params.type}: ${text.slice(0, 300)}`)
  } else if (message.method === 'Runtime.exceptionThrown') {
    const details = message.params.exceptionDetails
    consoleLines.push(`exception: ${details.exception?.description ?? details.text}`.slice(0, 500))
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
async function open(query = '') {
  await send('Page.navigate', { url: baseUrl + query })
  for (let attempt = 0; attempt < 150; attempt++) {
    if (await evaluate(`document.readyState === 'complete' && !!document.querySelector('.scene--hero')`)) {
      // INJECT_CSS adds a style to the page, to try a change or take something away for a comparison.
      if (process.env.INJECT_CSS) {
        await evaluate(`(() => { const s = document.createElement('style'); s.textContent = ${JSON.stringify(process.env.INJECT_CSS)}; document.head.append(s) })()`)
      }
      return
    }
    await sleep(50)
  }
  throw new Error('the page did not load')
}
/** Resolves when the hero starts to build; returns the page's clock at that moment. */
function heroStart() {
  return evaluate(`new Promise((resolve) => {
    const hero = document.querySelector('.scene--hero')
    const check = () => hero.dataset.on === 'true' ? resolve(performance.now()) : requestAnimationFrame(check)
    check()
  })`)
}
const pageNow = () => evaluate('performance.now()')
async function scrollToScreens(s) {
  await evaluate(`(() => {
    const story = document.querySelector('.story')
    window.scrollTo(0, (${s} / 6.6) * (story.offsetHeight - innerHeight))
  })()`)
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
        resolve({ frames: sorted.length, fps: +(1000 / mean).toFixed(1), meanMs: +mean.toFixed(2), p95Ms: +sorted[Math.floor(sorted.length * 0.95)].toFixed(2), maxMs: +sorted[sorted.length - 1].toFixed(2), over20ms: sorted.filter((d) => d > 20).length })
      }
    }
    requestAnimationFrame(tick)
  })`)
}

await send('Page.enable')
await send('Runtime.enable')
await send('Log.enable')
await send('Emulation.setDeviceMetricsOverride', { width: vw, height: vh, deviceScaleFactor: dpr, mobile })
if (mobile) await send('Emulation.setTouchEmulationEnabled', { enabled: true })
if (process.env.REDUCED) await send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] })
if (process.env.THROTTLE) await send('Emulation.setCPUThrottlingRate', { rate: Number(process.env.THROTTLE) })

const report = {}
try {
  if (scenario === 'intro') {
    await open()
    const t0 = await heroStart()
    // Video time 0.1 s is the moment the hero starts.
    for (const t of rest.length ? rest.map(Number) : [0.3, 0.6, 1.0, 1.4, 2.2]) {
      const wait = t0 + (t - 0.1) * 1000 - (await pageNow())
      if (wait > 0) await sleep(wait)
      await shot(`intro-${t.toFixed(1)}`)
    }
  } else if (scenario === 'handover') {
    // The film's hand-over to the still, at fixed moments: the instant the film ends every animation
    // is paused, then the two opacity fades are set to each time in turn and the screen photographed.
    // INJECT_CSS can play another hand-over on the same page.
    await open()
    await evaluate(`new Promise((resolve) => {
      const check = () => document.querySelector('.film__frames')?.dataset.settled === 'true' ? resolve() : requestAnimationFrame(check)
      check()
    })`)
    report.fades = await evaluate(`(() => {
      for (const animation of document.getAnimations()) animation.pause()
      window.__fades = document.getAnimations().filter((a) => a.transitionProperty === 'opacity' && a.effect.target.matches('.film__frames, .film__still'))
      return window.__fades.map((a) => a.effect.target.className + ' ' + a.effect.getTiming().duration + 'ms after ' + a.effect.getTiming().delay + 'ms')
    })()`)
    for (const t of rest.length ? rest.map(Number) : [0, 40, 80, 120, 160, 200, 260, 320, 400]) {
      await evaluate(`window.__fades.forEach((a) => { a.currentTime = ${t} })`)
      await sleep(150)
      await shot(`handover-${String(t).padStart(3, '0')}`)
    }
  } else if (scenario === 'hover') {
    // A button's hover at fixed moments: the mouse goes onto the first visible match of the selector,
    // every animation is paused, and the transitions inside that button are set to each time in turn
    // and the button photographed. rest: <selector> [ms ...]; SCROLL=<screens> scrolls there first.
    const [selector, ...times] = rest
    await open()
    await heroStart()
    await sleep(3600)
    if (process.env.SCROLL) {
      await scrollToScreens(Number(process.env.SCROLL))
      await sleep(Number(process.env.SETTLE ?? 3000))
    }
    const box = await evaluate(`(() => {
      const r = [...document.querySelectorAll(${JSON.stringify(selector)})].map((el) => el.getBoundingClientRect())
        .find((r) => r.width > 0 && r.top >= 0 && r.bottom <= innerHeight)
      // x and y on the screen, for the mouse; px and py on the page, for the screenshot's clip.
      return r ? { x: r.left, y: r.top, w: r.width, h: r.height, px: r.left + scrollX, py: r.top + scrollY } : null
    })()`)
    if (!box) throw new Error(`nothing visible matches ${selector}`)
    report.box = box
    await send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: box.x + box.w / 2, y: box.y + box.h / 2 })
    await evaluate('new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)))')
    report.started = await evaluate(`(() => {
      for (const animation of document.getAnimations()) animation.pause()
      window.__hover = document.getAnimations().filter((a) => a.effect && a.effect.target && a.effect.target.closest && a.effect.target.closest(${JSON.stringify(selector)}))
      return window.__hover.map((a) => a.transitionProperty + ' ' + a.effect.getTiming().duration + 'ms on ' + (a.effect.target.className.baseVal ?? a.effect.target.className))
    })()`)
    const pad = 20
    for (const t of times.length ? times.map(Number) : [0, 100, 200, 350, 600, 900]) {
      await evaluate(`window.__hover.forEach((a) => { a.currentTime = ${t} })`)
      await sleep(150)
      const clip = { x: box.px - pad, y: box.py - pad, width: box.w + pad * 2, height: box.h + pad * 2, scale: 2 }
      const { data } = await send('Page.captureScreenshot', { format: 'png', clip })
      writeFileSync(join(outDir, `hover-${String(t).padStart(3, '0')}.png`), Buffer.from(data, 'base64'))
    }
  } else if (scenario === 'track') {
    // One element through the auto-play: its centre on the screen, its turn and its opacity every
    // 100 ms between two moments of the video. rest: <selector> <from s> <to s>
    const [selector, from, to] = rest
    await open('?tour')
    const t0 = await heroStart()
    report.samples = await evaluate(`new Promise((resolve) => {
      const out = []
      const el = document.querySelector(${JSON.stringify(selector)})
      let next = ${Number(from)}
      function tick(now) {
        const video = (now - ${t0}) / 1000 + 0.1
        if (video >= next) {
          const r = el.getBoundingClientRect()
          const cs = getComputedStyle(el)
          out.push(video.toFixed(2) + 's centre ' + Math.round(r.left + r.width / 2) + ',' + Math.round(r.top + r.height / 2) + ' rotate ' + cs.rotate + ' scale ' + cs.scale + ' opacity ' + Number(cs.opacity).toFixed(2) + ' transform ' + cs.transform)
          next += 0.1
        }
        if (video < ${Number(to)}) requestAnimationFrame(tick)
        else resolve(out)
      }
      requestAnimationFrame(tick)
    })`)
  } else if (scenario === 'names') {
    // What a screen reader is given for every button: its role and its accessible name.
    await open()
    await heroStart()
    await send('Accessibility.enable')
    const { nodes } = await send('Accessibility.getFullAXTree')
    report.buttons = nodes
      .filter((node) => node.role?.value === 'button' && !node.ignored)
      .map((node) => JSON.stringify(node.name?.value ?? ''))
  } else if (scenario === 'pointer') {
    // Whether the hero's cards follow the mouse: their transforms once settled, then after the
    // pointer has crossed the screen from corner to corner.
    await open()
    await heroStart()
    await sleep(3600)
    const read = () => evaluate(`['.hero__fan', '.hero__corner'].map((s) => getComputedStyle(document.querySelector(s)).transform)`)
    report.settled = await read()
    for (const [x, y] of [[5, 5], [vw - 5, vh - 5], [vw / 2, 10]]) {
      await send('Input.dispatchMouseEvent', { type: 'mouseMoved', x, y })
      await sleep(400)
    }
    await sleep(1200)
    report.afterPointer = await read()
    report.moved = JSON.stringify(report.settled) !== JSON.stringify(report.afterPointer)
  } else if (scenario === 'scroll') {
    await open()
    await heroStart()
    await sleep(3200)
    for (const s of rest.map(Number)) {
      await scrollToScreens(s)
      await sleep(Number(process.env.SETTLE ?? 2200))
      await shot(`scroll-${s.toFixed(2)}`)
    }
  } else if (scenario === 'tour') {
    await open('?tour')
    const t0 = await heroStart()
    report.taken = []
    for (const t of rest.map(Number)) {
      // A screenshot shows the page a little after it is asked for, so ask early and name the file
      // by the moment it really shows: the middle of the time the capture took.
      const wait = t0 + (t - 0.1) * 1000 - 110 - (await pageNow())
      if (wait > 0) await sleep(wait)
      const before = await pageNow()
      const { data } = await send('Page.captureScreenshot', { format: 'png' })
      const after = await pageNow()
      const shown = ((before + after) / 2 - t0) / 1000 + 0.1
      writeFileSync(join(outDir, `tour-${shown.toFixed(1)}.png`), Buffer.from(data, 'base64'))
      report.taken.push(+shown.toFixed(2))
    }
  } else if (scenario === 'motion') {
    // Runs the auto-play and reads, every step, how far the carousel, an arrow and the centre mark have moved.
    // WARM=1 measures a second visit: the page is opened once and left to play the wall in before it is opened again.
    await open('?tour')
    if (process.env.WARM) {
      await sleep(6000)
      await open('?tour')
    }
    const t0 = await heroStart()
    const [from, to, step] = rest.map(Number)
    report.motion = []
    for (let t = from; t <= to + 1e-6; t += step) {
      const wait = t0 + (t - 0.1) * 1000 - (await pageNow())
      if (wait > 0) await sleep(wait)
      report.motion.push(await evaluate(`(() => {
        const shift = (sel, axis) => { const el = document.querySelector(sel); if (!el) return null; const m = new DOMMatrixReadOnly(getComputedStyle(el).transform); return axis === 'x' ? m.m41 : m.m42 }
        const u = parseFloat(getComputedStyle(document.querySelector('.story')).getPropertyValue('--u')) || (innerWidth / 1400)
        const screen = document.querySelector('.scene--wall .wallet')
        const cqw = screen ? screen.getBoundingClientRect().width / 100 : 1
        return {
          video: +((performance.now() - ${t0}) / 1000 + 0.1).toFixed(2),
          carousel: +(-shift('.scene--wall .wallet__cards', 'x') / cqw / 77.5).toFixed(3),
          arrow: +(shift('.wall__mark--left', 'y') / u).toFixed(1),
          mark: +(shift('.scene--wall .wallet__merge', 'y') / cqw).toFixed(2),
          card: +(shift('.scene--wall .wallet__cards .card', 'y') / cqw).toFixed(1),
          cardShown: +getComputedStyle(document.querySelector('.scene--wall .wallet__cards .card')).opacity,
          buttons: +getComputedStyle(document.querySelector('.scene--wall .wallet__actions')).opacity,
          words: document.querySelectorAll('.hero__word').length,
          pill: document.querySelectorAll('.hero__pill').length,
          waiting: document.querySelectorAll('.hero__wait').length,
        }
      })()`))
    }
  } else if (scenario === 'probe') {
    // Runs the auto-play (or not, with PLAIN=1) and prints the state of the story at each time.
    await open(process.env.PLAIN ? '' : '?tour')
    const t0 = await heroStart()
    report.probe = []
    for (const t of rest.map(Number)) {
      const wait = t0 + (t - 0.1) * 1000 - (await pageNow())
      if (wait > 0) await sleep(wait)
      report.probe.push(await evaluate(`(() => {
        const q = (sel) => document.querySelector(sel)
        const cs = (sel, prop) => { const el = q(sel); return el ? getComputedStyle(el)[prop] : 'missing' }
        const story = q('.story')
        const flags = (name) => { const el = q('.scene--' + name); return el.dataset.live + '/' + el.dataset.on + (el.inert ? '/inert' : '') }
        return {
          video: +((performance.now() - ${t0}) / 1000 + 0.1).toFixed(2),
          s: +((scrollY / (story.offsetHeight - innerHeight)) * 6.6).toFixed(3),
          scenes: ['hero', 'wall', 'bento', 'waitlist', 'mail'].map(flags).join(' '),
          wordVis: cs('.word', 'visibility'),
          wordType: cs('.word__type', 'transform'),
          wordSlide: cs('.word__slide', 'transform'),
          frameVis: cs('.wait__frame', 'visibility'),
          ground: cs('.mail__ground', 'opacity'),
          mailWords: cs('.mail__words span', 'opacity') + ' ' + cs('.mail__words span', 'visibility'),
          capsule: cs('.mail__capsule--right', 'transform') + ' ' + cs('.mail__capsule--right', 'visibility'),
          cards: cs('.mail__cards', 'opacity') + ' ' + cs('.mail__cards', 'transform'),
          field: cs('.mail__field', 'opacity'),
        }
      })()`))
    }
  } else if (scenario === 'static') {
    // Reduced motion (run with REDUCED=1): the scenes are a plain column; photograph each.
    await open()
    await sleep(1500)
    const count = await evaluate(`document.querySelectorAll('.scene').length`)
    for (let i = 0; i < count; i++) {
      await evaluate(`document.querySelectorAll('.scene')[${i}].scrollIntoView()`)
      await sleep(600)
      await shot(`static-${i}`)
    }
    report.static = await evaluate(`({
      pageHeight: document.documentElement.scrollHeight,
      viewport: innerHeight,
      storyClass: document.querySelector('.story').className,
      lenis: document.documentElement.classList.contains('lenis'),
      sidewaysScroll: document.documentElement.scrollWidth > document.documentElement.clientWidth,
    })`)
  } else if (scenario === 'perf') {
    // Frame times across the whole auto-play, in the stretches of the story.
    await open('?tour')
    const t0 = await heroStart()
    report.perf = await evaluate(`new Promise((resolve) => {
      const marks = [['hero', 2.5], ['wall rises', 3.6], ['wall', 5.4], ['tiles rise', 6.3], ['tiles', 8.5], ['waitlist rises', 9.5], ['waitlist', 9.9], ['word', 11.0], ['sign-up', 14.6]]
      const buckets = marks.map(([name]) => ({ name, deltas: [] }))
      let last = performance.now()
      function tick(now) {
        const video = (now - ${t0}) / 1000 + 0.1
        const index = marks.findIndex(([, end]) => video < end)
        if (index === -1) {
          resolve(buckets.map(({ name, deltas }) => {
            const sorted = deltas.sort((a, b) => a - b)
            const mean = sorted.reduce((sum, d) => sum + d, 0) / sorted.length
            return { name, frames: sorted.length, meanMs: +mean.toFixed(2), p95Ms: +sorted[Math.floor(sorted.length * 0.95)].toFixed(1), maxMs: +sorted[sorted.length - 1].toFixed(1), over20ms: sorted.filter((d) => d > 20).length, over34ms: sorted.filter((d) => d > 34).length }
          }))
          return
        }
        buckets[index].deltas.push(now - last)
        last = now
        requestAnimationFrame(tick)
      }
      requestAnimationFrame(tick)
    })`)
  } else if (scenario === 'behaviour') {
    // What a keyboard can reach, where the Waitlist button leads, and what the form answers.
    await open()
    await heroStart()
    await sleep(1200)
    const reachable = () => evaluate(`[...document.querySelectorAll('button, input, a[href]')].filter((el) => !el.closest('[inert]') && el.tabIndex >= 0).map((el) => el.className || el.type)`)
    report.reachableAtTop = await reachable()
    await evaluate(`document.querySelector('.scene--hero .nav__button').click()`)
    await sleep(3600)
    report.afterWaitlistButton = await evaluate(`({
      s: +((scrollY / (document.querySelector('.story').offsetHeight - innerHeight)) * 6.6).toFixed(2),
      focused: document.activeElement.tagName + ':' + (document.activeElement.type || ''),
    })`)
    report.reachableAtEnd = await reachable()
    const submit = async (text) => {
      await evaluate(`(() => { const field = document.querySelector('.scene--mail input'); field.focus(); field.select() })()`)
      await send('Input.insertText', { text })
      await evaluate(`document.querySelector('.mail__form').requestSubmit()`)
      await sleep(250)
      return evaluate(`({
        value: document.querySelector('.scene--mail input').value,
        status: document.querySelector('.mail__status').textContent,
        invalid: document.querySelector('.scene--mail input').getAttribute('aria-invalid'),
        ready: document.querySelector('.mail__form').dataset.ready,
      })`)
    }
    report.submitBad = await submit('not an address')
    report.submitGood = await submit('ines@example.com')
    report.sidewaysScroll = await evaluate(`document.documentElement.scrollWidth > document.documentElement.clientWidth`)
  } else if (scenario === 'hitcheswarm') {
    // A browser that has already drawn other pages (as a visitor's has), seeing this page for the
    // first time: another page is opened first, then the auto-play is measured.
    await send('Page.navigate', { url: rest[0] })
    await sleep(2500)
    await open('?tour')
    const t0 = await heroStart()
    report.warmBrowserFirstVisit = await evaluate(`new Promise((resolve) => {
      const long = []
      let last = performance.now()
      let frames = 0
      function tick(now) {
        const video = (now - ${t0}) / 1000 + 0.1
        frames += 1
        if (now - last > 30) long.push(video.toFixed(2) + 's: ' + (now - last).toFixed(0) + 'ms')
        last = now
        if (video < 14.6) requestAnimationFrame(tick)
        else resolve({ frames, long })
      }
      requestAnimationFrame(tick)
    })`)
  } else if (scenario === 'hitches2') {
    // The same list twice in one browser: a first visit, then a reload with everything cached.
    const run = async () => {
      await open('?tour')
      const t0 = await heroStart()
      return evaluate(`new Promise((resolve) => {
        const long = []
        let last = performance.now()
        let frames = 0
        function tick(now) {
          const video = (now - ${t0}) / 1000 + 0.1
          frames += 1
          if (now - last > 30) long.push(video.toFixed(2) + 's: ' + (now - last).toFixed(0) + 'ms')
          last = now
          if (video < 14.6) requestAnimationFrame(tick)
          else resolve({ frames, long })
        }
        requestAnimationFrame(tick)
      })`)
    }
    report.firstVisit = await run()
    report.secondVisit = await run()
    report.thirdVisit = await run()
  } else if (scenario === 'hitches') {
    // Every frame longer than 30 ms in the auto-play, with the moment of the video it fell on.
    await open('?tour')
    const t0 = await heroStart()
    report.hitches = await evaluate(`new Promise((resolve) => {
      const long = []
      let last = performance.now()
      function tick(now) {
        const video = (now - ${t0}) / 1000 + 0.1
        if (now - last > 30) long.push(video.toFixed(2) + 's: ' + (now - last).toFixed(0) + 'ms')
        last = now
        if (video < 14.6) requestAnimationFrame(tick)
        else resolve(long)
      }
      requestAnimationFrame(tick)
    })`)
  } else if (scenario === 'longtasks') {
    // Are the long frames of the first seconds work on the page's own thread, or drawing?
    await send('Page.addScriptToEvaluateOnNewDocument', { source: `
      window.__long = []
      new PerformanceObserver((list) => { for (const e of list.getEntries()) window.__long.push([Math.round(e.startTime), Math.round(e.duration)]) }).observe({ entryTypes: ['longtask'] })
    ` })
    await open(process.env.PLAIN ? '' : '?tour')
    const t0 = await heroStart()
    await sleep(Number(rest[0] ?? 3500))
    report.heroStartMs = Math.round(t0)
    report.longTasks = await evaluate('window.__long')
  } else if (scenario === 'trace') {
    // Records what every thread of the browser does while the hero builds.
    const events = []
    socket.addEventListener('message', (event) => {
      const message = JSON.parse(event.data)
      if (message.method === 'Tracing.dataCollected') events.push(...message.params.value)
    })
    const done = new Promise((resolve) => socket.addEventListener('message', (event) => {
      if (JSON.parse(event.data).method === 'Tracing.tracingComplete') resolve()
    }))
    await send('Tracing.start', { transferMode: 'ReportEvents', traceConfig: { includedCategories: ['devtools.timeline', 'disabled-by-default-devtools.timeline', 'cc', 'gpu', 'viz', 'blink', 'blink.user_timing', 'toplevel', 'benchmark', '__metadata'] } })
    await open(process.env.PLAIN ? '' : '?tour')
    const t0 = await heroStart()
    await evaluate(`performance.mark('hero-start')`)
    await sleep(Number(rest[0] ?? 1700))
    await evaluate(`performance.mark('hero-end')`)
    await send('Tracing.end')
    await done
    writeFileSync(join(outDir, 'trace.json'), JSON.stringify(events))
    report.traceEvents = events.length
    report.heroStartMs = Math.round(t0)
  } else if (scenario === 'lenis') {
    // Is smooth scrolling on, and does the story follow it in the same frame? One turn of the
    // wheel is sent and the page is sampled every frame while it glides.
    await open()
    await heroStart()
    await sleep(1500)
    report.lenisClass = await evaluate(`document.documentElement.className`)
    await send('Input.dispatchMouseEvent', { type: 'mouseWheel', x: 400, y: 400, deltaX: 0, deltaY: 700 })
    report.glide = await evaluate(`new Promise((resolve) => {
      const story = document.querySelector('.story')
      const wall = document.querySelector('.scene--wall')
      const rows = []
      const start = performance.now()
      function tick(now) {
        const s = scrollY / (story.offsetHeight - innerHeight) * 6.6
        const shift = new DOMMatrixReadOnly(getComputedStyle(wall).transform).m42 / wall.offsetHeight
        rows.push([Math.round(now - start), Math.round(scrollY), +s.toFixed(3), +(1 - shift).toFixed(3)])
        if (now - start < 1800) requestAnimationFrame(tick)
        else resolve(rows)
      }
      requestAnimationFrame(tick)
    })`)
  } else if (scenario === 'facts') {
    await open()
    await heroStart()
    report.introFrames = await frames(2500)
    await sleep(1200)
    report.facts = await evaluate(`(() => {
      const root = document.documentElement
      const resources = performance.getEntriesByType('resource')
      const kb = (filter) => Math.round(resources.filter(filter).reduce((sum, r) => sum + (r.transferSize || r.encodedBodySize), 0) / 1024)
      return {
        viewport: innerWidth + 'x' + innerHeight + ' @' + devicePixelRatio,
        sidewaysScroll: root.scrollWidth > root.clientWidth,
        pageHeight: root.scrollHeight,
        fonts: [...document.fonts].filter((f) => f.status === 'loaded').map((f) => f.family + ' ' + f.style).filter((v, i, a) => a.indexOf(v) === i),
        brokenImages: [...document.images].filter((img) => img.complete && img.naturalWidth === 0).map((img) => img.src),
        transferKb: { all: kb(() => true), images: kb((r) => /\\.(webp|png|jpg)/.test(r.name)), scripts: kb((r) => /\\.(js|tsx?)(\\?|$)/.test(r.name)) },
      }
    })()`)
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
