// Comparing and displaying answers. Answers from both languages arrive as plain JSON values:
// numbers, booleans, strings (a Java char is a one-character string) and nested arrays.
import type { Compare } from '../content/types.ts'

export function deepEqual(a: unknown, b: unknown): boolean {
  if (a === b) return true
  if (Array.isArray(a) && Array.isArray(b)) {
    if (a.length !== b.length) return false
    for (let i = 0; i < a.length; i++) if (!deepEqual(a[i], b[i])) return false
    return true
  }
  return false
}

function approxEqual(a: unknown, b: unknown): boolean {
  if (typeof a === 'number' && typeof b === 'number') {
    if (!Number.isFinite(a) || !Number.isFinite(b)) return a === b
    return Math.abs(a - b) <= 1e-5 * Math.max(1, Math.abs(a), Math.abs(b))
  }
  if (Array.isArray(a) && Array.isArray(b)) {
    if (a.length !== b.length) return false
    for (let i = 0; i < a.length; i++) if (!approxEqual(a[i], b[i])) return false
    return true
  }
  return deepEqual(a, b)
}

/** Sort key that orders numbers numerically and everything else by its JSON text. */
function byValue(x: unknown, y: unknown): number {
  if (typeof x === 'number' && typeof y === 'number') return x - y
  const a = JSON.stringify(x)
  const b = JSON.stringify(y)
  return a < b ? -1 : a > b ? 1 : 0
}

function sameMultiset(a: unknown, b: unknown): boolean {
  if (!Array.isArray(a) || !Array.isArray(b) || a.length !== b.length) return false
  return deepEqual([...a].sort(byValue), [...b].sort(byValue))
}

function sortInner(v: unknown): unknown {
  if (!Array.isArray(v)) return v
  return v.map((inner) => (Array.isArray(inner) ? [...inner].sort(byValue) : inner))
}

export function compareAnswers(mode: Compare, actual: unknown, expected: unknown): boolean {
  switch (mode) {
    case 'exact':
      return deepEqual(actual, expected)
    case 'approx':
      return approxEqual(actual, expected)
    case 'anyOrder':
      return sameMultiset(actual, expected)
    case 'anyOrderNested':
      return sameMultiset(sortInner(actual), sortInner(expected))
  }
}

/** A short, readable form of a value for the results panel. Long arrays and strings are cut in the middle. */
export function preview(v: unknown, budget = 260): string {
  const text = render(v, budget)
  return text.length <= budget * 2 ? text : text.slice(0, budget * 2) + ' ...'
}

function render(v: unknown, budget: number): string {
  if (v === undefined) return 'nothing'
  if (typeof v === 'string') {
    if (v.length <= 80) return JSON.stringify(v)
    return `${JSON.stringify(v.slice(0, 48))} ... ${JSON.stringify(v.slice(-12))} (${v.length} characters)`
  }
  if (!Array.isArray(v)) {
    try {
      return JSON.stringify(v) ?? String(v)
    } catch {
      return String(v)
    }
  }
  const flat = v.every((x) => !Array.isArray(x))
  const head = flat ? 14 : 5
  const tail = flat ? 3 : 1
  if (v.length <= head + tail + 1) return `[${v.map((x) => render(x, budget)).join(', ')}]`
  const first = v.slice(0, head).map((x) => render(x, budget))
  const last = v.slice(-tail).map((x) => render(x, budget))
  return `[${first.join(', ')}, ... , ${last.join(', ')}] (${v.length} items)`
}
