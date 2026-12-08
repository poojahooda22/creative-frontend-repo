// Sends Java to the dev server's local runner, which compiles and runs it with the JDK on this machine.
// A built page has no runner; `javaRunnerStatus` says so and the page compiles the Java itself (java-page.ts). Browser only.
import type { Problem } from '../content/types.ts'
import { javaMainFile, javaSolutionFile, javaStdin, parseJavaOutput, parseJavacOutput, type JavaDiagnostic } from './java.ts'
import { SKIPPED, timedOut, type RawCase } from './protocol.ts'

export type JavaOutcome =
  | { kind: 'ran'; cases: RawCase[] }
  | { kind: 'compile'; diagnostics: JavaDiagnostic[]; text: string }
  | { kind: 'unavailable'; message: string }

export type RunnerStatus = { ok: true; jdk: string } | { ok: false; reason: 'not-local' | 'no-jdk' | 'unreachable' }

interface RunnerReply {
  compiled: boolean
  compilerOutput: string
  stdout: string
  stderr: string
  stoppedAt: number
  stoppedAfterMs: number
}

let status: Promise<RunnerStatus> | undefined

/** Whether Java can run here. Asked once per page load. */
export function javaRunnerStatus(): Promise<RunnerStatus> {
  status ??= probe()
  return status
}

async function probe(): Promise<RunnerStatus> {
  if (!__JAVA_RUNNER__) return { ok: false, reason: 'not-local' }
  try {
    const res = await fetch('/__judge/health')
    if (!res.ok) return { ok: false, reason: 'unreachable' }
    const body = (await res.json()) as { jdk: string | null }
    return body.jdk ? { ok: true, jdk: body.jdk } : { ok: false, reason: 'no-jdk' }
  } catch {
    return { ok: false, reason: 'unreachable' }
  }
}

export async function runJavaLocal(problem: Problem, code: string, argLists: unknown[][], capsMs: number[], signal?: AbortSignal): Promise<JavaOutcome> {
  let res: Response
  try {
    res = await fetch('/__judge/java', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        solution: javaSolutionFile(code),
        main: javaMainFile(problem),
        stdin: javaStdin(argLists),
        capsMs: capsMs.map((ms) => Math.round(ms)),
      }),
      signal,
    })
  } catch (e) {
    if (signal?.aborted) return { kind: 'ran', cases: argLists.map(() => SKIPPED) }
    return { kind: 'unavailable', message: `The local Java runner did not answer: ${e instanceof Error ? e.message : String(e)}` }
  }
  if (!res.ok) {
    const body = (await res.json().catch(() => null)) as { error?: string } | null
    return { kind: 'unavailable', message: body?.error ?? `The local Java runner answered with status ${res.status}.` }
  }
  const reply = (await res.json()) as RunnerReply
  if (!reply.compiled) return { kind: 'compile', diagnostics: parseJavacOutput(reply.compilerOutput), text: reply.compilerOutput }
  const parsed = parseJavaOutput(reply.stdout)
  const cases = argLists.map((_, i): RawCase => {
    const done = parsed.cases.get(i)
    if (done) return done
    if (reply.stoppedAt === i) return timedOut(reply.stoppedAfterMs)
    // The program ended without reporting this test and without being stopped: it exited or crashed on its own.
    if (parsed.started === i) return { state: 'done', ok: false, ms: 0, log: '', error: reply.stderr.trim() || 'The program ended before this test finished.' }
    return SKIPPED
  })
  return { kind: 'ran', cases }
}
