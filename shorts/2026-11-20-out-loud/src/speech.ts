// What the page measures by itself about one spoken answer, and the word-level marking of a fix.
// Everything here is counted from the transcript and the clock. Nothing is an opinion.

export interface Filler {
  word: string
  count: number
}

export interface SpeechStats {
  words: number
  /** Seconds the microphone was listening. Null for an answer that was typed or edited by hand. */
  seconds: number | null
  /** Words per minute over the listening time. Null when the answer is too short to give a fair number. */
  wpm: number | null
  fillers: Filler[]
}

export function countWords(text: string): number {
  const trimmed = text.trim()
  return trimmed ? trimmed.split(/\s+/).length : 0
}

/** Below these, one long pause or one miscount moves the pace too far to be worth showing. */
const MIN_SECONDS_FOR_PACE = 10
const MIN_WORDS_FOR_PACE = 15

export function wordsPerMinute(words: number, seconds: number | null): number | null {
  if (seconds === null || seconds < MIN_SECONDS_FOR_PACE || words < MIN_WORDS_FOR_PACE) return null
  return Math.round((words / seconds) * 60)
}

// Only words that are fillers nearly every time they are spoken. "Like", "so", "kind of" and "sort of" are
// left out on purpose: "systems like Redis", "so the cache is full" and "what kind of database" are correct
// English, and counting them would mislabel good sentences. The tutor judges those in context.
const FILLERS = ['um', 'umm', 'uh', 'uhh', 'er', 'hmm', 'basically', 'actually', 'literally', 'you know', 'i mean']

export function findFillers(text: string): Filler[] {
  const spoken = text.toLowerCase().replace(/[^a-z' ]+/g, ' ').replace(/\s+/g, ' ')
  const found: Filler[] = []
  for (const word of FILLERS) {
    const count = spoken.match(new RegExp(`\\b${word}\\b`, 'g'))?.length ?? 0
    if (count > 0) found.push({ word, count })
  }
  return found.sort((a, b) => b.count - a.count)
}

export function measure(text: string, listenedMs: number | null): SpeechStats {
  const words = countWords(text)
  // Under a second of listening is a slip of the key, not a time worth reporting.
  const seconds = listenedMs === null || listenedMs < 1000 ? null : Math.round(listenedMs / 1000)
  return { words, seconds, wpm: wordsPerMinute(words, seconds), fillers: findFillers(text) }
}

/** The voice takes at most this many characters in one line. */
const LINE_LIMIT = 2000

/** A text as the voice accepts it: as it is when short, otherwise as lines cut at sentence ends. */
export function toLines(text: string): string | { text: string }[] {
  if (text.length <= LINE_LIMIT) return text
  const lines: string[] = []
  let line = ''
  for (const sentence of text.match(/[^.!?]+[.!?]*\s*/g) ?? [text]) {
    if (line && line.length + sentence.length > LINE_LIMIT) {
      lines.push(line.trim())
      line = ''
    }
    line += sentence
  }
  if (line.trim()) lines.push(line.trim())
  return lines.map((part) => ({ text: part.slice(0, LINE_LIMIT) }))
}

export interface Span {
  text: string
  flagged: boolean
}

/**
 * Splits a transcript into plain and flagged stretches. Each quote is flagged where it first occurs
 * without overlapping an earlier one. A quote that does not occur word for word is left unflagged.
 */
export function flagSpans(text: string, quotes: string[]): Span[] {
  const haystack = text.toLowerCase()
  const ranges: [number, number][] = []
  for (const quote of quotes) {
    const needle = quote.trim().toLowerCase()
    if (!needle) continue
    for (let at = haystack.indexOf(needle); at !== -1; at = haystack.indexOf(needle, at + 1)) {
      const end = at + needle.length
      if (ranges.every(([start, stop]) => end <= start || at >= stop)) {
        ranges.push([at, end])
        break
      }
    }
  }
  ranges.sort((a, b) => a[0] - b[0])
  const spans: Span[] = []
  let cursor = 0
  for (const [start, stop] of ranges) {
    if (start > cursor) spans.push({ text: text.slice(cursor, start), flagged: false })
    spans.push({ text: text.slice(start, stop), flagged: true })
    cursor = stop
  }
  if (cursor < text.length) spans.push({ text: text.slice(cursor), flagged: false })
  return spans
}

// Marking a fix

export interface MarkedWord {
  word: string
  /** Whether this word is absent from the other sentence. */
  changed: boolean
}

const bare = (word: string): string => word.toLowerCase().replace(/[^a-z0-9']/g, '')

/**
 * Compares two sentences word by word and marks what differs: the words to drop in the first and the
 * words that are new in the second. Punctuation and capitals are not differences, because a transcript
 * has neither.
 */
export function markChanges(said: string, better: string): { said: MarkedWord[]; better: MarkedWord[] } {
  const a = said.split(/\s+/).filter(Boolean)
  const b = better.split(/\s+/).filter(Boolean)
  const keyA = a.map(bare)
  const keyB = b.map(bare)

  // Longest common subsequence, filled from the end so the walk below can run forwards.
  const rows = a.length + 1
  const cols = b.length + 1
  const lcs = new Uint16Array(rows * cols)
  for (let i = a.length - 1; i >= 0; i--) {
    for (let j = b.length - 1; j >= 0; j--) {
      lcs[i * cols + j] = keyA[i] === keyB[j] ? lcs[(i + 1) * cols + j + 1] + 1 : Math.max(lcs[(i + 1) * cols + j], lcs[i * cols + j + 1])
    }
  }

  const markedA: MarkedWord[] = []
  const markedB: MarkedWord[] = []
  let i = 0
  let j = 0
  while (i < a.length && j < b.length) {
    if (keyA[i] === keyB[j]) {
      markedA.push({ word: a[i++], changed: false })
      markedB.push({ word: b[j++], changed: false })
    } else if (lcs[(i + 1) * cols + j] >= lcs[i * cols + j + 1]) {
      markedA.push({ word: a[i++], changed: true })
    } else {
      markedB.push({ word: b[j++], changed: true })
    }
  }
  while (i < a.length) markedA.push({ word: a[i++], changed: true })
  while (j < b.length) markedB.push({ word: b[j++], changed: true })
  return { said: markedA, better: markedB }
}
