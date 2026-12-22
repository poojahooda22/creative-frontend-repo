// The motion against the reference film's measurements (every 0.1 s of it): a card turns over when the mouse
// enters it (edge on about 0.1 s later, round by about 0.2 s) and back when it leaves; a slow move over a card
// leans it 5 to 8°; a fast sweep throws cards 15 to 20° and they settle within about a second. These run with the
// endless row paused (its own button), so the cards stay where they were measured. Then the row itself: its drift
// speed, that the mouse on a card stops it (and how far stopping swings the cards), and that it drifts on after.
// Logs every frame's swing, turn and hook position in the page and reports the numbers.
// usage (a served build running): node check/motion.mjs [base url]
import { openChrome, load, sleep } from './cdp.mjs'

const base = process.argv[2] ?? 'http://127.0.0.1:5195/'
const page = await openChrome()
const mouse = (x, y) => page.send('Input.dispatchMouseEvent', { type: 'mouseMoved', x, y })
const report = {}

// Per frame: the time and, per card, its swing (deg, from the hanger's rotate), its turn (deg, rotateY) and its
// hook's x (design px, from the hanger's translate).
const LOG = `window.__log = []; window.__run = (window.__run ?? 0) + 1; (() => { const run = window.__run; const t0 = performance.now();
  const tick = () => { if (window.__run !== run) return;
    const swing = [...document.querySelectorAll('[data-hanger]')].map((h) => { const m = /rotate\\((-?[0-9.e-]+)rad\\)/.exec(h.style.transform); return m ? Number(m[1]) * 180 / Math.PI : 0 });
    const turn = [...document.querySelectorAll('[data-card]')].map((c) => { const m = /rotateY\\((-?[0-9.e-]+)deg\\)/.exec(c.style.transform); return m ? Number(m[1]) : 0 });
    const hook = [...document.querySelectorAll('[data-hanger]')].map((h) => { const m = /translate\\((-?[0-9.e-]+)px/.exec(h.style.transform); return m ? Number(m[1]) : 0 });
    window.__log.push({ t: (performance.now() - t0) / 1000, swing, turn, hook }); requestAnimationFrame(tick) }; requestAnimationFrame(tick) })()`
const toggle = () => page.evaluate(`(() => { const b = document.querySelector('.loop-toggle'); b.click(); return b.textContent.trim() })()`)
// The row's speed in a stretch of log, design px/s, from the first card's hook (skipping a wrap-round).
const rowSpeed = (log) => {
  const steps = log.slice(1).map((f, i) => [f.hook[0] - log[i].hook[0], f.t - log[i].t]).filter(([dx]) => Math.abs(dx) < 100)
  const dx = steps.reduce((a, [d]) => a + d, 0)
  const dt = steps.reduce((a, [, d]) => a + d, 0)
  return dt > 0 ? dx / dt : 0
}

try {
  await page.send('Emulation.setDeviceMetricsOverride', { width: 1429, height: 992, deviceScaleFactor: 1, mobile: false })
  await load(page, base)
  report.loop = await page.evaluate(`document.querySelector('.rig').dataset.loop`)
  report.pausedWith = await toggle()
  await sleep(1500)
  const cards = await page.evaluate(`[...document.querySelectorAll('[data-card]')].map((c) => { const r = c.getBoundingClientRect(); return [r.x, r.y, r.width, r.height] })`)

  // 1. The turn: the mouse steps into card 2 from above it, then holds still.
  const [x2, y2, w2, h2] = cards[1]
  await mouse(x2 + w2 / 2, y2 - 60)
  await sleep(400)
  await page.evaluate(LOG)
  await mouse(x2 + w2 / 2, y2 + h2 * 0.4)
  await sleep(700)
  let log = await page.evaluate(`window.__log.splice(0)`)
  const edge = log.find((f) => Math.abs(f.turn[1]) >= 90)
  const round = log.find((f, i) => i > 0 && Math.abs(Math.abs(f.turn[1]) - 180) < 4 && log.slice(i).every((g) => Math.abs(Math.abs(g.turn[1]) - 180) < 4))
  report.turnIn = { edgeOnAt: edge?.t.toFixed(3) ?? null, roundAt: round?.t.toFixed(3) ?? null, overshootDeg: (Math.max(...log.map((f) => Math.abs(f.turn[1]))) - 180).toFixed(1) }
  await page.evaluate(LOG)
  await mouse(x2 + w2 / 2, y2 - 60)
  await sleep(700)
  log = await page.evaluate(`window.__log.splice(0)`)
  const back = log.find((f) => Math.abs(f.turn[1]) <= 90)
  report.turnOut = { edgeOnAt: back?.t.toFixed(3) ?? null, endDeg: log.at(-1)?.turn[1].toFixed(1) }
  await sleep(1500)

  // 2. A slow move across card 3, about 300 px/s.
  const [x3, y3, w3, h3] = cards[2]
  await mouse(x3 - 20, y3 + h3 * 0.6)
  await sleep(300)
  await page.evaluate(LOG)
  for (let x = x3 - 20; x <= x3 + w3 + 20; x += 5) {
    await mouse(x, y3 + h3 * 0.6)
    await sleep(16)
  }
  await mouse(x3 + w3 + 20, y3 - 80)
  await sleep(1500)
  log = await page.evaluate(`window.__log.splice(0)`)
  report.slowLeanDeg = Math.max(...log.map((f) => Math.abs(f.swing[2]))).toFixed(1)

  // 3. A fast sweep across all four, about 2800 px/s, then how long until every card is within 1°.
  const y = Math.max(...cards.map((c) => c[1])) + 120
  await mouse(20, y)
  await sleep(300)
  await page.evaluate(LOG)
  for (let x = 20; x < 1410; x += 45) {
    await mouse(x, y)
    await sleep(16)
  }
  const sweptAt = await page.evaluate(`(window.__log.at(-1)?.t ?? 0)`)
  await mouse(1415, 20)
  await sleep(3500)
  log = await page.evaluate(`window.__log.splice(0)`)
  report.fastSwingDeg = [0, 1, 2, 3].map((i) => Math.max(...log.map((f) => Math.abs(f.swing[i]))).toFixed(1))
  const lastBig = [...log].reverse().find((f) => f.swing.some((a) => Math.abs(a) > 1))
  report.settledWithin1DegAfterSweep = lastBig ? (lastBig.t - sweptAt).toFixed(2) : '0'
  report.stillAtRest = await page.evaluate(`new Promise((r) => { const a = [...document.querySelectorAll('[data-hanger]')].map((h) => h.style.transform).join('|'); setTimeout(() => r(a === [...document.querySelectorAll('[data-hanger]')].map((h) => h.style.transform).join('|')), 1000) })`)

  // 4. The endless row: play, measure the drift, put the mouse on a card and hold, then leave.
  report.playedWith = await toggle()
  await sleep(2000)
  await page.evaluate(LOG)
  await sleep(1000)
  log = await page.evaluate(`window.__log.splice(0)`)
  report.driftPxPerS = rowSpeed(log).toFixed(1)
  const target = await page.evaluate(`(() => { const r = document.querySelector('.stage').getBoundingClientRect(); const c = [...document.querySelectorAll('[data-card]')].map((e) => e.getBoundingClientRect()).find((b) => b.left > r.left + 40 && b.right < r.right - 40); return [c.x + c.width / 2, c.y + c.height / 2] })()`)
  await page.evaluate(LOG)
  await mouse(target[0], target[1])
  await sleep(2500)
  log = await page.evaluate(`window.__log.splice(0)`)
  const stopped = log.find((f, i) => i > 3 && Math.abs(rowSpeed(log.slice(i - 3, i + 1))) < 1)
  report.stopsOnHoverWithinS = stopped?.t.toFixed(2) ?? null
  report.stopSwingDeg = Math.max(...log.map((f) => Math.max(...f.swing.map(Math.abs)))).toFixed(1)
  report.speedWhileHovered = rowSpeed(log.slice(-30)).toFixed(2)
  await mouse(target[0], 20)
  await sleep(1500)
  await page.evaluate(LOG)
  await sleep(800)
  log = await page.evaluate(`window.__log.splice(0)`)
  report.driftAfterLeavingPxPerS = rowSpeed(log).toFixed(1)
} finally {
  report.problems = page.problems
  console.log(JSON.stringify(report, null, 1))
  await page.close()
}
