// Photographs every card face and app screen from the page's `?faces` sheet, one PNG each.
// These are the pictures bake/cards.py and bake/scenes.py wrap on the 3D cards and phones.
//
// usage: node bake/faces.mjs <base url, for example http://localhost:4321/> <output folder>
import { spawn } from 'node:child_process'
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

const [baseUrl, outDir] = process.argv.slice(2)
if (!baseUrl || !outDir) {
  console.error('usage: node bake/faces.mjs <base url> <output folder>')
  process.exit(1)
}
const CHROME = process.env.CHROME ?? 'C:/Program Files/Google/Chrome/Application/chrome.exe'
const PORT = 9300 + Math.floor(Math.random() * 400)
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms))

mkdirSync(outDir, { recursive: true })
const profile = mkdtempSync(join(tmpdir(), 'faces-profile-'))
const chrome = spawn(
  CHROME,
  ['--headless=new', `--remote-debugging-port=${PORT}`, `--user-data-dir=${profile}`, '--disable-extensions', '--no-first-run', '--hide-scrollbars', '--window-size=1600,1200', 'about:blank'],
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
socket.addEventListener('message', (event) => {
  const message = JSON.parse(event.data)
  if (message.id === undefined) return
  const waiter = pending.get(message.id)
  pending.delete(message.id)
  if (message.error) waiter.reject(new Error(`${waiter.method}: ${message.error.message}`))
  else waiter.resolve(message.result)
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

let failed = false
try {
  await send('Page.enable')
  await send('Runtime.enable')
  await send('Emulation.setDeviceMetricsOverride', { width: 1600, height: 1200, deviceScaleFactor: 1, mobile: false })
  await send('Page.navigate', { url: `${baseUrl}?faces` })
  for (let attempt = 0; attempt < 100; attempt++) {
    if (await evaluate(`document.readyState === 'complete' && document.querySelectorAll('[data-face]').length > 0`)) break
    await sleep(100)
  }
  await evaluate(`document.fonts.ready.then(() => Promise.all([...document.images].map((img) => img.decode().catch(() => null)))).then(() => true)`)
  await sleep(400)
  const broken = await evaluate(`[...document.images].filter((img) => img.naturalWidth === 0).map((img) => img.src)`)
  if (broken.length) throw new Error(`images did not load: ${broken.join(', ')}`)
  const faces = await evaluate(`[...document.querySelectorAll('[data-face]')].map((el) => {
    const r = el.getBoundingClientRect()
    return { name: el.dataset.face, x: r.left + scrollX, y: r.top + scrollY, width: r.width, height: r.height }
  })`)
  // Where each card's chip plate is on its face, as shares of the face's width and height, with the
  // radius of its corners: bake/cards.py makes that rounded rectangle metal on the 3D card.
  const chips = await evaluate(`Object.fromEntries([...document.querySelectorAll('[data-face^="card-"]')].map((el) => {
    const card = el.getBoundingClientRect()
    const chip = el.querySelector('.card__chip')
    if (!chip) throw new Error(el.dataset.face + ' has no chip')
    const r = chip.getBoundingClientRect()
    const corner = chip.querySelector('clipPath rect').rx.baseVal.value * (r.width / chip.viewBox.baseVal.width)
    return [el.dataset.face.slice(5), {
      left: (r.left - card.left) / card.width, top: (r.top - card.top) / card.height,
      width: r.width / card.width, height: r.height / card.height, radius: corner / card.width,
    }]
  }))`)
  writeFileSync(join(outDir, 'chips.json'), JSON.stringify(chips, null, 1))
  console.log(`chips.json ${Object.keys(chips).length} cards`)
  for (const face of faces) {
    // Cards are printed at twice their sheet size, screens at three times: enough for the closest shot.
    const scale = face.name.startsWith('screen') ? 3 : 2
    const { data } = await send('Page.captureScreenshot', {
      format: 'png',
      captureBeyondViewport: true,
      clip: { x: face.x, y: face.y, width: face.width, height: face.height, scale },
    })
    writeFileSync(join(outDir, `${face.name}.png`), Buffer.from(data, 'base64'))
    console.log(`${face.name}.png ${Math.round(face.width * scale)}x${Math.round(face.height * scale)}`)
  }
} catch (error) {
  failed = true
  console.error(error)
} finally {
  socket.close()
  chrome.kill()
  await sleep(300)
  try {
    rmSync(profile, { recursive: true, force: true })
  } catch {
    // The profile folder can stay locked for a moment after Chrome exits; it lives in the temp folder.
  }
}
process.exit(failed ? 1 : 0)
