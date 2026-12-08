// Runs a JavaScript program in a Web Worker made from a blob URL, one test after another,
// and stops it when a test runs past its cap. Browser only.
import type { JsMessage, JsProgram } from './js.ts'
import { SKIPPED, timedOut, type RawCase } from './protocol.ts'

export type JsOutcome =
  | { kind: 'ran'; cases: RawCase[] }
  /** The code never got as far as running a test: a syntax error, a renamed function, a loop at load time. */
  | { kind: 'fatal'; message: string; line: number | null }

const LOAD_TIMEOUT_MS = 5000

export function runJs(
  program: JsProgram,
  argLists: unknown[][],
  capsMs: number[],
  onCase?: (index: number, raw: RawCase) => void,
  signal?: AbortSignal,
): Promise<JsOutcome> {
  return new Promise((resolve) => {
    const url = URL.createObjectURL(new Blob([program.source], { type: 'text/javascript' }))
    let worker: Worker
    try {
      worker = new Worker(url)
    } catch {
      URL.revokeObjectURL(url)
      resolve({ kind: 'fatal', message: 'This browser did not let the page start a worker, so code cannot run here.', line: null })
      return
    }
    const cases: RawCase[] = argLists.map(() => SKIPPED)
    let settled = false
    let startedAt = 0
    let timer = window.setTimeout(
      () => finish({ kind: 'fatal', message: 'The code did not finish loading. Check for a loop outside the function.', line: null }),
      LOAD_TIMEOUT_MS,
    )

    function finish(outcome: JsOutcome): void {
      if (settled) return
      settled = true
      window.clearTimeout(timer)
      worker.terminate()
      URL.revokeObjectURL(url)
      signal?.removeEventListener('abort', onAbort)
      resolve(outcome)
    }

    function onAbort(): void {
      finish({ kind: 'ran', cases })
    }
    signal?.addEventListener('abort', onAbort)

    worker.onerror = (ev) => {
      ev.preventDefault()
      const line = ev.lineno ? ev.lineno - program.lineOffset : null
      const inLearnerCode = line !== null && line >= 1 && line <= program.userLines
      finish({
        kind: 'fatal',
        message: (ev.message || 'The code could not be loaded.').replace(/^Uncaught /, ''),
        line: inLearnerCode ? line : null,
      })
    }

    worker.onmessage = (ev: MessageEvent<JsMessage>) => {
      const m = ev.data
      if (m.type === 'ready') {
        window.clearTimeout(timer)
        worker.postMessage({ tests: argLists })
      } else if (m.type === 'start') {
        const index = m.i
        startedAt = performance.now()
        window.clearTimeout(timer)
        timer = window.setTimeout(() => {
          cases[index] = timedOut(performance.now() - startedAt)
          onCase?.(index, cases[index])
          finish({ kind: 'ran', cases })
        }, capsMs[index])
      } else if (m.type === 'done') {
        window.clearTimeout(timer)
        cases[m.i] = { state: 'done', ok: m.ok, out: m.out, error: m.error, ms: m.ms, log: m.log }
        onCase?.(m.i, cases[m.i])
      } else if (m.type === 'fatal') {
        finish({ kind: 'fatal', message: m.message, line: null })
      } else {
        finish({ kind: 'ran', cases })
      }
    }
  })
}
