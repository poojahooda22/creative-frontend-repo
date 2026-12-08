import { SidebarSimple } from '@phosphor-icons/react'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { evidence } from './content/evidence.ts'
import { concepts, patterns, problemById, problems } from './content/index.ts'
import { notes } from './content/production.ts'
import type { Lang } from './content/types.ts'
import { judge, type Report } from './judge/session.ts'
import { starterCode } from './judge/starter.ts'
import { reviewFailure, reviewPrompt, reviewer, type ReviewState } from './review.ts'
import type { RunMode } from './judge/verdict.ts'
import { NOTHING_REVEALED, codeKey, flush, isStorageWorking, recordAttempt, update, useSaved, type Revealed, type Status } from './store.ts'
import { Backup } from './ui/Backup.tsx'
import { ProblemList } from './ui/ProblemList.tsx'
import { ProblemPane } from './ui/ProblemPane.tsx'
import { WorkPane } from './ui/WorkPane.tsx'

type View = 'list' | 'problem' | 'code'

const NARROW = '(max-width: 900px)'
const MIN_SPLIT = 0.25
const MAX_SPLIT = 0.7

function idFromHash(): string | null {
  const id = window.location.hash.slice(1)
  return problemById.has(id) ? id : null
}

function useNarrow(): boolean {
  const [narrow, setNarrow] = useState(() => window.matchMedia(NARROW).matches)
  useEffect(() => {
    const query = window.matchMedia(NARROW)
    const onChange = (): void => setNarrow(query.matches)
    query.addEventListener('change', onChange)
    return () => query.removeEventListener('change', onChange)
  }, [])
  return narrow
}

/** The line to highlight in the editor for a report, if it names one. */
function lineOf(report: Report): number | null {
  if (report.kind === 'results') return report.errorLine
  if (report.kind === 'fatal') return report.line
  if (report.kind === 'compile') return report.diagnostics.find((d) => d.line !== null)?.line ?? null
  return null
}

export default function App() {
  const saved = useSaved()
  const narrow = useNarrow()
  const [currentId, setCurrentId] = useState(() => idFromHash() ?? (saved.last !== null && problemById.has(saved.last) ? saved.last : problems[0].id))
  const [view, setView] = useState<View>('problem')
  const [report, setReport] = useState<Report | null>(null)
  const [running, setRunning] = useState<string | null>(null)
  const [errorLine, setErrorLine] = useState<number | null>(null)
  const [jump, setJump] = useState(0)
  const [revision, setRevision] = useState(0)
  const [canReview, setCanReview] = useState(false)
  const [review, setReview] = useState<ReviewState>({ status: 'idle' })
  const run = useRef<AbortController | null>(null)
  const reviewRun = useRef<AbortController | null>(null)
  const bench = useRef<HTMLDivElement>(null)
  const dragging = useRef(false)

  const problem = problemById.get(currentId) ?? problems[0]
  const lang = saved.lang
  const key = codeKey(problem.id, lang)
  const starter = useMemo(() => starterCode(problem, lang), [problem, lang])
  const code = saved.code[key] ?? starter
  // The text to run is read at click time, so it is kept in a ref next to the stored copy.
  const latestCode = useRef(code)
  latestCode.current = code

  const stop = useCallback(() => {
    run.current?.abort()
    run.current = null
    setRunning(null)
  }, [])

  const stopReview = useCallback(() => {
    reviewRun.current?.abort()
  }, [])

  // A different problem or language starts clean: no stale verdict or review, nothing still running.
  useEffect(() => {
    stop()
    reviewRun.current?.abort()
    reviewRun.current = null
    setReport(null)
    setErrorLine(null)
    setReview({ status: 'idle' })
  }, [problem.id, lang, stop])

  useEffect(() => {
    let alive = true
    reviewer().then((ask) => {
      if (alive) setCanReview(ask !== null)
    })
    return () => {
      alive = false
    }
  }, [])

  useEffect(() => {
    const onHash = (): void => {
      const id = idFromHash()
      if (id) setCurrentId(id)
    }
    window.addEventListener('hashchange', onHash)
    return () => window.removeEventListener('hashchange', onHash)
  }, [])

  useEffect(() => {
    const onHide = (): void => {
      if (document.visibilityState === 'hidden') flush()
    }
    document.addEventListener('visibilitychange', onHide)
    window.addEventListener('pagehide', flush)
    return () => {
      document.removeEventListener('visibilitychange', onHide)
      window.removeEventListener('pagehide', flush)
    }
  }, [])

  const pick = useCallback((id: string) => {
    setCurrentId(id)
    setView('problem')
    if (window.location.hash.slice(1) !== id) window.location.hash = id
    update((s) => (s.last === id ? s : { ...s, last: id }))
  }, [])

  const onChange = useCallback(
    (next: string) => {
      latestCode.current = next
      update((s) => {
        if (next === starter) {
          if (!(key in s.code)) return s
          const { [key]: _unchanged, ...rest } = s.code
          return { ...s, code: rest }
        }
        return s.code[key] === next ? s : { ...s, code: { ...s.code, [key]: next } }
      })
    },
    [key, starter],
  )

  const reset = useCallback(() => {
    update((s) => {
      if (!(key in s.code)) return s
      const { [key]: _dropped, ...rest } = s.code
      return { ...s, code: rest }
    })
    setRevision((r) => r + 1)
    setReport(null)
    setErrorLine(null)
  }, [key])

  const start = useCallback(
    async (mode: RunMode) => {
      run.current?.abort()
      const controller = new AbortController()
      run.current = controller
      setErrorLine(null)
      setRunning(mode === 'run' ? 'Running the examples' : 'Running the tests')
      if (narrow) setView('code')
      const result = await judge(
        problem,
        lang,
        latestCode.current,
        mode,
        (p) => {
          if (run.current === controller) setRunning(p.label)
        },
        controller.signal,
      )
      if (run.current !== controller) return
      run.current = null
      setRunning(null)
      if (result === null) return
      setReport(result)
      setErrorLine(lineOf(result))
      if (result.kind === 'results') {
        const verdict = result.summary.verdict
        const reached: Status = mode === 'submit' && verdict === 'accepted' ? 'optimal' : mode === 'submit' && verdict === 'correct' ? 'correct' : 'attempted'
        recordAttempt(problem.id, lang, reached, mode === 'submit')
      } else if (result.kind === 'compile' || result.kind === 'fatal') {
        recordAttempt(problem.id, lang, 'attempted', mode === 'submit')
      }
    },
    [problem, lang, narrow],
  )

  const startReview = useCallback(async () => {
    const ask = await reviewer()
    if (!ask) return
    reviewRun.current?.abort()
    const controller = new AbortController()
    reviewRun.current = controller
    setReview({ status: 'thinking' })
    const judged =
      report?.kind === 'results'
        ? `${report.summary.verdict}, ${report.summary.passed} of ${report.summary.total} tests passed`
        : report?.kind === 'compile'
          ? 'compile error'
          : null
    try {
      const answer = await ask(reviewPrompt(problem, lang, latestCode.current, judged), {
        signal: controller.signal,
        onText: ({ text }) => {
          if (reviewRun.current === controller) setReview({ status: 'writing', text })
        },
      })
      if (reviewRun.current === controller) setReview({ status: 'done', text: answer.text })
    } catch (e) {
      if (reviewRun.current !== controller) return
      const failure = reviewFailure(e)
      if (failure.hide) setCanReview(false)
      const partial = typeof e === 'object' && e !== null && typeof (e as { text?: unknown }).text === 'string' ? (e as { text: string }).text : ''
      setReview({ status: 'failed', message: failure.message, text: partial })
    } finally {
      if (reviewRun.current === controller) reviewRun.current = null
    }
  }, [problem, lang, report])

  const setLang = useCallback((next: Lang) => update((s) => (s.lang === next ? s : { ...s, lang: next })), [])

  const reveal = useCallback(
    (change: Partial<Revealed>) => {
      update((s) => ({ ...s, revealed: { ...s.revealed, [problem.id]: { ...(s.revealed[problem.id] ?? NOTHING_REVEALED), ...change } } }))
    },
    [problem.id],
  )

  const jumpToLine = useCallback((line: number) => {
    setErrorLine(line)
    setJump((j) => j + 1)
  }, [])

  // While dragging, the split is written straight to a CSS variable. The store is updated once, on release.
  const splitFromPointer = (clientX: number): number | null => {
    const el = bench.current
    if (!el) return null
    const box = el.getBoundingClientRect()
    const listWidth = el.querySelector<HTMLElement>('.list')?.getBoundingClientRect().width ?? 0
    const usable = box.width - listWidth
    if (usable <= 0) return null
    return Math.min(MAX_SPLIT, Math.max(MIN_SPLIT, (clientX - box.left - listWidth) / usable))
  }

  const solved = problems.filter((p) => saved.progress[p.id]?.status === 'optimal').length
  const listVisible = narrow ? view === 'list' : saved.listOpen

  return (
    <div className="app">
      <header className="bar">
        <div className="brand">
          {narrow ? null : (
            <button
              type="button"
              className="btn quiet icon"
              aria-pressed={saved.listOpen}
              aria-label={saved.listOpen ? 'Hide the problem list' : 'Show the problem list'}
              title={saved.listOpen ? 'Hide the problem list' : 'Show the problem list'}
              onClick={() => update((s) => ({ ...s, listOpen: !s.listOpen }))}
            >
              <SidebarSimple aria-hidden="true" />
            </button>
          )}
          <span className="name">DSA Ladder</span>
        </div>
        {narrow ? (
          <div className="filter-row views" role="group" aria-label="View">
            {(['list', 'problem', 'code'] as const).map((v) => (
              <button key={v} type="button" className="seg" aria-pressed={view === v} onClick={() => setView(v)}>
                {v === 'list' ? 'Problems' : v === 'problem' ? 'Task' : 'Code'}
              </button>
            ))}
          </div>
        ) : null}
        <div className="tally" title="Problems solved at the target complexity">
          <span className="tally-text">
            <b>{solved}</b> of {problems.length} solved
          </span>
          <span className="meter" aria-hidden="true">
            <i style={{ width: `${(solved / problems.length) * 100}%` }} />
          </span>
        </div>
      </header>

      {isStorageWorking() ? null : <p className="storage-note">This browser is blocking storage, so code and progress will not be kept after you close the page.</p>}

      <div className="bench" ref={bench} style={{ ['--split' as string]: String(saved.split) }} data-list={listVisible ? 'open' : 'closed'} data-narrow={narrow ? 'yes' : 'no'}>
        <div className="pane pane-list" hidden={!listVisible}>
          <ProblemList
            problems={problems}
            concepts={concepts}
            patterns={patterns}
            progress={saved.progress}
            currentId={problem.id}
            hideSolved={saved.hideSolved}
            onHideSolved={(hide) => update((s) => ({ ...s, hideSolved: hide }))}
            onPick={pick}
            footer={<Backup onImported={() => setRevision((r) => r + 1)} />}
          />
        </div>

        <div className="pane pane-problem" hidden={narrow && view !== 'problem'}>
          <ProblemPane
            key={problem.id}
            problem={problem}
            pattern={patterns.find((g) => g.id === problem.pattern)}
            note={notes[problem.id]}
            evidence={evidence[problem.id]}
            revealed={saved.revealed[problem.id] ?? NOTHING_REVEALED}
            lang={lang}
            onReveal={reveal}
          />
        </div>

        {narrow ? null : (
          <div
            className="divider"
            role="separator"
            aria-orientation="vertical"
            aria-label="Resize the task and code panes"
            aria-valuemin={MIN_SPLIT * 100}
            aria-valuemax={MAX_SPLIT * 100}
            aria-valuenow={Math.round(saved.split * 100)}
            tabIndex={0}
            onPointerDown={(e) => {
              dragging.current = true
              e.currentTarget.setPointerCapture(e.pointerId)
            }}
            onPointerMove={(e) => {
              if (!dragging.current) return
              const split = splitFromPointer(e.clientX)
              if (split !== null) bench.current?.style.setProperty('--split', String(split))
            }}
            onPointerUp={(e) => {
              if (!dragging.current) return
              dragging.current = false
              const split = splitFromPointer(e.clientX)
              if (split !== null) update((s) => ({ ...s, split }))
            }}
            onKeyDown={(e) => {
              if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return
              e.preventDefault()
              const step = e.key === 'ArrowLeft' ? -0.02 : 0.02
              update((s) => ({ ...s, split: Math.min(MAX_SPLIT, Math.max(MIN_SPLIT, s.split + step)) }))
            }}
          />
        )}

        <div className="pane pane-work" hidden={narrow && view !== 'code'}>
          <WorkPane
            problem={problem}
            lang={lang}
            docKey={`${key}:${revision}`}
            code={code}
            report={report}
            running={running}
            errorLine={errorLine}
            jump={jump}
            onLang={setLang}
            onChange={onChange}
            onReset={reset}
            onStart={start}
            onStop={stop}
            onJumpToLine={jumpToLine}
            canReview={canReview}
            review={review}
            onReview={startReview}
            onStopReview={stopReview}
            onCloseReview={() => setReview({ status: 'idle' })}
          />
        </div>
      </div>
    </div>
  )
}
