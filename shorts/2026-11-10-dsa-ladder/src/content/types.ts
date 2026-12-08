// The shape of a problem. Everything the page shows and everything the judge runs comes from one of these.
import type { Gen } from '../judge/gen.ts'

export type Difficulty = 'Easy' | 'Medium' | 'Hard'
export type ConceptId = 'arrays' | 'arraylist' | 'strings'
export type Lang = 'java' | 'js'

/** The value types a function may take or return. Each has a Java form and a JavaScript form. */
export type ValueType =
  | 'int'
  | 'long'
  | 'double'
  | 'boolean'
  | 'char'
  | 'String'
  | 'int[]'
  | 'char[]'
  | 'String[]'
  | 'int[][]'
  | 'char[][]'
  | 'List<Integer>'
  | 'List<String>'
  | 'List<List<Integer>>'
  | 'List<List<String>>'

export interface Param {
  name: string
  type: ValueType
}

/** The function the learner writes. The name and parameters are the same in both languages. */
export interface Signature {
  name: string
  params: Param[]
  returns: ValueType | 'void'
}

/**
 * Which value is the answer: what the function returns, an argument it edits in place,
 * or both as the pair [returned, argument].
 */
export type Answer = { from: 'return' } | { from: 'arg'; index: number } | { from: 'both'; index: number }

/**
 * How an answer is compared with the expected one.
 * - exact: same values in the same order
 * - anyOrder: the top-level list may be in any order
 * - anyOrderNested: a list of lists where neither the outer nor the inner order matters
 * - approx: numbers within 1e-5
 */
export type Compare = 'exact' | 'anyOrder' | 'anyOrderNested' | 'approx'

/** A worked example. It is shown in the statement and is also what Run executes. */
export interface Example {
  args: unknown[]
  expected: unknown
  explain?: string
}

/** A correctness test that Submit runs. `note` names the edge it covers. */
export interface TestCase {
  args: unknown[]
  expected: unknown
  note?: string
}

/**
 * An efficiency test: a large input built from a seeded generator, so both languages get the same data.
 * The expected answer comes from the reference solution. `limitMs` is set so the slower approach fails.
 */
export interface ScaleCase {
  label: string
  make: (g: Gen) => unknown[]
  limitMs?: number
}

export interface Step {
  name: string
  time: string
  space: string
  idea: string
}

export interface ProblemLink {
  site: 'LeetCode' | 'GeeksforGeeks' | 'HackerRank'
  url: string
}

/** A worked example from a linked platform's own statement, in this page's shapes. Run and Submit execute it. */
export interface PlatformCase {
  site: ProblemLink['site']
  /** The example's number on that site, starting at 1. */
  n: number
  args: unknown[]
  expected: unknown
}

export interface Problem {
  /** Stable id, used in saved progress. LeetCode ids are `lc<number>`; others are `gfg-<slug>` or `hr-<slug>`. */
  id: string
  title: string
  difficulty: Difficulty
  concept: ConceptId
  /** Id of the pattern group, from concepts.ts. */
  pattern: string
  links: ProblemLink[]
  /** One small tool beyond arrays and strings that the best solution uses, e.g. "HashMap". */
  needs?: string
  /** One entry per paragraph. Inline `code` and **bold** are allowed; an entry starting with "- " is a list item. */
  statement: string[]
  examples: Example[]
  /** The examples the linked platforms show. The registry fills this from platform-cases.ts; problem files leave it out. */
  platform?: PlatformCase[]
  constraints: string[]
  signature: Signature
  answer?: Answer
  compare?: Compare
  /** Turns the raw answer into the form that is compared, e.g. the first k items of an edited array. */
  view?: (answer: unknown, args: unknown[]) => unknown
  /** Replaces the comparison when several answers are valid. Returns true, or the reason it is wrong. */
  check?: (args: unknown[], actual: unknown, expected: unknown) => true | string
  tests: TestCase[]
  scale: ScaleCase[]
  target: { time: string; space: string }
  /** Approaches from the first one that works to the best one. */
  ladder: Step[]
  hints: string[]
  /** Reference solutions at the target complexity. */
  solutions: { java: string; js: string }
  /** A correct but slower JavaScript solution. The build uses it to prove the efficiency tests reject it. */
  slow?: string
  /** Why the best approach is correct, in two or three sentences. */
  why: string
}

/** Where a technique runs in real software. Written and sourced separately from the problem. */
export interface ProductionNote {
  /** One line naming the kind of system. */
  where: string
  /** How the technique is used there and why its cost matters at scale. */
  how: string
  sources: { label: string; url: string }[]
}

export interface PatternGroup {
  id: string
  concept: ConceptId
  name: string
  why: string
}

export interface Concept {
  id: ConceptId
  name: string
  blurb: string
}
