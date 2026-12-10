// Proves the problem set: every problem is complete, both reference solutions pass every test,
// and the efficiency tests reject the slower approach. Set LADDER_ONLY=lc15,lc75 to check a few problems.
// The examples taken from the linked platforms are part of every plan, so both reference solutions run them too.
import { describe, expect, test } from 'vitest'
import { patterns, problems } from '../src/content/index.ts'
import { platformCases } from '../src/content/platform-cases.ts'
import type { Problem } from '../src/content/types.ts'
import { javaMethodHeader } from '../src/judge/java.ts'
import { judgeCase, planCases, viewAnswer, type PlannedCase } from '../src/judge/verdict.ts'
import { preview } from '../src/judge/values.ts'
import { runJavaInPage } from './support/java-page.ts'
import { runJavaOnJdk, runJsInVm } from './support/run.ts'

const only = process.env.LADDER_ONLY?.split(',').map((s) => s.trim())
const list = only ? problems.filter((p) => only.includes(p.id)) : problems
const withSlow = list.filter((p) => p.slow)

const ASCII = /^[\x20-\x7e\n]*$/

function texts(p: Problem): string[] {
  return [
    p.title,
    ...p.statement,
    ...p.constraints,
    ...p.hints,
    p.why,
    ...p.examples.map((e) => e.explain ?? ''),
    ...p.tests.map((t) => t.note ?? ''),
    ...p.scale.map((s) => s.label),
    ...p.ladder.flatMap((s) => [s.name, s.time, s.space, s.idea]),
    p.target.time,
    p.target.space,
    p.solutions.java,
    p.solutions.js,
    p.slow ?? '',
  ]
}

/** The reference JavaScript answers for the efficiency tests, in comparable form. */
function expectedFor(p: Problem, plan: PlannedCase[]): unknown[] {
  const scale = plan.filter((c) => c.kind === 'scale')
  const raw = runJsInVm(
    p,
    p.solutions.js,
    scale.map((c) => c.args),
  )
  let s = 0
  return plan.map((c) => {
    if (c.kind !== 'scale') return c.expected
    const r = raw[s++]
    if (r.state !== 'done' || !r.ok) throw new Error(`${p.id}: the JavaScript reference failed on "${c.label}": ${r.error ?? r.state}`)
    const viewed = viewAnswer(p, r.out, c.args)
    if ('failure' in viewed) throw new Error(`${p.id}: the reference answer for "${c.label}" did not pass the problem's view`)
    return viewed.value
  })
}

function describeFailure(label: string, r: ReturnType<typeof judgeCase>): string {
  return `${label}: ${r.status}${r.message ? ` (${r.message})` : ''}\n  input    ${preview(r.args)}\n  expected ${preview(r.expected)}\n  actual   ${preview(r.actual)}`
}

describe('problem data', () => {
  test('ids are unique', () => {
    const ids = problems.map((p) => p.id)
    expect(new Set(ids).size).toBe(ids.length)
  })

  test.each(list)('$id is complete', (p) => {
    expect(p.id).toMatch(/^(lc\d+|gfg-[a-z0-9-]+|hr-[a-z0-9-]+)$/)
    const pattern = patterns.find((g) => g.id === p.pattern)
    expect(pattern, `unknown pattern ${p.pattern}`).toBeDefined()
    expect(pattern?.concept).toBe(p.concept)
    expect(p.links.length).toBeGreaterThan(0)
    for (const link of p.links) expect(link.url).toMatch(/^https:\/\/(leetcode\.com|www\.geeksforgeeks\.org|www\.hackerrank\.com)\//)
    expect(p.statement.join(' ').length).toBeGreaterThan(80)
    expect(p.examples.length).toBeGreaterThanOrEqual(2)
    expect(p.tests.length).toBeGreaterThanOrEqual(4)
    expect(p.scale.length).toBeGreaterThanOrEqual(1)
    expect(p.constraints.length).toBeGreaterThan(0)
    expect(p.hints.length).toBeGreaterThanOrEqual(2)
    expect(p.ladder.length).toBeGreaterThanOrEqual(2)
    expect(p.ladder[p.ladder.length - 1].time.startsWith(p.target.time), 'the last ladder step is the target').toBe(true)
    expect(p.why.length).toBeGreaterThan(60)
    for (const text of texts(p)) {
      expect(ASCII.test(text), `plain ASCII only, found: ${text.replace(/[\x20-\x7e\n]/g, '').slice(0, 20)}`).toBe(true)
      expect(text.includes('\t'), 'no tab characters').toBe(false)
    }
    const arity = p.signature.params.length
    for (const c of [...p.examples, ...p.tests]) expect(c.args.length).toBe(arity)
    for (const param of p.signature.params) expect(param.name).toMatch(/^[a-z][A-Za-z0-9]*$/)
    expect(p.solutions.java).toContain('class Solution')
    expect(p.solutions.java).toContain(javaMethodHeader(p))
    expect(p.solutions.js).toMatch(new RegExp(`function ${p.signature.name}\\(`))
    if (p.slow) expect(p.slow).toMatch(new RegExp(`function ${p.signature.name}\\(`))
    if (p.signature.returns === 'void') expect(p.answer?.from, 'a void function needs answer.from = arg').toBe('arg')
  })
})

/**
 * Problems that run no example from a linked platform, each with the reason.
 * Single examples that are left out are listed, with their reasons, in scripts/platform-cases.manual.json.
 */
const NO_PLATFORM_CASE: Record<string, string> = {}

describe('platform examples', () => {
  test('the generated file and the exceptions name only known problems', () => {
    const ids = new Set(problems.map((p) => p.id))
    expect(Object.keys(platformCases).filter((id) => !ids.has(id))).toEqual([])
    expect(Object.keys(NO_PLATFORM_CASE).filter((id) => !ids.has(id))).toEqual([])
  })

  test.each(list)('$id runs the examples its platforms show', (p) => {
    const cases = p.platform ?? []
    expect(cases, 'the registry fills platform from the generated file').toEqual(platformCases[p.id] ?? [])
    if (p.id in NO_PLATFORM_CASE) {
      expect(cases.length, `listed as an exception (${NO_PLATFORM_CASE[p.id]}) but it has platform cases: remove it from NO_PLATFORM_CASE`).toBe(0)
      return
    }
    expect(cases.length, 'no platform case: run node scripts/build-platform-cases.mjs, or add the id to NO_PLATFORM_CASE with the reason').toBeGreaterThan(0)
    const sites = p.links.map((l) => l.site)
    const seen = new Set<string>()
    for (const c of cases) {
      const name = `${c.site} example ${c.n}`
      expect(sites, `${name} comes from a site the problem does not link`).toContain(c.site)
      expect(Number.isInteger(c.n) && c.n >= 1, `${name}: n counts from 1`).toBe(true)
      expect(seen.has(name), `${name} is listed twice`).toBe(false)
      seen.add(name)
      expect(c.args.length, `${name}: one argument per parameter`).toBe(p.signature.params.length)
    }
  })
})

describe('JavaScript reference solutions', () => {
  test.each(list)('$id', (p) => {
    const plan = planCases(p, 'submit')
    const raw = runJsInVm(
      p,
      p.solutions.js,
      plan.map((c) => c.args),
    )
    const expected = expectedFor(p, plan)
    const failures: string[] = []
    plan.forEach((c, i) => {
      const r = judgeCase(p, c, raw[i], expected[i])
      if (r.status !== 'pass') failures.push(describeFailure(c.label, r))
      // Leave room for a slower machine: the reference must use well under the limit.
      else if (c.limitMs !== undefined && r.ms > c.limitMs * 0.5) failures.push(`${c.label}: the reference took ${Math.round(r.ms)} ms of a ${c.limitMs} ms limit`)
    })
    expect(failures, failures.join('\n')).toEqual([])
  })
})

describe.concurrent('Java reference solutions', () => {
  test.each(list)(
    '$id',
    async (p) => {
      const plan = planCases(p, 'submit')
      const expected = expectedFor(p, plan)
      const outcome = await runJavaOnJdk(
        p,
        p.solutions.java,
        plan.map((c) => c.args),
        plan.map((c) => c.capMs),
      )
      expect(outcome.compiled, outcome.compilerOutput).toBe(true)
      const failures: string[] = []
      plan.forEach((c, i) => {
        const r = judgeCase(p, c, outcome.cases[i], expected[i])
        if (r.status !== 'pass') failures.push(describeFailure(c.label, r))
        else if (c.limitMs !== undefined && r.ms > c.limitMs * 0.6) failures.push(`${c.label}: the reference took ${Math.round(r.ms)} ms of a ${c.limitMs} ms limit`)
      })
      expect(failures, failures.join('\n')).toEqual([])
    },
    120_000,
  )
})

// The published page has no JDK. It compiles Java itself, so the same solutions must pass there too,
// and well inside the time limits: the page's compiled code is slower than the JDK's.
describe("Java reference solutions in the page's own compiler", () => {
  test.each(list)(
    '$id',
    (p) => {
      const plan = planCases(p, 'submit')
      const expected = expectedFor(p, plan)
      const outcome = runJavaInPage(
        p,
        p.solutions.java,
        plan.map((c) => c.args),
      )
      if (!outcome.compiled) throw new Error(`the page's compiler refused the reference solution:\n${outcome.text}`)
      const failures: string[] = []
      plan.forEach((c, i) => {
        const r = judgeCase(p, c, outcome.cases[i], expected[i])
        if (r.status !== 'pass') failures.push(describeFailure(c.label, r))
        else if (c.limitMs !== undefined && r.ms > c.limitMs * 0.5) failures.push(`${c.label}: the reference took ${Math.round(r.ms)} ms of a ${c.limitMs} ms limit`)
      })
      expect(failures, failures.join('\n')).toEqual([])
    },
    120_000,
  )
})

describe('efficiency tests reject the slower approach', () => {
  test.each(withSlow)(
    '$id',
    (p) => {
      const slow = p.slow as string
      const plan = planCases(p, 'submit')
      const correctness = plan.filter((c) => c.kind !== 'scale')
      const raw = runJsInVm(
        p,
        slow,
        correctness.map((c) => c.args),
      )
      const failures: string[] = []
      correctness.forEach((c, i) => {
        const r = judgeCase(p, c, raw[i], c.expected)
        if (r.status !== 'pass') failures.push(describeFailure(`slow solution, ${c.label}`, r))
      })
      expect(failures, failures.join('\n')).toEqual([])

      // At least one efficiency test must take the slow solution clearly past its limit.
      const scale = plan.filter((c) => c.kind === 'scale')
      const times: string[] = []
      let rejected = false
      for (const c of scale) {
        const limit = c.limitMs as number
        const [r] = runJsInVm(p, slow, [c.args], limit * 2.5)
        times.push(`${c.label}: ${r.state === 'timeout' ? `over ${Math.round(r.ms)}` : Math.round(r.ms)} ms, limit ${limit} ms`)
        if (r.state === 'timeout' || r.ms > limit * 1.5) {
          rejected = true
          break
        }
      }
      expect(rejected, `no efficiency test rejects the slow solution\n${times.join('\n')}`).toBe(true)
    },
    120_000,
  )
})
