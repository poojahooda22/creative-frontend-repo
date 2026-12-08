// "Review my approach": asks Claude to read the learner's code and say how it compares with the target.
// This exists only where the page is opened as a published artifact, which provides `window.claude`.
// Claude reads the code; it does not run it, and the page says so next to every review.
import type { Lang, Problem } from './content/types.ts'
import { javaMethodHeader } from './judge/java.ts'

interface TextUpdate {
  text: string
  delta: string
}

interface AskOptions {
  onText?: (update: TextUpdate) => void
  signal?: AbortSignal
  modelTier?: 'default' | 'complex' | 'quick'
}

type Ask = (input: string, options?: AskOptions) => Promise<{ text: string; truncated: boolean }>

declare global {
  interface Window {
    claude?: { use: (name: string) => Promise<unknown> }
  }
}

let asking: Promise<Ask | null> | undefined

/** The function that asks Claude, or null where the page has no such ability. Resolved once per page load. */
export function reviewer(): Promise<Ask | null> {
  asking ??= (async () => {
    const host = window.claude
    if (!host || typeof host.use !== 'function') return null
    try {
      const ask = await host.use('sample')
      return typeof ask === 'function' ? (ask as Ask) : null
    } catch {
      return null
    }
  })()
  return asking
}

export function reviewPrompt(problem: Problem, lang: Lang, code: string, lastVerdict: string | null): string {
  const ladder = problem.ladder.map((s, i) => `${i + 1}. ${s.name}: ${s.time} time, ${s.space} space`).join('\n')
  const header = lang === 'java' ? javaMethodHeader(problem) : `function ${problem.signature.name}(${problem.signature.params.map((p) => p.name).join(', ')})`
  return [
    'You are reviewing a learner\'s solution to a coding interview problem. The learner wants to reach the best time and space complexity on their own.',
    'Rules: be direct and brief. Do not write a corrected solution. Do not include any code longer than one short line. Do not run the code; reason about it.',
    'Reply in plain text with exactly these four labelled parts, one or two sentences each:',
    'Correctness: whether it handles the examples and edge cases, naming one specific input that breaks it if there is one.',
    'Time: the complexity of this code and the line or loop that sets it.',
    'Space: the extra memory this code uses and what uses it.',
    'Next step: one hint toward the target approach, or "You are at the target." if it already is.',
    '',
    `Problem: ${problem.title}`,
    problem.statement.join('\n'),
    `Constraints: ${problem.constraints.join('; ')}`,
    `Required signature: ${header}`,
    `Target: ${problem.target.time} time, ${problem.target.space} space`,
    'Known approaches, slowest to fastest:',
    ladder,
    lastVerdict ? `The page's own judge reported: ${lastVerdict}` : 'The code has not been run by the page\'s judge yet.',
    '',
    `The learner's ${lang === 'java' ? 'Java' : 'JavaScript'} code:`,
    code,
  ].join('\n')
}

export type ReviewState =
  | { status: 'idle' }
  | { status: 'thinking' }
  | { status: 'writing'; text: string }
  | { status: 'done'; text: string }
  | { status: 'failed'; message: string; text: string }

/** What to tell the learner for each failure the platform documents. */
export function reviewFailure(error: unknown): { message: string; hide: boolean } {
  const code = typeof error === 'object' && error !== null ? (error as { code?: unknown }).code : undefined
  switch (code) {
    case 'not_granted':
      return { message: 'Review needs your permission to use Claude from this page.', hide: true }
    case 'rate_limited':
    case 'queue_overflow':
      return { message: 'Too many reviews at once. Wait a moment and ask again.', hide: false }
    case 'prompt_too_large':
      return { message: 'This code is too long to review in one go.', hide: false }
    case 'cancelled':
      return { message: 'Review stopped.', hide: false }
    case 'sampling_disabled':
    case 'capability_disabled':
    case 'capability_removed':
    case 'not_declared':
      return { message: 'Review is not available for this page.', hide: true }
    default:
      return { message: 'Claude could not finish the review. Try again in a moment.', hide: false }
  }
}
