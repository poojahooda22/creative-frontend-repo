// A headless Chrome with one page, driven over the DevTools protocol. Collects console errors,
// warnings and uncaught exceptions so every check can report them.
import { spawn } from 'node:child_process'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

const CHROME = 'C:/Program Files/Google/Chrome/Application/chrome.exe'
export const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms))

export async function openChrome(extraArgs = []) {
  const port = 9400 + Math.floor(Math.random() * 400)
  const profile = mkdtempSync(join(tmpdir(), 'bend-check-'))
  const chrome = spawn(
    CHROME,
    ['--headless=new', `--remote-debugging-port=${port}`, `--user-data-dir=${profile}`, '--no-first-run', '--hide-scrollbars', ...extraArgs, 'about:blank'],
    { stdio: 'ignore' },
  )
  let socketUrl = null
  for (let attempt = 0; attempt < 80 && !socketUrl; attempt++) {
    try {
      const list = await (await fetch(`http://127.0.0.1:${port}/json/list`)).json()
      socketUrl = list.find((entry) => entry.type === 'page')?.webSocketDebuggerUrl ?? null
    } catch {
      // Chrome is still starting.
    }
    if (!socketUrl) await sleep(150)
  }
  if (!socketUrl) throw new Error('Chrome did not open a debugging port')
  const socket = new WebSocket(socketUrl)
  await new Promise((resolve, reject) => {
    socket.addEventListener('open', resolve, { once: true })
    socket.addEventListener('error', reject, { once: true })
  })
  let nextId = 0
  const pending = new Map()
  const problems = []
  socket.addEventListener('message', (event) => {
    const message = JSON.parse(event.data)
    if (message.id !== undefined) {
      const waiter = pending.get(message.id)
      pending.delete(message.id)
      if (message.error) waiter.reject(new Error(`${waiter.method}: ${message.error.message}`))
      else waiter.resolve(message.result)
      return
    }
    const p = message.params
    if (message.method === 'Runtime.exceptionThrown') problems.push(`exception: ${p.exceptionDetails.exception?.description ?? p.exceptionDetails.text}`)
    if (message.method === 'Runtime.consoleAPICalled' && ['error', 'warning'].includes(p.type))
      problems.push(`console.${p.type}: ${p.args.map((a) => a.value ?? a.description).join(' ')}`)
    if (message.method === 'Log.entryAdded' && ['error', 'warning'].includes(p.entry.level)) problems.push(`log ${p.entry.level}: ${p.entry.text}`)
  })
  const send = (method, params = {}) => {
    const id = ++nextId
    return new Promise((resolve, reject) => {
      pending.set(id, { resolve, reject, method })
      socket.send(JSON.stringify({ id, method, params }))
    })
  }
  const evaluate = async (expression) => {
    const result = await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true })
    if (result.exceptionDetails) throw new Error(`evaluate failed: ${result.exceptionDetails.exception?.description}`)
    return result.result.value
  }
  await send('Runtime.enable')
  await send('Log.enable')
  await send('Page.enable')
  const close = async () => {
    socket.close()
    chrome.kill()
    await sleep(300)
    try {
      rmSync(profile, { recursive: true, force: true })
    } catch {
      // Chrome can hold the profile folder for a moment after it exits; it lives in the temp folder.
    }
  }
  return { send, evaluate, problems, close }
}

/** Navigates and waits until the bento has drawn and its fonts are in (App sets html[data-ready]). */
export async function load(page, url) {
  await page.send('Page.navigate', { url })
  try {
    await page.evaluate(`new Promise((resolve, reject) => {
      const started = performance.now()
      const poll = () => {
        if (document.documentElement.dataset.ready === 'true') resolve(true)
        else if (performance.now() - started > 15000) reject(new Error('the page never became ready'))
        else setTimeout(poll, 50)
      }
      poll()
    })`)
  } catch (error) {
    // Say why: the page's own errors are usually the cause (a tile that could not start keeps the hold).
    throw new Error(`${error instanceof Error ? error.message : String(error)}; console: ${page.problems.join(' | ') || 'nothing logged'}`)
  }
}
