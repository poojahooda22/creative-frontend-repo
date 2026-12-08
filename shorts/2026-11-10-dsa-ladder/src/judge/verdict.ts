// Plans which tests a run executes and turns raw outputs into results and a verdict.
// Pure functions: the page, the local Java runner and the build checks all share them.
import type { Problem } from '../content/types.ts'
import { Gen, seedFor } from './gen.ts'
import type { RawCase } from './protocol.ts'
import { compareAnswers } from './values.ts'

export type RunMode = 'run' | 'submit'
export type CaseKind = 'example' | 'test' | 'scale'
export type CaseStatus = 'pass' | 'wrong' | 'error' | 'timeout' | 'slow' | 'skipped'

/** Time a correctness test may take before it is treated as stuck. */
export const STUCK_MS = 3000
export const DEFAULT_SCALE_LIMIT_MS = 1000

export interface PlannedCase {
  kind: CaseKind
  label: string
  args: unknown[]
  /** Known up front for examples and tests. Efficiency tests get theirs from the reference solution. */
  expected?: unknown
  /** Efficiency tests only: the time the target approach must beat. */
  limitMs?: number
  /** The judge stops the test after this long. */
  capMs: number
}

export interface CaseResult {
  kind: CaseKind
  label: string
  status: CaseStatus
  ms: number
  args: unknown[]
  expected: unknown
  actual: unknown
  log: string
  message?: string
  limitMs?: number
}

export function planCases(problem: Problem, mode: RunMode): PlannedCase[] {
  const cases: PlannedCase[] = problem.examples.map((e, i) => ({
    kind: 'example',
    label: `Example ${i + 1}`,
    args: e.args,
    expected: e.expected,
    capMs: STUCK_MS,
  }))
  // The examples the linked platforms show in their own statements run with the problem's own, on Run and on Submit.
  for (const c of problem.platform ?? []) {
    cases.push({ kind: 'example', label: `${c.site} example ${c.n}`, args: c.args, expected: c.expected, capMs: STUCK_MS })
  }
  if (mode === 'run') return cases
  problem.tests.forEach((t, i) => {
    cases.push({ kind: 'test', label: t.note ? `Test ${i + 1}: ${t.note}` : `Test ${i + 1}`, args: t.args, expected: t.expected, capMs: STUCK_MS })
  })
  problem.scale.forEach((s, i) => {
    const limitMs = s.limitMs ?? DEFAULT_SCALE_LIMIT_MS
    cases.push({
      kind: 'scale',
      label: s.label,
      args: s.make(new Gen(seedFor(problem.id, i))),
      limitMs,
      capMs: Math.max(limitMs * 4, 4000),
    })
  })
  return cases
}

/** The comparable form of a raw answer, or a failure message when the problem's view rejects it. */
export function viewAnswer(problem: Problem, out: unknown, args: unknown[]): { value: unknown } | { failure: string } {
  if (!problem.view) return { value: out }
  try {
    return { value: problem.view(out, args) }
  } catch {
    return { failure: 'The answer is not in the shape this problem returns.' }
  }
}

export function judgeCase(problem: Problem, planned: PlannedCase, raw: RawCase, expected: unknown): CaseResult {
  const base = { kind: planned.kind, label: planned.label, args: planned.args, expected, log: raw.log, limitMs: planned.limitMs }
  if (raw.state === 'skipped') return { ...base, status: 'skipped', ms: 0, actual: undefined }
  if (raw.state === 'timeout') {
    const limit = planned.limitMs ?? planned.capMs
    return { ...base, status: 'timeout', ms: raw.ms, actual: undefined, message: `Still running after ${Math.round(raw.ms)} ms, so it was stopped. The limit is ${limit} ms.` }
  }
  if (!raw.ok) return { ...base, status: 'error', ms: raw.ms, actual: undefined, message: raw.error ?? 'The code threw an error.' }
  const viewed = viewAnswer(problem, raw.out, planned.args)
  if ('failure' in viewed) return { ...base, status: 'wrong', ms: raw.ms, actual: raw.out, message: viewed.failure }
  let reason: string | undefined
  let pass: boolean
  if (problem.check) {
    const verdict = problem.check(planned.args, viewed.value, expected)
    pass = verdict === true
    if (verdict !== true) reason = verdict
  } else {
    pass = compareAnswers(problem.compare ?? 'exact', viewed.value, expected)
  }
  if (!pass) return { ...base, status: 'wrong', ms: raw.ms, actual: viewed.value, message: reason }
  if (planned.limitMs !== undefined && raw.ms > planned.limitMs) {
    return { ...base, status: 'slow', ms: raw.ms, actual: viewed.value, message: `Correct, but it took ${Math.round(raw.ms)} ms. The limit is ${planned.limitMs} ms.` }
  }
  return { ...base, status: 'pass', ms: raw.ms, actual: viewed.value }
}

/**
 * accepted: every test passed, including the efficiency tests.
 * correct: every correctness test passed, but an efficiency test was too slow.
 * wrong / error / timeout: the first failing correctness test decides.
 */
export type Verdict = 'accepted' | 'correct' | 'wrong' | 'error' | 'timeout'

export interface Summary {
  verdict: Verdict
  /** Index of the result that decided the verdict, or -1 when everything passed. */
  decisive: number
  passed: number
  total: number
}

export function summarize(results: CaseResult[]): Summary {
  const total = results.length
  const passed = results.filter((r) => r.status === 'pass').length
  const failing = results.findIndex((r) => r.kind !== 'scale' && r.status !== 'pass')
  if (failing !== -1) {
    const s = results[failing].status
    const verdict: Verdict = s === 'error' ? 'error' : s === 'timeout' ? 'timeout' : 'wrong'
    return { verdict, decisive: failing, passed, total }
  }
  const scaleFail = results.findIndex((r) => r.kind === 'scale' && r.status !== 'pass')
  if (scaleFail === -1) return { verdict: 'accepted', decisive: -1, passed, total }
  const s = results[scaleFail].status
  // A wrong answer or a crash on a large input is still a wrong solution, not just a slow one.
  if (s === 'wrong') return { verdict: 'wrong', decisive: scaleFail, passed, total }
  if (s === 'error') return { verdict: 'error', decisive: scaleFail, passed, total }
  return { verdict: 'correct', decisive: scaleFail, passed, total }
}
