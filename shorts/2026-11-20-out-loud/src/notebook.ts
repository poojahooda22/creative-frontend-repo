// The notebook: which mistakes keep coming back, and the phrases the learner chose to keep.
// It is one document in the artifact's store, under the viewer's own private path, so it follows the
// learner across devices. Where the store is not offered, it lasts for the visit and the page says so.
import { useEffect, useRef, useState } from 'react'
import { z } from 'zod'
import { PATTERN_IDS, type PatternId } from './content.ts'
import { use, type DocRef, type Unsubscribe } from './host.ts'
import type { Fix, Phrase } from './tutor.ts'

/** Recent examples kept per mistake. The count keeps growing; the examples are a window. */
export const EXAMPLES_KEPT = 6
/** Kept phrases. Bounded so the document stays far below the store's size limit. */
export const PHRASES_KEPT = 120

const notebookSchema = z.object({
  version: z.literal(1),
  /** Answers the tutor has marked. */
  answers: z.number().int().nonnegative(),
  patterns: z.partialRecord(
    z.enum(PATTERN_IDS),
    z.object({
      count: z.number().int().nonnegative(),
      examples: z.array(z.object({ said: z.string(), better: z.string(), at: z.number() })),
    }),
  ),
  phrases: z.array(z.object({ phrase: z.string(), example: z.string(), at: z.number() })),
})

export type Notebook = z.infer<typeof notebookSchema>

export function emptyNotebook(): Notebook {
  return { version: 1, answers: 0, patterns: {}, phrases: [] }
}

/** A stored notebook, or null when the stored data is not one this page understands. */
export function readNotebook(data: unknown): Notebook | null {
  const parsed = notebookSchema.safeParse(data)
  return parsed.success ? parsed.data : null
}

export function recordAnswer(notebook: Notebook, fixes: Fix[], at: number): Notebook {
  const patterns = { ...notebook.patterns }
  for (const fix of fixes) {
    const entry = patterns[fix.pattern] ?? { count: 0, examples: [] }
    patterns[fix.pattern] = {
      count: entry.count + 1,
      examples: [{ said: fix.said, better: fix.better, at }, ...entry.examples].slice(0, EXAMPLES_KEPT),
    }
  }
  return { ...notebook, answers: notebook.answers + 1, patterns }
}

const samePhrase = (a: string, b: string): boolean => a.trim().toLowerCase() === b.trim().toLowerCase()

export function hasPhrase(notebook: Notebook, phrase: string): boolean {
  return notebook.phrases.some((kept) => samePhrase(kept.phrase, phrase))
}

export function keepPhrase(notebook: Notebook, phrase: Phrase, at: number): Notebook {
  if (hasPhrase(notebook, phrase.phrase)) return notebook
  return { ...notebook, phrases: [{ ...phrase, at }, ...notebook.phrases].slice(0, PHRASES_KEPT) }
}

export function dropPhrase(notebook: Notebook, phrase: string): Notebook {
  return { ...notebook, phrases: notebook.phrases.filter((kept) => !samePhrase(kept.phrase, phrase)) }
}

export interface RankedPattern {
  id: PatternId
  count: number
  examples: { said: string; better: string; at: number }[]
}

/** The mistakes that came up, most frequent first. */
export function rankedPatterns(notebook: Notebook): RankedPattern[] {
  return PATTERN_IDS.flatMap((id) => {
    const entry = notebook.patterns[id]
    return entry && entry.count > 0 ? [{ id, ...entry }] : []
  }).sort((a, b) => b.count - a.count)
}

// Keeping it

export type NotebookStatus =
  /** Waiting for the store's copy. */
  | 'loading'
  /** Still waiting after ten seconds. Notes made meanwhile are added when it answers. */
  | 'slow'
  | 'saved'
  /** No store in this view: the notebook lasts until the page closes. */
  | 'visit-only'
  /** The stored copy is not one this page understands. It is left untouched. */
  | 'unreadable'
  | 'save-failed'

type Change = (notebook: Notebook) => Notebook

interface Store {
  doc: DocRef | null
  /** Changes made before the store confirmed its copy; applied on top of it when it does. */
  queued: Change[]
  confirmed: boolean
  writing: boolean
  /** The newest state waiting for the write in flight to finish. One write at a time per document. */
  next: Notebook | null
  /** Never write: there is no store, or its copy could not be read. */
  frozen: boolean
}

const SLOW_AFTER_MS = 10_000

export function useNotebook(): { notebook: Notebook; status: NotebookStatus; change: (change: Change) => void } {
  const [notebook, setNotebook] = useState(emptyNotebook)
  const [status, setStatus] = useState<NotebookStatus>('loading')
  const current = useRef(notebook)
  const store = useRef<Store>({ doc: null, queued: [], confirmed: false, writing: false, next: null, frozen: false })

  const show = (next: Notebook): void => {
    current.current = next
    setNotebook(next)
  }

  const write = (next: Notebook): void => {
    const s = store.current
    const doc = s.doc
    if (!doc) return
    s.next = next
    if (s.writing) return
    s.writing = true
    void (async () => {
      try {
        while (s.next) {
          const data = s.next
          s.next = null
          await doc.set(data)
        }
        setStatus('saved')
      } catch {
        // The notes stay in the page; the next change writes the whole notebook again.
        s.next = null
        setStatus('save-failed')
      } finally {
        s.writing = false
      }
    })()
  }

  useEffect(() => {
    const s = store.current
    let cancelled = false
    let unsubscribe: Unsubscribe | undefined
    let slow: ReturnType<typeof setTimeout> | undefined

    // What is on screen already includes every change made so far, so only the bookkeeping changes here.
    const visitOnly = (reason: NotebookStatus): void => {
      s.frozen = true
      s.queued = []
      setStatus(reason)
    }

    void (async () => {
      const [db, user] = await Promise.all([use('db'), use('user')])
      const id = user ? await user.id() : null
      if (cancelled) return
      if (!db || !id) return visitOnly('visit-only')

      s.doc = db.doc(`data/users/${id}/notebook`)
      // The store may stay silent while it cannot be reached. After ten seconds the page says so and keeps listening.
      slow = setTimeout(() => setStatus((was) => (was === 'loading' ? 'slow' : was)), SLOW_AFTER_MS)
      unsubscribe = s.doc.onSnapshot(
        (snapshot) => {
          if (snapshot.metadata.hasPendingWrites) return
          const stored = snapshot.exists ? readNotebook(snapshot.data()) : emptyNotebook()
          if (!stored) {
            clearTimeout(slow)
            return visitOnly('unreadable')
          }
          // A local change is on its way to the store; the snapshot that follows it carries both.
          if (s.writing || s.next) return
          if (snapshot.metadata.fromCache && !s.confirmed) {
            // A copy from an earlier visit: good for reading, not yet safe to write on top of.
            show(s.queued.reduce((nb, change) => change(nb), stored))
            return
          }
          clearTimeout(slow)
          const queued = s.queued
          s.queued = []
          s.confirmed = true
          const merged = queued.reduce((nb, change) => change(nb), stored)
          show(merged)
          setStatus('saved')
          if (queued.length > 0) write(merged)
        },
        () => {
          clearTimeout(slow)
          visitOnly('visit-only')
        },
      )
    })()

    return () => {
      cancelled = true
      unsubscribe?.()
      clearTimeout(slow)
    }
    // Subscribes once for the life of the page. `show` and `write` only touch refs and state setters.
  }, [])

  const change = (apply: Change): void => {
    const s = store.current
    if (s.frozen) return show(apply(current.current))
    if (!s.confirmed) {
      s.queued.push(apply)
      return show(apply(current.current))
    }
    const next = apply(current.current)
    show(next)
    write(next)
  }

  return { notebook, status, change }
}
