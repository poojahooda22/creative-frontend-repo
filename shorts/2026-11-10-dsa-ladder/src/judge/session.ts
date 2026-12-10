// One Run or Submit, from the learner's code to a report the page can show. Browser only.
//
// There are two ways Java runs, and one way JavaScript does:
//   Java, published page:      the page's own compiler turns it into JavaScript, which runs in a worker.
//   Java, dev server with JDK: the local runner compiles and runs it with the real JDK.
//   JavaScript:                the code runs in a worker as it is.
import type { Lang, Problem } from '../content/types.ts'
import type { JavaDiagnostic } from './java.ts'
import { javaPageProgram, type PageBuild } from './java-page.ts'
import { jsProgram, type JsProgram } from './js.ts'
import { SKIPPED, type RawCase } from './protocol.ts'
import { javaRunnerStatus, runJavaLocal } from './run-java.ts'
import { runJs } from './run-js.ts'
import { judgeCase, planCases, summarize, viewAnswer, type CaseResult, type PlannedCase, type RunMode, type Summary } from './verdict.ts'

/** What ran the code: the page's own Java compiler, the JDK on this machine, or the browser's JavaScript. */
export type Engine = 'java-page' | 'java-jdk' | 'js'

export type Report =
  | { kind: 'results'; mode: RunMode; lang: Lang; engine: Engine; results: CaseResult[]; summary: Summary; errorLine: number | null }
  | { kind: 'compile'; lang: Lang; engine: Engine; diagnostics: JavaDiagnostic[]; text: string }
  | { kind: 'fatal'; lang: Lang; message: string; line: number | null }
  | { kind: 'runner-error'; message: string }

export interface Progress {
  label: string
}

/** Reference answers for the large inputs, worked out once per problem per page load. */
const referenceCache = new Map<string, unknown[]>()

class Stopped extends Error {}

async function referenceAnswers(problem: Problem, scale: PlannedCase[], signal: AbortSignal): Promise<unknown[]> {
  const cached = referenceCache.get(problem.id)
  if (cached) return cached
  const outcome = await runJs(
    jsProgram(problem, problem.solutions.js),
    scale.map((c) => c.args),
    scale.map(() => 30_000),
    undefined,
    signal,
  )
  if (signal.aborted) throw new Stopped()
  if (outcome.kind !== 'ran') throw new Error(`The judge could not prepare its own answers: ${outcome.message}`)
  const answers = outcome.cases.map((raw, i) => {
    if (raw.state !== 'done' || !raw.ok) throw new Error(`The judge could not prepare its own answer for "${scale[i].label}".`)
    const viewed = viewAnswer(problem, raw.out, scale[i].args)
    if ('failure' in viewed) throw new Error(`The judge could not read its own answer for "${scale[i].label}".`)
    return viewed.value
  })
  referenceCache.set(problem.id, answers)
  return answers
}

function firstErrorLine(results: CaseResult[]): number | null {
  for (const r of results) {
    if (r.status !== 'error' || !r.message) continue
    // The first frame of the trace, which every runner writes as "  at line N" or "  at name, line N".
    // Only that form counts, so an exception whose own message says "line 3" marks nothing by mistake.
    const m = /\n {2}at (?:[^\n]*, )?line (\d+)/.exec(r.message)
    if (m) return Number(m[1])
  }
  return null
}

/**
 * Runs the code and returns a report, or null when the run was cancelled.
 * Run executes the examples. Submit adds the hidden tests and, once those pass, the large inputs.
 */
export async function judge(
  problem: Problem,
  lang: Lang,
  code: string,
  mode: RunMode,
  onProgress: (p: Progress) => void,
  signal: AbortSignal,
): Promise<Report | null> {
  try {
    const plan = planCases(problem, mode)
    const scaleAt = plan.flatMap((c, i) => (c.kind === 'scale' ? [i] : []))
    const firstScale = scaleAt.length > 0 ? scaleAt[0] : plan.length
    const expected: unknown[] = plan.map((c) => c.expected)
    const prepare = async (): Promise<void> => {
      if (scaleAt.length === 0) return
      onProgress({ label: 'Preparing the large inputs' })
      const answers = await referenceAnswers(
        problem,
        scaleAt.map((i) => plan[i]),
        signal,
      )
      scaleAt.forEach((at, k) => {
        expected[at] = answers[k]
      })
    }
    const report = (engine: Engine, raws: RawCase[]): Report => {
      const results = plan.map((c, i) => judgeCase(problem, c, raws[i], expected[i]))
      return { kind: 'results', mode, lang, engine, results, summary: summarize(results), errorLine: firstErrorLine(results) }
    }

    if (lang === 'java' && (await javaRunnerStatus()).ok) {
      await prepare()
      onProgress({ label: 'Compiling and running on your JDK' })
      const outcome = await runJavaLocal(
        problem,
        code,
        plan.map((c) => c.args),
        plan.map((c) => c.capMs),
        signal,
      )
      if (signal.aborted) return null
      if (outcome.kind === 'compile') return { kind: 'compile', lang, engine: 'java-jdk', diagnostics: outcome.diagnostics, text: outcome.text }
      if (outcome.kind === 'unavailable') return { kind: 'runner-error', message: outcome.message }
      return report('java-jdk', outcome.cases)
    }

    // Everything else runs in a worker in this page: JavaScript as written, Java after the page compiles it.
    let program: JsProgram
    const engine: Engine = lang === 'java' ? 'java-page' : 'js'
    if (lang === 'java') {
      let build: PageBuild
      try {
        build = javaPageProgram(problem, code)
      } catch (e) {
        // Anything but a compile error is a fault in the compiler, and the learner must not take it for their own.
        const detail = e instanceof Error ? e.message : String(e)
        return { kind: 'runner-error', message: `This page's Java compiler failed on this code. That is a fault in the page, not an error in your code: ${detail}` }
      }
      if (!build.ok) return { kind: 'compile', lang, engine, diagnostics: build.diagnostics, text: build.text }
      program = build.program
    } else {
      program = jsProgram(problem, code)
    }
    await prepare()
    const failed = (message: string, line: number | null): Report =>
      // A learner's Java cannot stop the compiled program from loading, so a failure there is the page's own.
      lang === 'java' ? { kind: 'runner-error', message: `The page could not start the compiled Java: ${message}` } : { kind: 'fatal', lang, message, line }
    const correctness = plan.slice(0, firstScale)
    onProgress({ label: mode === 'run' ? 'Running the examples' : 'Running the tests' })
    const first = await runJs(
      program,
      correctness.map((c) => c.args),
      correctness.map((c) => c.capMs),
      (i) => onProgress({ label: `Ran ${i + 1} of ${plan.length}` }),
      signal,
    )
    if (signal.aborted) return null
    if (first.kind === 'fatal') return failed(first.message, first.line)
    let raws: RawCase[] = [...first.cases, ...scaleAt.map(() => SKIPPED)]
    const allCorrect = correctness.every((c, i) => judgeCase(problem, c, first.cases[i], expected[i]).status === 'pass')
    // The large inputs only matter once the answers are right, and a wrong solution can take long on them.
    if (allCorrect && scaleAt.length > 0) {
      onProgress({ label: 'Running the large inputs' })
      const second = await runJs(
        program,
        scaleAt.map((i) => plan[i].args),
        scaleAt.map((i) => plan[i].capMs),
        (i) => onProgress({ label: `Ran ${firstScale + i + 1} of ${plan.length}` }),
        signal,
      )
      if (signal.aborted) return null
      if (second.kind === 'fatal') return failed(second.message, second.line)
      raws = [...first.cases, ...second.cases]
    }
    return report(engine, raws)
  } catch (e) {
    if (e instanceof Stopped || signal.aborted) return null
    return { kind: 'runner-error', message: e instanceof Error ? e.message : String(e) }
  }
}
