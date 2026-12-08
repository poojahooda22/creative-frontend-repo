// Runs the page's own Java compiler outside the browser, for the build checks.
// The program is the one the page's worker runs; here it runs inside a Node vm.
import { performance } from 'node:perf_hooks'
import vm from 'node:vm'
import type { Problem } from '../../src/content/types.ts'
import type { JavaDiagnostic } from '../../src/judge/java.ts'
import { javaMainProgram, javaPageProgram, type MainResult } from '../../src/judge/java-page.ts'
import type { JsMessage, JsProgram } from '../../src/judge/js.ts'
import { SKIPPED, timedOut, type RawCase } from '../../src/judge/protocol.ts'

export type MainOutcome = { compiled: true; result: MainResult } | { compiled: false; line: number | null; message: string }

/** Compiles a whole program with the page's compiler and runs its `main`. */
export function runMain(source: string, timeoutMs = 20_000): MainOutcome {
  const build = javaMainProgram(source)
  if (!build.ok) return { compiled: false, line: build.diagnostics[0].line, message: build.diagnostics[0].message }
  const sandbox: Record<string, unknown> = { performance }
  sandbox.globalThis = sandbox
  vm.createContext(sandbox)
  vm.runInContext(build.program.source, sandbox, { filename: 'program.js', timeout: timeoutMs })
  return { compiled: true, result: JSON.parse(sandbox.__result as string) as MainResult }
}

export type PageOutcome = { compiled: true; cases: RawCase[] } | { compiled: false; text: string; diagnostics: JavaDiagnostic[] }

function runProgram(program: JsProgram, argLists: unknown[][], capMs: number): RawCase[] {
  const messages: JsMessage[] = []
  const sandbox: Record<string, unknown> = {
    performance,
    postMessage: (m: JsMessage) => messages.push(structuredClone(m)),
  }
  sandbox.self = sandbox
  vm.createContext(sandbox)
  vm.runInContext(program.source, sandbox, { filename: 'program.js', timeout: 10_000 })
  const cases: RawCase[] = argLists.map(() => SKIPPED)
  for (let i = 0; i < argLists.length; i++) {
    messages.length = 0
    sandbox.__input = JSON.stringify([argLists[i]])
    const started = performance.now()
    try {
      vm.runInContext('self.onmessage({ data: { tests: JSON.parse(__input) } })', sandbox, { timeout: capMs })
    } catch (e) {
      // Not `instanceof Error`: the test runner has its own realm, so the class identity differs.
      if (typeof e === 'object' && e !== null && (e as { code?: unknown }).code === 'ERR_SCRIPT_EXECUTION_TIMEOUT') {
        cases[i] = timedOut(performance.now() - started)
        return cases
      }
      throw e
    }
    const done = messages.find((m) => m.type === 'done')
    if (!done || done.type !== 'done') throw new Error('the program reported no result')
    cases[i] = { state: 'done', ok: done.ok, out: done.out, error: done.error, ms: done.ms, log: done.log }
  }
  return cases
}

/** Runs a learner's Java against argument lists through the page's compiler, one vm for all of them. */
export function runJavaInPage(problem: Problem, code: string, argLists: unknown[][], capMs = 20_000): PageOutcome {
  const build = javaPageProgram(problem, code)
  if (!build.ok) return { compiled: false, text: build.text, diagnostics: build.diagnostics }
  return { compiled: true, cases: runProgram(build.program, argLists, capMs) }
}
