// The tutor: what Claude is told, and how its reply is read.
// Claude is reached through the viewer with no system prompt, so the standing instructions travel as the
// first user turn of every call. The reply comes back as three tagged parts, so that the spoken part can
// start playing while the written notes are still arriving.
import { z } from 'zod'
import { PATTERNS, PATTERN_IDS, modeById, type ModeId, type PatternId, type Prompt } from './content.ts'
import type { SampleMessage } from './host.ts'

export interface Fix {
  said: string
  better: string
  why: string
  pattern: PatternId
}

export interface Phrase {
  phrase: string
  example: string
}

export interface Reply {
  /** What the tutor says out loud. Empty when the reply could not be read at all. */
  say: string
  fixes: Fix[]
  /** The learner's answer the way a strong candidate would say it. */
  stronger: string
  phrases: Phrase[]
  /** One sentence when the learner said something technically wrong, otherwise null. */
  tech: string | null
  /** Whether both written parts arrived in a readable form. */
  notes: 'complete' | 'partial' | 'missing'
}

export interface SessionConfig {
  mode: ModeId
  prompt: Prompt
}

/** One earlier turn, as Claude needs to see it again. */
export type HistoryTurn =
  | { role: 'you'; text: string; words: number; seconds: number | null; typed: boolean; retry: boolean }
  | { role: 'tutor'; raw: string | null }

/** How many earlier turns travel with each call. Older ones are dropped; the instructions never are. */
export const HISTORY_TURNS = 20

const EXAMPLE = `<fixes>
[{"said": "the client are sending many request", "better": "the client sends many requests", "why": "One client takes a verb with an s, and many requests needs an s too.", "pattern": "agreement"}]
</fixes>
<say>
Good, you started with the problem before the solution. One fix. Instead of the client are sending many request, say the client sends many requests. Now tell me, what happens to the extra requests?
</say>
<more>
{"stronger": "A rate limiter protects a service from too many requests. It counts the requests from each client in a time window. When a client goes over the limit, the service rejects the extra requests.", "phrases": [{"phrase": "to protect the service", "example": "We add a rate limiter to protect the service from sudden traffic."}], "tech": null}
</more>`

export function instructions(session: SessionConfig, maxFixes: number): string {
  const mode = modeById(session.mode)
  const patterns = PATTERN_IDS.map((id) => `  ${id}: ${PATTERNS[id].meaning}`).join('\n')
  return [
    'You are a speaking coach in a live voice conversation with a software engineer who is preparing for interviews at large technology companies. The engineer knows the technical material. What they are practising is saying it out loud in clear English: sentence structure, word choice and the order of ideas. English is not their first language.',
    '',
    'Everything the learner sends is a speech-to-text transcript of what they said, unless it is marked as typed.',
    '- Ignore punctuation, capital letters and spelling. Nobody speaks those.',
    '- When a word looks like a mishearing of a technical term (for example "cash" for "cache", "radius" for "Redis", "sequel" for "SQL", "charting" for "sharding"), assume they said the right term. Never correct it.',
    '- Judge only what was spoken: grammar, word choice, sentence length, filler words, and whether the ideas came in a clear order.',
    '',
    'How you coach',
    '- Use simple words and short sentences yourself. No idioms. No grammar terms: say "the verb needs an s", not "third person singular".',
    '- Be warm and direct, like a senior engineer helping a colleague. Do not flatter. Say one true good thing only when something was good.',
    `- Choose the fixes that matter most for being understood in an interview, at most ${maxFixes} per answer. When the answer was clear, give none. Never invent a problem.`,
    '- In "said", copy a short span of the learner\'s own words, 3 to 12 words, exactly as the transcript has them. In "better", say the same thing correctly. Keep their meaning and their technical content.',
    '- When they say something technically wrong, say so in "tech" in one sentence. When the technical content is fine, "tech" is null. Do not teach material they did not ask about.',
    '- When they stop half way, or lose the words, help them finish the thought.',
    '',
    mode.coaching(session.prompt),
    '',
    `You opened the session by saying: ${mode.opener(session.prompt)}`,
    '',
    'Reply format',
    'Reply with exactly these three tagged parts, in this order, and nothing outside them.',
    '',
    '<fixes> holds a JSON array, empty when there is nothing to fix. Each item is {"said", "better", "why", "pattern"}. "why" is one short sentence in simple words. "pattern" is exactly one of:',
    patterns,
    '',
    '<say> holds what you say out loud next, at most 60 words. A voice reads it, so write plain sentences only: no lists, no markdown, no quotation marks, no symbols. First one sentence that reacts to what they said. Then the single most useful fix, spoken naturally, in the form: Instead of this, say that. Then one question or one instruction that moves the conversation forward.',
    '',
    '<more> holds a JSON object {"stronger", "phrases", "tech"}. "stronger" is the learner\'s whole answer said the way a strong candidate would say it: the same ideas and the same technical content, in 2 to 5 short sentences of simple words. It is a model for them to repeat, so keep it easy to say. "phrases" is an array of 0 to 2 items {"phrase", "example"}: short phrases that interviewers expect and that would have helped in this answer, each with an example sentence that fits what they were saying.',
    '',
    'An example of the shape, from another session:',
    EXAMPLE,
  ].join('\n')
}

function answerHeader(turn: Extract<HistoryTurn, { role: 'you' }>): string {
  const lines: string[] = []
  if (turn.typed) lines.push('[Typed answer]')
  else if (turn.seconds !== null) lines.push(`[Spoken answer: ${turn.words} words in ${turn.seconds} seconds]`)
  else lines.push('[Spoken answer]')
  if (turn.retry) {
    lines.push(
      '[The learner is saying their previous answer again to practise it. Compare it with the earlier attempt: say what got better and what is still wrong, then move the conversation forward.]',
    )
  }
  return lines.join('\n')
}

/** The turns for one call: the instructions, then the recent conversation, ending on the learner's newest answer. */
export function buildMessages(session: SessionConfig, turns: HistoryTurn[], maxFixes: number): SampleMessage[] {
  const messages: SampleMessage[] = [{ role: 'user', content: instructions(session, maxFixes) }]
  for (const turn of turns.slice(-HISTORY_TURNS)) {
    if (turn.role === 'you') messages.push({ role: 'user', content: `${answerHeader(turn)}\n${turn.text}` })
    // A tutor turn that failed has no reply to show again; the two answers around it then read as one.
    else if (turn.raw) messages.push({ role: 'assistant', content: turn.raw })
  }
  return messages
}

// Reading the reply

interface Section {
  body: string
  closed: boolean
}

function section(text: string, tag: string): Section | null {
  const open = text.indexOf(`<${tag}>`)
  if (open === -1) return null
  const start = open + tag.length + 2
  const close = text.indexOf(`</${tag}>`, start)
  if (close !== -1) return { body: text.slice(start, close), closed: true }
  // Still arriving: the tail may hold the first characters of the closing tag.
  return { body: text.slice(start).replace(/<\/?[a-z]*$/, ''), closed: false }
}

const tidy = (text: string): string => text.replace(/\s+/g, ' ').trim()

/** What can be shown while the reply is still arriving. */
export function readStream(text: string): { say: string; sayDone: boolean } {
  const say = section(text, 'say')
  return say ? { say: tidy(say.body), sayDone: say.closed } : { say: '', sayDone: false }
}

/** The JSON value inside a part, allowing for a code fence or a stray sentence around it. Undefined when there is none. */
function looseJson(body: string): unknown {
  const first = body.search(/[[{]/)
  const last = Math.max(body.lastIndexOf(']'), body.lastIndexOf('}'))
  if (first === -1 || last <= first) return undefined
  try {
    return JSON.parse(body.slice(first, last + 1))
  } catch {
    // Model output that is not JSON is an expected outcome here; the caller reports it as unread notes.
    return undefined
  }
}

const boundedText = (max: number) => z.string().transform(tidy).pipe(z.string().min(1).max(max))

const sameWords = (a: string, b: string): boolean => a.toLowerCase().replace(/[^a-z0-9 ]/g, '') === b.toLowerCase().replace(/[^a-z0-9 ]/g, '')

const fixSchema = z
  .object({
    said: boundedText(400),
    better: boundedText(400),
    why: z.string().transform(tidy).catch(''),
    pattern: z.enum(PATTERN_IDS).catch('other'),
  })
  // A fix that changes no word is not a fix, and must not use up one of the answer's slots.
  .refine((fix) => !sameWords(fix.said, fix.better))

const phraseSchema = z.object({ phrase: boundedText(120), example: boundedText(400) })

const moreSchema = z.object({
  stronger: z.string().transform(tidy).catch(''),
  phrases: z.array(z.unknown()).catch([]),
  tech: z.string().transform(tidy).nullable().catch(null),
})

/** Keeps the items that have the right shape and drops the rest, so one bad item does not cost the whole list. */
function keepValid<T>(items: unknown[], schema: z.ZodType<T>, limit: number): T[] {
  const kept: T[] = []
  for (const item of items) {
    const parsed = schema.safeParse(item)
    if (parsed.success) kept.push(parsed.data)
    if (kept.length === limit) break
  }
  return kept
}

export function readReply(raw: string, maxFixes: number): Reply {
  const say = section(raw, 'say')
  const fixesJson = looseJson(section(raw, 'fixes')?.body ?? '')
  const moreParsed = moreSchema.safeParse(looseJson(section(raw, 'more')?.body ?? ''))

  const fixesRead = Array.isArray(fixesJson)
  const fixes = fixesRead ? keepValid(fixesJson, fixSchema, maxFixes) : []
  const more = moreParsed.success ? moreParsed.data : null
  const tech = more?.tech && !/^(null|none|n\/a)$/i.test(more.tech) ? more.tech : null

  // A reply with no tags at all is still something the tutor said; show it and speak it as such.
  const untagged = !say && !/<\/?(fixes|say|more)>/.test(raw)

  return {
    say: say ? tidy(say.body) : untagged ? tidy(raw) : '',
    fixes,
    stronger: more?.stronger ?? '',
    phrases: more ? keepValid(more.phrases, phraseSchema, 2) : [],
    tech,
    notes: fixesRead && more ? 'complete' : fixesRead || more ? 'partial' : 'missing',
  }
}
