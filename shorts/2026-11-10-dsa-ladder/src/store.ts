// What the page remembers: code per problem and language, progress, and a few view choices.
// Kept in this browser's localStorage under a versioned, validated schema.
import { useSyncExternalStore } from 'react'
import { z } from 'zod'
import type { Lang } from './content/types.ts'

const STORAGE_KEY = 'dsaLadder.v1'
const UNREADABLE_KEY = 'dsaLadder.v1.unreadable'
const SAVE_DELAY_MS = 400

const langSchema = z.enum(['java', 'js'])

const progressSchema = z.object({
  /** attempted: ran or submitted. correct: every correctness test passed. optimal: the large inputs passed too. */
  status: z.enum(['attempted', 'correct', 'optimal']),
  lang: langSchema,
  /** When the current status was first reached, in epoch milliseconds. */
  at: z.number(),
  submissions: z.number().int().min(0),
})

const revealedSchema = z.object({
  hints: z.number().int().min(0),
  ladder: z.boolean(),
  solution: z.boolean(),
})

const savedSchema = z.object({
  v: z.literal(1),
  lang: langSchema,
  last: z.string().nullable(),
  /** Keyed by `${problemId}:${lang}`. Only code the learner has changed is stored. */
  code: z.record(z.string(), z.string()),
  progress: z.record(z.string(), progressSchema),
  revealed: z.record(z.string(), revealedSchema),
  listOpen: z.boolean(),
  hideSolved: z.boolean(),
  /** Share of the width the problem pane takes next to the code pane. */
  split: z.number().min(0.25).max(0.7),
})

export type Saved = z.infer<typeof savedSchema>
export type ProblemProgress = z.infer<typeof progressSchema>
export type Revealed = z.infer<typeof revealedSchema>
export type Status = ProblemProgress['status']

export const NOTHING_REVEALED: Revealed = { hints: 0, ladder: false, solution: false }

function fresh(): Saved {
  return {
    v: 1,
    // Java where it can run (the local app), JavaScript where only that can (the published page).
    lang: 'java',
    last: null,
    code: {},
    progress: {},
    revealed: {},
    listOpen: true,
    hideSolved: false,
    split: 0.46,
  }
}

function load(): Saved {
  let raw: string | null
  try {
    raw = localStorage.getItem(STORAGE_KEY)
  } catch {
    // Storage is blocked (a private window, a preview). The page still works; nothing is kept.
    return fresh()
  }
  if (raw === null) return fresh()
  try {
    const parsed = savedSchema.safeParse(JSON.parse(raw))
    if (parsed.success) return parsed.data
  } catch {
    // Falls through to the backup below.
  }
  // Never drop what could not be read: keep it aside so it can be recovered by hand.
  try {
    localStorage.setItem(UNREADABLE_KEY, raw)
  } catch {
    // Nothing more can be done without storage.
  }
  return fresh()
}

let state: Saved = load()
const listeners = new Set<() => void>()
let saveTimer: number | undefined
/** False once a write has failed, so the page can say that nothing is being kept. */
let storageWorks = true

function write(): void {
  window.clearTimeout(saveTimer)
  saveTimer = undefined
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
    storageWorks = true
  } catch {
    storageWorks = false
  }
}

export function update(change: (s: Saved) => Saved): void {
  const next = change(state)
  if (next === state) return
  state = next
  for (const listener of listeners) listener()
  window.clearTimeout(saveTimer)
  saveTimer = window.setTimeout(write, SAVE_DELAY_MS)
}

/** Writes pending changes now. Called when the page is being hidden or closed. */
export function flush(): void {
  if (saveTimer !== undefined) write()
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

export function useSaved(): Saved {
  return useSyncExternalStore(subscribe, () => state)
}

export function isStorageWorking(): boolean {
  return storageWorks
}

export function codeKey(problemId: string, lang: Lang): string {
  return `${problemId}:${lang}`
}

const RANK: Record<Status, number> = { attempted: 1, correct: 2, optimal: 3 }

/** Everything saved, as text that `importSaved` in another browser can read. */
export function exportSaved(): string {
  return JSON.stringify(state)
}

export type ImportResult = { ok: true; problems: number } | { ok: false; reason: string }

/**
 * Merges progress exported from another browser into this one. The better status of each problem is kept,
 * imported code replaces the code here for the same problem and language, and view choices are left alone.
 */
export function importSaved(text: string): ImportResult {
  let raw: unknown
  try {
    raw = JSON.parse(text)
  } catch {
    return { ok: false, reason: 'That text is not complete. Copy the whole export and paste it again.' }
  }
  const parsed = savedSchema.safeParse(raw)
  if (!parsed.success) return { ok: false, reason: 'That text is not a DSA Ladder export.' }
  const incoming = parsed.data
  update((s) => {
    const progress = { ...s.progress }
    for (const [id, theirs] of Object.entries(incoming.progress)) {
      const mine = progress[id]
      if (!mine) progress[id] = theirs
      else if (RANK[theirs.status] > RANK[mine.status]) progress[id] = { ...theirs, submissions: Math.max(mine.submissions, theirs.submissions) }
      else progress[id] = { ...mine, submissions: Math.max(mine.submissions, theirs.submissions) }
    }
    const revealed = { ...s.revealed }
    for (const [id, theirs] of Object.entries(incoming.revealed)) {
      const mine = revealed[id] ?? NOTHING_REVEALED
      revealed[id] = { hints: Math.max(mine.hints, theirs.hints), ladder: mine.ladder || theirs.ladder, solution: mine.solution || theirs.solution }
    }
    return { ...s, progress, revealed, code: { ...s.code, ...incoming.code } }
  })
  return { ok: true, problems: Object.keys(incoming.progress).length }
}

/** Records an attempt. A status only ever moves up. */
export function recordAttempt(problemId: string, lang: Lang, reached: Status, submitted: boolean): void {
  update((s) => {
    const before = s.progress[problemId]
    const improved = !before || RANK[reached] > RANK[before.status]
    const next: ProblemProgress = {
      status: improved ? reached : before.status,
      lang: improved ? lang : before.lang,
      at: improved ? Date.now() : before.at,
      submissions: (before?.submissions ?? 0) + (submitted ? 1 : 0),
    }
    return { ...s, progress: { ...s.progress, [problemId]: next } }
  })
}
