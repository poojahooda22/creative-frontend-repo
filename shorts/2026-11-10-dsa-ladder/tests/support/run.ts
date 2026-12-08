// Runs a solution through the real judge code, outside the browser, for the build checks.
// JavaScript goes through the same program the page's worker runs, inside a Node vm.
// Java goes through the same Main.java, compiled and run with the JDK on this machine.
import { performance } from 'node:perf_hooks'
import vm from 'node:vm'
import { runJava } from '../../server/java-exec.ts'
import type { Problem } from '../../src/content/types.ts'
import { javaMainFile, javaSolutionFile, javaStdin, parseJavaOutput } from '../../src/judge/java.ts'
import { jsProgram, type JsMessage } from '../../src/judge/js.ts'
import { SKIPPED, timedOut, type RawCase } from '../../src/judge/protocol.ts'

/** Runs every argument list in one vm. A test that passes `capMs` is stopped and the rest are skipped. */
export function runJsInVm(problem: Problem, code: string, argLists: unknown[][], capMs = 20_000): RawCase[] {
  const program = jsProgram(problem, code)
  const messages: JsMessage[] = []
  const sandbox: Record<string, unknown> = {
    performance,
    postMessage: (m: JsMessage) => messages.push(structuredClone(m)),
  }
  sandbox.self = sandbox
  vm.createContext(sandbox)
  vm.runInContext(program.source, sandbox, { filename: 'solution.js', timeout: 10_000 })
  const cases: RawCase[] = argLists.map(() => SKIPPED)
  for (let i = 0; i < argLists.length; i++) {
    messages.length = 0
    // Parsed inside the context so the arrays belong to it, as they do after a worker's structured clone.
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
    const fatal = messages.find((m) => m.type === 'fatal')
    if (fatal && fatal.type === 'fatal') throw new Error(fatal.message)
    const done = messages.find((m) => m.type === 'done')
    if (!done || done.type !== 'done') throw new Error('the program reported no result')
    cases[i] = { state: 'done', ok: done.ok, out: done.out, error: done.error, ms: done.ms, log: done.log }
  }
  return cases
}

export interface JavaOutcome {
  compiled: boolean
  compilerOutput: string
  cases: RawCase[]
}

export async function runJavaOnJdk(problem: Problem, code: string, argLists: unknown[][], capsMs: number[]): Promise<JavaOutcome> {
  const run = await runJava({
    solution: javaSolutionFile(code),
    main: javaMainFile(problem),
    stdin: javaStdin(argLists),
    capsMs,
  })
  if (!run.compiled) return { compiled: false, compilerOutput: run.compilerOutput, cases: [] }
  const parsed = parseJavaOutput(run.stdout)
  const cases = argLists.map((_, i): RawCase => {
    const done = parsed.cases.get(i)
    if (done) return done
    if (run.stoppedAt === i) return timedOut(run.stoppedAfterMs)
    return SKIPPED
  })
  return { compiled: true, compilerOutput: run.stderr, cases }
}
