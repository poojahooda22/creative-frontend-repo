// A virtual clock for filming a live page frame-exact, installed before the page's own scripts run.
// performance.now, Date.now, event time stamps, timers and animation frames move only when step() is
// called, and every CSS transition and Web Animation is paused and set to the clock's time each frame.
// (Copied forward from shorts/2026-12-18-dither-waves/check/clock.mjs, which came from Plumb on Rock and the
// Lustre Wallet tour recorder. This page has no demo of its own: ready means TeamSection's data-ready.)
export const CLOCK = `(() => {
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

/**
 * Opens the page on the virtual clock and steps it until the app says it is ready, then for `warm`
 * seconds more. Returns a `step()` that advances one frame and collects the page's own errors.
 */
export async function openOnClock(page, url, { fps = 60, warm = 1 } = {}) {
  await page.send('Page.addScriptToEvaluateOnNewDocument', { source: CLOCK })
  await page.send('Page.navigate', { url })
  const problems = []
  const step = async () => {
    const { errors } = await page.evaluate(`window.__clock.step(${1000 / fps})`)
    problems.push(...errors)
  }
  let ready = false
  for (let i = 0; i < 900 && !ready; i++) {
    await new Promise((resolve) => setTimeout(resolve, 5))
    const hasClock = await page.evaluate('!!window.__clock').catch(() => false)
    if (!hasClock) continue
    ready = await page.evaluate(`document.documentElement.dataset.ready === 'true'`).catch(() => false)
    await step()
  }
  if (!ready) throw new Error(`${url} never became ready on the virtual clock; console: ${page.problems.join(' | ') || 'nothing logged'}`)
  for (let i = 0; i < Math.round(warm * fps); i++) await step()
  return { step, problems }
}

