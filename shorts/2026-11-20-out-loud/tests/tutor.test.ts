import { describe, expect, it } from 'vitest'
import { MODES } from '../src/content.ts'
import { HISTORY_TURNS, buildMessages, instructions, readReply, readStream, type HistoryTurn, type SessionConfig } from '../src/tutor.ts'

const session: SessionConfig = { mode: 'explain', prompt: { id: 'caching', title: 'Caching' } }

const you = (text: string, extra: Partial<Extract<HistoryTurn, { role: 'you' }>> = {}): HistoryTurn => ({
  role: 'you',
  text,
  words: text.split(' ').length,
  seconds: 12,
  typed: false,
  retry: false,
  ...extra,
})

const FULL = `<fixes>
[{"said": "the cache are store data", "better": "the cache stores data", "why": "One cache takes a verb with an s.", "pattern": "agreement"}]
</fixes>
<say>
Good start. Instead of the cache are store data, say the cache stores data. What happens when it is full?
</say>
<more>
{"stronger": "A cache stores hot data in memory.", "phrases": [{"phrase": "in memory", "example": "We keep it in memory."}], "tech": null}
</more>`

describe('instructions', () => {
  it('names every mode and carries the opening line', () => {
    for (const mode of MODES) {
      const text = instructions({ mode: mode.id, prompt: mode.prompts[0] }, 3)
      expect(text).toContain(mode.opener(mode.prompts[0]))
      expect(text).toContain('at most 3 per answer')
    }
  })

  it('opens every mode with a line a voice can read: no symbols that would be spoken', () => {
    for (const mode of MODES) {
      for (const prompt of mode.prompts) expect(mode.opener(prompt)).toMatch(/^[A-Za-z0-9 ,.?'-]+$/)
    }
  })
})

describe('buildMessages', () => {
  it('starts with the instructions and ends on the newest answer', () => {
    const messages = buildMessages(session, [{ role: 'tutor', raw: null }, you('caching is store the data')], 3)
    expect(messages[0].role).toBe('user')
    expect(messages[0].content).toContain('speaking coach')
    expect(messages).toHaveLength(2)
    expect(messages[1]).toEqual({ role: 'user', content: '[Spoken answer: 5 words in 12 seconds]\ncaching is store the data' })
  })

  it('sends an earlier reply back as Claude wrote it and skips one that failed', () => {
    const messages = buildMessages(session, [you('first'), { role: 'tutor', raw: FULL }, you('second'), { role: 'tutor', raw: null }, you('third')], 3)
    expect(messages.map((m) => m.role)).toEqual(['user', 'user', 'assistant', 'user', 'user'])
    expect(messages[2].content).toBe(FULL)
  })

  it('marks a typed answer and a second try', () => {
    const [, typed, again] = buildMessages(session, [you('typed one', { typed: true }), you('again', { retry: true })], 3)
    expect(typed.content.startsWith('[Typed answer]\n')).toBe(true)
    expect(again.content).toContain('saying their previous answer again')
  })

  it('drops the oldest turns of a long session but never the instructions', () => {
    const turns = Array.from({ length: 60 }, (_, i) => you(`answer ${i}`))
    const messages = buildMessages(session, turns, 3)
    expect(messages).toHaveLength(HISTORY_TURNS + 1)
    expect(messages[0].content).toContain('speaking coach')
    expect(messages[messages.length - 1].content).toContain('answer 59')
  })
})

describe('readStream', () => {
  it('shows nothing until the spoken part begins', () => {
    expect(readStream('<fixes>\n[{"said": "a"')).toEqual({ say: '', sayDone: false })
  })

  it('shows the spoken part as it grows and hides a half-written closing tag', () => {
    expect(readStream('<fixes>[]</fixes>\n<say>\nGood start. Instead')).toEqual({ say: 'Good start. Instead', sayDone: false })
    expect(readStream('<fixes>[]</fixes>\n<say>\nGood start.\n</sa')).toEqual({ say: 'Good start.', sayDone: false })
  })

  it('reports the spoken part complete once its tag closes, before the notes arrive', () => {
    expect(readStream('<fixes>[]</fixes><say>Good start.</say>\n<more>{"stron')).toEqual({ say: 'Good start.', sayDone: true })
  })
})

describe('readReply', () => {
  it('reads a complete reply', () => {
    const reply = readReply(FULL, 3)
    expect(reply.notes).toBe('complete')
    expect(reply.say).toBe('Good start. Instead of the cache are store data, say the cache stores data. What happens when it is full?')
    expect(reply.fixes).toEqual([{ said: 'the cache are store data', better: 'the cache stores data', why: 'One cache takes a verb with an s.', pattern: 'agreement' }])
    expect(reply.stronger).toBe('A cache stores hot data in memory.')
    expect(reply.phrases).toEqual([{ phrase: 'in memory', example: 'We keep it in memory.' }])
    expect(reply.tech).toBeNull()
  })

  it('reads JSON wrapped in a code fence', () => {
    const reply = readReply('<fixes>\n```json\n[]\n```\n</fixes><say>Clear answer.</say><more>```json\n{"stronger": "S.", "phrases": [], "tech": "A cache is not durable."}\n```</more>', 3)
    expect(reply.notes).toBe('complete')
    expect(reply.fixes).toEqual([])
    expect(reply.tech).toBe('A cache is not durable.')
  })

  it('keeps the good fixes, files an unknown pattern under other, and stops at the limit', () => {
    const fixes = JSON.stringify([
      { said: 'a b c', better: 'a b d', why: 'w', pattern: 'made-up' },
      { said: '', better: 'x', why: 'w', pattern: 'tense' },
      { said: 'same words', better: 'Same words.', why: 'w', pattern: 'tense' },
      { said: 'e f', better: 'e g', why: 'w', pattern: 'tense' },
      { said: 'h i', better: 'h j', why: 'w', pattern: 'article' },
    ])
    const reply = readReply(`<fixes>${fixes}</fixes><say>Hi.</say><more>{"stronger": "S.", "phrases": [], "tech": null}</more>`, 2)
    expect(reply.fixes.map((fix) => [fix.said, fix.pattern])).toEqual([
      ['a b c', 'other'],
      ['e f', 'tense'],
    ])
  })

  it('treats the word null as no technical problem', () => {
    expect(readReply('<fixes>[]</fixes><say>Hi.</say><more>{"stronger": "S.", "phrases": [], "tech": "null"}</more>', 3).tech).toBeNull()
  })

  it('reports notes that did not arrive in a readable form', () => {
    expect(readReply('<fixes>[]</fixes><say>Hi.</say><more>{"stronger": "cut off', 3).notes).toBe('partial')
    expect(readReply('<fixes>not json</fixes><say>Hi.</say>', 3).notes).toBe('missing')
  })

  it('still shows a reply that came with no tags, and shows nothing for one that lost its spoken part', () => {
    expect(readReply('Tell me more about the cache.', 3)).toMatchObject({ say: 'Tell me more about the cache.', notes: 'missing' })
    expect(readReply('<fixes>[]</fixes>', 3).say).toBe('')
  })
})
