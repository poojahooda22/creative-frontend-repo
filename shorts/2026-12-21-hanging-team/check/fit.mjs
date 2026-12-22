// Checks that the section fills one screen exactly, as on the reference: no page scroll at any window size, the
// wire below the heading, every card (with room to swing) above the footer, and nothing wider than the window.
// usage (a served build running): node check/fit.mjs [base url] [screenshot dir]
import { mkdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { openChrome, load, sleep } from './cdp.mjs'

const [base = 'http://127.0.0.1:5195/', out] = process.argv.slice(2)
if (out) mkdirSync(out, { recursive: true })

// The reference film's window, common laptop and desktop windows, a short window, a tall narrow one, and phones.
const VIEWPORTS = [
  [1429, 992, 2, false],
  [1536, 730, 1.25, false],
  [1280, 720, 1, false],
  [1920, 955, 1, false],
  [1440, 600, 2, false],
  [1024, 1280, 2, false],
  [768, 1024, 2, true],
  [390, 844, 3, true],
  [375, 667, 2, true],
]

const page = await openChrome()
const rows = []
let failed = false
try {
  await page.send('Emulation.setDeviceMetricsOverride', { width: 1429, height: 992, deviceScaleFactor: 2, mobile: false })
  await load(page, base)
  for (const [width, height, deviceScaleFactor, mobile] of VIEWPORTS) {
    await page.send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor, mobile })
    await sleep(500)
    const m = await page.evaluate(`(() => {
      const r = (el) => el.getBoundingClientRect()
      const doc = document.documentElement
      const head = r(document.querySelector('.team-head'))
      const foot = r(document.querySelector('.team-foot'))
      const wires = r(document.querySelector('.wires'))
      const wireTop = Math.min(...[...document.querySelectorAll('.wire-line')].map((p) => r(p).top))
      const cards = [...document.querySelectorAll('[data-card]')].map(r)
      return {
        scrollH: doc.scrollHeight, scrollW: doc.scrollWidth, innerH: innerHeight, innerW: innerWidth,
        headBottom: Math.round(head.bottom), wireTop: Math.round(wireTop), footTop: Math.round(foot.top),
        footBottom: Math.round(foot.bottom), cardsBottom: Math.round(Math.max(...cards.map((c) => c.bottom))),
        cardW: Math.round(cards[0].width), stageW: Math.round(wires.width),
      }
    })()`)
    const problems = []
    if (m.scrollH > m.innerH) problems.push(`page scrolls ${m.scrollH - m.innerH}px`)
    if (m.scrollW > m.innerW) problems.push(`sideways overflow ${m.scrollW - m.innerW}px`)
    if (m.wireTop < m.headBottom) problems.push('wire above the heading')
    if (m.cardsBottom > m.footTop) problems.push(`cards ${m.cardsBottom - m.footTop}px over the footer`)
    if (m.footBottom > m.innerH) problems.push('footer off screen')
    if (problems.length) failed = true
    rows.push({ viewport: `${width}x${height}`, ...m, ok: problems.length === 0, problems })
    if (out) {
      const shot = await page.send('Page.captureScreenshot', { format: 'png' })
      writeFileSync(join(out, `fit-${width}x${height}.png`), Buffer.from(shot.data, 'base64'))
    }
  }
} finally {
  for (const row of rows) console.log(JSON.stringify(row))
  console.log(JSON.stringify({ consoleProblems: page.problems }))
  await page.close()
}
if (failed || page.problems.length) process.exitCode = 1
