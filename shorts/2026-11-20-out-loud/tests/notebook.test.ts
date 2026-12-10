import { describe, expect, it } from 'vitest'
import { EXAMPLES_KEPT, PHRASES_KEPT, dropPhrase, emptyNotebook, hasPhrase, keepPhrase, rankedPatterns, readNotebook, recordAnswer } from '../src/notebook.ts'
import type { Fix } from '../src/tutor.ts'

const fix = (pattern: Fix['pattern'], said = 'said', better = 'better'): Fix => ({ said, better, why: 'why', pattern })

describe('recordAnswer', () => {
  it('counts each fix under its pattern and counts the answer once', () => {
    const notebook = recordAnswer(emptyNotebook(), [fix('agreement'), fix('agreement'), fix('article')], 1)
    expect(notebook.answers).toBe(1)
    expect(notebook.patterns.agreement?.count).toBe(2)
    expect(notebook.patterns.article?.count).toBe(1)
  })

  it('counts an answer with nothing to fix', () => {
    expect(recordAnswer(emptyNotebook(), [], 1)).toMatchObject({ answers: 1, patterns: {} })
  })

  it('keeps counting but holds only the newest examples', () => {
    let notebook = emptyNotebook()
    for (let i = 0; i < EXAMPLES_KEPT + 4; i++) notebook = recordAnswer(notebook, [fix('tense', `said ${i}`)], i)
    expect(notebook.patterns.tense?.count).toBe(EXAMPLES_KEPT + 4)
    expect(notebook.patterns.tense?.examples).toHaveLength(EXAMPLES_KEPT)
    expect(notebook.patterns.tense?.examples[0].said).toBe(`said ${EXAMPLES_KEPT + 3}`)
  })

  it('does not change the notebook it was given', () => {
    const before = recordAnswer(emptyNotebook(), [fix('tense')], 1)
    const copy = structuredClone(before)
    recordAnswer(before, [fix('tense'), fix('plural')], 2)
    expect(before).toEqual(copy)
  })
})

describe('rankedPatterns', () => {
  it('lists the mistakes that came back most first', () => {
    let notebook = recordAnswer(emptyNotebook(), [fix('article'), fix('tense'), fix('tense')], 1)
    notebook = recordAnswer(notebook, [fix('tense'), fix('filler'), fix('article')], 2)
    expect(rankedPatterns(notebook).map((p) => [p.id, p.count])).toEqual([
      ['tense', 3],
      ['article', 2],
      ['filler', 1],
    ])
  })
})

describe('phrases', () => {
  it('keeps a phrase once, whatever its capitals, newest first', () => {
    let notebook = keepPhrase(emptyNotebook(), { phrase: 'the trade-off is', example: 'a' }, 1)
    notebook = keepPhrase(notebook, { phrase: 'The Trade-off Is ', example: 'b' }, 2)
    notebook = keepPhrase(notebook, { phrase: 'at a high level', example: 'c' }, 3)
    expect(notebook.phrases.map((p) => p.phrase)).toEqual(['at a high level', 'the trade-off is'])
    expect(hasPhrase(notebook, 'AT A HIGH LEVEL')).toBe(true)
  })

  it('drops a phrase', () => {
    const notebook = dropPhrase(keepPhrase(emptyNotebook(), { phrase: 'in memory', example: 'a' }, 1), 'In memory')
    expect(notebook.phrases).toEqual([])
  })

  it('holds a bounded number of phrases', () => {
    let notebook = emptyNotebook()
    for (let i = 0; i < PHRASES_KEPT + 5; i++) notebook = keepPhrase(notebook, { phrase: `phrase ${i}`, example: 'e' }, i)
    expect(notebook.phrases).toHaveLength(PHRASES_KEPT)
  })
})

describe('readNotebook', () => {
  it('reads back what was written', () => {
    const notebook = keepPhrase(recordAnswer(emptyNotebook(), [fix('vague')], 5), { phrase: 'because', example: 'e' }, 6)
    expect(readNotebook(JSON.parse(JSON.stringify(notebook)))).toEqual(notebook)
  })

  it('refuses stored data it does not understand, so the page never overwrites it', () => {
    expect(readNotebook({ version: 2, answers: 0, patterns: {}, phrases: [] })).toBeNull()
    expect(readNotebook({ version: 1, answers: 0, patterns: { 'not-a-pattern': { count: 1, examples: [] } }, phrases: [] })).toBeNull()
    expect(readNotebook(undefined)).toBeNull()
  })
})
