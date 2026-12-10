import { describe, expect, it } from 'vitest'
import { countWords, findFillers, flagSpans, markChanges, measure, toLines, wordsPerMinute } from '../src/speech.ts'

describe('counting', () => {
  it('counts words', () => {
    expect(countWords('  the server   handles requests ')).toBe(4)
    expect(countWords('   ')).toBe(0)
  })

  it('gives a pace only when there is enough speech to be fair', () => {
    expect(wordsPerMinute(60, 30)).toBe(120)
    expect(wordsPerMinute(60, 9)).toBeNull()
    expect(wordsPerMinute(14, 30)).toBeNull()
    expect(wordsPerMinute(60, null)).toBeNull()
  })

  it('measures a spoken answer and leaves the clock out of a typed one', () => {
    const text = Array.from({ length: 40 }, () => 'word').join(' ')
    expect(measure(text, 20_000)).toEqual({ words: 40, seconds: 20, wpm: 120, fillers: [] })
    expect(measure(text, null)).toEqual({ words: 40, seconds: null, wpm: null, fillers: [] })
  })

  it('reports no time for under a second of listening', () => {
    expect(measure('one two three', 400).seconds).toBeNull()
    expect(measure('one two three', 1400).seconds).toBe(1)
  })
})

describe('findFillers', () => {
  it('counts fillers, repeats included, most frequent first', () => {
    expect(findFillers('So basically, um um, the cache is, you know, basically a map. I mean it.')).toEqual([
      { word: 'um', count: 2 },
      { word: 'basically', count: 2 },
      { word: 'you know', count: 1 },
      { word: 'i mean', count: 1 },
    ])
  })

  it('does not count words that are correct English in a technical sentence', () => {
    expect(findFillers('systems like Redis are a kind of cache so the server answers faster')).toEqual([])
    expect(findFillers('the server and the number of users')).toEqual([])
  })
})

describe('flagSpans', () => {
  it('flags each quote where it occurs, whatever its capitals', () => {
    expect(flagSpans('So the Server handle it and it is fast', ['the server handle', 'it is fast'])).toEqual([
      { text: 'So ', flagged: false },
      { text: 'the Server handle', flagged: true },
      { text: ' it and ', flagged: false },
      { text: 'it is fast', flagged: true },
    ])
  })

  it('leaves a quote that does not occur unflagged, and does not flag overlapping stretches twice', () => {
    expect(flagSpans('the cache is full', ['not in there'])).toEqual([{ text: 'the cache is full', flagged: false }])
    expect(flagSpans('a b c d', ['a b c', 'b c d'])).toEqual([
      { text: 'a b c', flagged: true },
      { text: ' d', flagged: false },
    ])
  })

  it('flags the second occurrence when the first is already taken', () => {
    expect(flagSpans('it is it is', ['it is', 'it is']).filter((span) => span.flagged)).toHaveLength(2)
  })
})

describe('markChanges', () => {
  const changed = (words: { word: string; changed: boolean }[]) => words.filter((w) => w.changed).map((w) => w.word)

  it('marks the words to drop and the words that are new', () => {
    const marked = markChanges('load balancer is distribute the requests', 'a load balancer distributes the requests')
    expect(changed(marked.said)).toEqual(['is', 'distribute'])
    expect(changed(marked.better)).toEqual(['a', 'distributes'])
  })

  it('does not treat capitals or punctuation as a change', () => {
    const marked = markChanges('the server handle requests', 'The server handles requests.')
    expect(changed(marked.said)).toEqual(['handle'])
    expect(changed(marked.better)).toEqual(['handles'])
  })

  it('handles an empty side', () => {
    expect(markChanges('', 'new words')).toEqual({ said: [], better: [{ word: 'new', changed: true }, { word: 'words', changed: true }] })
  })
})

describe('toLines', () => {
  it('passes a short text through', () => {
    expect(toLines('Say it again.')).toBe('Say it again.')
  })

  it('cuts a long text at sentence ends into lines the voice accepts', () => {
    const sentence = 'This sentence is here to fill the line with words. '
    const lines = toLines(sentence.repeat(90))
    expect(Array.isArray(lines)).toBe(true)
    if (!Array.isArray(lines)) return
    expect(lines.length).toBeGreaterThan(1)
    for (const line of lines) {
      expect(line.text.length).toBeLessThanOrEqual(2000)
      expect(line.text.endsWith('.')).toBe(true)
    }
    expect(lines.map((line) => line.text).join(' ')).toBe(sentence.repeat(90).trim())
  })
})
