// Proves the page's own Java compiler against the real JDK. Every program in tests/java-corpus was run
// on JDK 21 and its behaviour recorded (scripts/record-java-corpus.mjs); here the same programs go through
// the page's compiler and must behave the same. Set JAVAC_ONLY=part-of-a-name to run a few.
import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, test } from 'vitest'
import { runMain } from './support/java-page.ts'

const corpus = join(import.meta.dirname, 'java-corpus')
const only = process.env.JAVAC_ONLY

function programs(kind: string): string[] {
  const dir = join(corpus, kind)
  if (!existsSync(dir)) return []
  return readdirSync(dir)
    .filter((f) => f.endsWith('.java'))
    .map((f) => f.slice(0, -5))
    .filter((name) => !only || `${kind}/${name}`.includes(only))
    .sort()
}

const read = (kind: string, file: string): string => readFileSync(join(corpus, kind, file), 'utf8').replace(/\r\n/g, '\n')

/** The first line where two texts differ, with a little context, so a failure names one behaviour. */
function firstDifference(actual: string, expected: string): string {
  const a = actual.split('\n')
  const e = expected.split('\n')
  for (let i = 0; i < Math.max(a.length, e.length); i++) {
    if (a[i] !== e[i]) return `line ${i + 1}\n  JDK:  ${JSON.stringify(e[i])}\n  page: ${JSON.stringify(a[i])}`
  }
  return 'no difference'
}

describe('programs that run', () => {
  test.each(programs('run'))('%s', (name) => {
    const outcome = runMain(read('run', `${name}.java`))
    if (!outcome.compiled) throw new Error(`the page's compiler refused it: line ${outcome.line}: ${outcome.message}`)
    const { out, error } = outcome.result
    if (error) throw new Error(`it threw ${error.exception}: ${error.message} at line ${error.line}\nprinted before that:\n${out.slice(-400)}`)
    const expected = read('run', `${name}.out`)
    expect(out === expected, firstDifference(out, expected)).toBe(true)
  })
})

/** How many representable doubles lie between two numbers: 0 for equal, 1 for neighbours. */
function unitsApart(a: number, b: number): number {
  const view = new DataView(new ArrayBuffer(8))
  // Reading the bits as a signed whole number puts the doubles in order, once negatives are mirrored.
  const rank = (x: number): bigint => {
    view.setFloat64(0, x)
    const raw = view.getBigInt64(0)
    return raw < 0n ? -(raw & 0x7fff_ffff_ffff_ffffn) : raw
  }
  const d = rank(a) - rank(b)
  return Number(d < 0n ? -d : d)
}

// Java lets Math.log, exp, pow, sin and the like be off by one unit in the last place, and the JDK and a
// browser engine do not always land on the same side. These programs print many such values: every
// number must be the JDK's or its direct neighbour, and everything else must be the same text.
describe('programs whose maths may differ in the last place', () => {
  test.each(programs('close'))('%s', (name) => {
    const outcome = runMain(read('close', `${name}.java`))
    if (!outcome.compiled) throw new Error(`the page's compiler refused it: line ${outcome.line}: ${outcome.message}`)
    const { out, error } = outcome.result
    if (error) throw new Error(`it threw ${error.exception}: ${error.message} at line ${error.line}`)
    const mine = out.split(/\s+/)
    const jdk = read('close', `${name}.out`).split(/\s+/)
    expect(mine.length, 'how many values were printed').toBe(jdk.length)
    const far: string[] = []
    let neighbours = 0
    jdk.forEach((want, i) => {
      const got = mine[i]
      if (got === want) return
      const a = Number(got)
      const b = Number(want)
      if (got !== '' && want !== '' && Number.isFinite(a) && Number.isFinite(b) && unitsApart(a, b) === 1) neighbours++
      else far.push(`value ${i}: JDK ${want}, page ${got}`)
    })
    expect(far, `${neighbours} of ${jdk.length} values are the JDK's neighbour; these are further off`).toEqual([])
  })
})

interface Thrown {
  exception: string
  message: string | null
  line: number | null
  out: string
}

// The JDK builds a NullPointerException's message from the bytecode ("<local1>" is null), which the page cannot know.
const MESSAGE_VARIES = new Set(['NullPointerException', 'StackOverflowError'])

describe('programs that throw', () => {
  test.each(programs('throw'))('%s', (name) => {
    const expected = JSON.parse(read('throw', `${name}.json`)) as Thrown
    const outcome = runMain(read('throw', `${name}.java`))
    if (!outcome.compiled) throw new Error(`the page's compiler refused it: line ${outcome.line}: ${outcome.message}`)
    const { out, error } = outcome.result
    if (!error) throw new Error(`it ended normally. Printed:\n${out}`)
    expect(error.exception, `${error.exception}: ${error.message}`).toBe(expected.exception)
    if (!MESSAGE_VARIES.has(expected.exception)) expect(error.message).toBe(expected.message)
    expect(error.line, 'the line the exception is reported at').toBe(expected.line)
    expect(out).toBe(expected.out)
  })
})

interface Refused {
  line: number
  message: string
}

describe('programs javac refuses', () => {
  test.each(programs('compile-fail'))('%s', (name) => {
    const expected = JSON.parse(read('compile-fail', `${name}.json`)) as Refused
    const outcome = runMain(read('compile-fail', `${name}.java`))
    if (outcome.compiled) throw new Error(`the page's compiler accepted it. javac says: line ${expected.line}: ${expected.message}`)
    expect(outcome.line, `the page says: ${outcome.message}\njavac says:    ${expected.message}`).toBe(expected.line)
    // The same words as javac's first line, so a message met here reads the same on any other judge.
    expect(outcome.message.split('\n')[0]).toBe(expected.message)
  })
})
