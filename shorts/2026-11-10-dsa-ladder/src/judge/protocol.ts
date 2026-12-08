// What one test produces before it is compared with the expected answer. Both judges report this shape.

export interface RawCase {
  /** done: the function returned or threw. timeout: the judge stopped it. skipped: an earlier test ended the run. */
  state: 'done' | 'timeout' | 'skipped'
  ok: boolean
  out?: unknown
  error?: string
  /** Time spent inside the learner's function, in milliseconds. */
  ms: number
  /** What the code printed during this test. */
  log: string
}

export const SKIPPED: RawCase = { state: 'skipped', ok: false, ms: 0, log: '' }

export function timedOut(ms: number): RawCase {
  return { state: 'timeout', ok: false, ms, log: '' }
}
