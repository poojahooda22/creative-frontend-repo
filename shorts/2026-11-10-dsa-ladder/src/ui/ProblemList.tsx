// The problem list: concepts, then patterns in learning order, with search, a difficulty filter and progress marks.
import { MagnifyingGlass } from '@phosphor-icons/react'
import { useMemo, useState, type ReactNode } from 'react'
import type { Concept, Difficulty, PatternGroup, Problem } from '../content/types.ts'
import type { ProblemProgress, Status } from '../store.ts'

interface ProblemListProps {
  problems: Problem[]
  concepts: Concept[]
  patterns: PatternGroup[]
  progress: Record<string, ProblemProgress>
  currentId: string
  hideSolved: boolean
  onHideSolved: (hide: boolean) => void
  onPick: (id: string) => void
  footer: ReactNode
}

const STATUS_LABEL: Record<Status | 'todo', string> = {
  todo: 'Not started',
  attempted: 'Attempted',
  correct: 'Correct, not yet fast enough',
  optimal: 'Solved at the target',
}

export function Mark({ status }: { status: Status | undefined }): ReactNode {
  const s = status ?? 'todo'
  return <span className={`mark mark-${s}`} role="img" aria-label={STATUS_LABEL[s]} title={STATUS_LABEL[s]} />
}

const DIFFICULTIES: (Difficulty | 'All')[] = ['All', 'Easy', 'Medium', 'Hard']

export function ProblemList({ problems, concepts, patterns, progress, currentId, hideSolved, onHideSolved, onPick, footer }: ProblemListProps): ReactNode {
  const [query, setQuery] = useState('')
  const [difficulty, setDifficulty] = useState<Difficulty | 'All'>('All')

  const shown = useMemo(() => {
    const q = query.trim().toLowerCase()
    return problems.filter((p) => {
      if (difficulty !== 'All' && p.difficulty !== difficulty) return false
      if (hideSolved && progress[p.id]?.status === 'optimal' && p.id !== currentId) return false
      if (q && !p.title.toLowerCase().includes(q) && !p.id.includes(q)) return false
      return true
    })
  }, [problems, query, difficulty, hideSolved, progress, currentId])

  const byPattern = useMemo(() => {
    const map = new Map<string, Problem[]>()
    for (const p of shown) {
      const group = map.get(p.pattern)
      if (group) group.push(p)
      else map.set(p.pattern, [p])
    }
    return map
  }, [shown])

  return (
    <nav className="list" aria-label="Problems">
      <div className="list-tools">
        <label className="search">
          <MagnifyingGlass aria-hidden="true" />
          <span className="sr-only">Search problems</span>
          <input id="problem-search" type="search" placeholder="Search" value={query} onChange={(e) => setQuery(e.target.value)} />
        </label>
        <div className="filter-row" role="group" aria-label="Difficulty">
          {DIFFICULTIES.map((d) => (
            <button key={d} type="button" className="seg" aria-pressed={difficulty === d} onClick={() => setDifficulty(d)}>
              {d}
            </button>
          ))}
        </div>
        <label className="check">
          <input id="hide-solved" type="checkbox" checked={hideSolved} onChange={(e) => onHideSolved(e.target.checked)} />
          Hide solved
        </label>
      </div>

      <div className="list-scroll">
        {shown.length === 0 ? <p className="list-empty">No problem matches. Clear the search or the filters.</p> : null}
        {concepts.map((concept) => {
          const groups = patterns.filter((g) => g.concept === concept.id && byPattern.has(g.id))
          if (groups.length === 0) return null
          const inConcept = problems.filter((p) => p.concept === concept.id)
          const solved = inConcept.filter((p) => progress[p.id]?.status === 'optimal').length
          return (
            <section key={concept.id} className="concept">
              <header className="concept-head">
                <h2>{concept.name}</h2>
                <span className="count">
                  {solved} of {inConcept.length}
                </span>
              </header>
              {groups.map((group) => (
                <div key={group.id} className="group">
                  <h3 title={group.why}>{group.name}</h3>
                  <ul>
                    {(byPattern.get(group.id) ?? []).map((p) => (
                      <li key={p.id}>
                        <button type="button" className="row" aria-current={p.id === currentId ? 'true' : undefined} onClick={() => onPick(p.id)}>
                          <Mark status={progress[p.id]?.status} />
                          <span className="row-title">{p.title}</span>
                          <span className={`dot-d d-${p.difficulty}`} title={p.difficulty}>
                            {p.difficulty[0]}
                          </span>
                        </button>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </section>
          )
        })}
      </div>
      <div className="list-foot">{footer}</div>
    </nav>
  )
}
