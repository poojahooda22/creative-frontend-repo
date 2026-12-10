// Seeded input generator for the efficiency tests. The same seed gives the same data in the browser,
// in Node and across runs, so the JavaScript and Java judges always see identical inputs.

export class Gen {
  private s: number

  constructor(seed: number) {
    this.s = seed | 0
  }

  /** mulberry32: a float in [0, 1). */
  next(): number {
    this.s = (this.s + 0x6d2b79f5) | 0
    let t = Math.imul(this.s ^ (this.s >>> 15), 1 | this.s)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }

  /** An integer in [lo, hi], both ends included. */
  int(lo: number, hi: number): number {
    return lo + Math.floor(this.next() * (hi - lo + 1))
  }

  ints(n: number, lo: number, hi: number): number[] {
    const a = new Array<number>(n)
    for (let i = 0; i < n; i++) a[i] = this.int(lo, hi)
    return a
  }

  /** Ascending, duplicates allowed. */
  sorted(n: number, lo: number, hi: number): number[] {
    return this.ints(n, lo, hi).sort((x, y) => x - y)
  }

  /** Strictly increasing, starting at `start`, each step between 1 and `maxGap`. */
  increasing(n: number, start: number, maxGap: number): number[] {
    const a = new Array<number>(n)
    let v = start
    for (let i = 0; i < n; i++) {
      a[i] = v
      v += this.int(1, maxGap)
    }
    return a
  }

  /** The numbers 1..n in random order. */
  perm(n: number): number[] {
    const a = new Array<number>(n)
    for (let i = 0; i < n; i++) a[i] = i + 1
    return this.shuffle(a)
  }

  shuffle<T>(a: T[]): T[] {
    for (let i = a.length - 1; i > 0; i--) {
      const j = this.int(0, i)
      const t = a[i]
      a[i] = a[j]
      a[j] = t
    }
    return a
  }

  str(n: number, alphabet = 'abcdefghijklmnopqrstuvwxyz'): string {
    const parts = new Array<string>(n)
    for (let i = 0; i < n; i++) parts[i] = alphabet[this.int(0, alphabet.length - 1)]
    return parts.join('')
  }

  matrix(rows: number, cols: number, lo: number, hi: number): number[][] {
    const m = new Array<number[]>(rows)
    for (let r = 0; r < rows; r++) m[r] = this.ints(cols, lo, hi)
    return m
  }

  pick<T>(a: readonly T[]): T {
    return a[this.int(0, a.length - 1)]
  }
}

/** A stable seed for one efficiency test of one problem (FNV-1a over the id, mixed with the index). */
export function seedFor(id: string, index: number): number {
  let h = 0x811c9dc5
  for (let i = 0; i < id.length; i++) {
    h ^= id.charCodeAt(i)
    h = Math.imul(h, 16777619)
  }
  return (h ^ Math.imul(index + 1, 0x9e3779b1)) | 0
}
