// The left pane: the task, where the technique runs in production, the approaches, hints and the solution.
import { ArrowSquareOut, Copy, Lightbulb } from '@phosphor-icons/react'
import { useState, type ReactNode } from 'react'
import { evidenceSources, type Asked, type Evidence } from '../content/evidence.ts'
import type { Lang, PatternGroup, Problem, ProductionNote } from '../content/types.ts'
import { preview } from '../judge/values.ts'
import type { Revealed } from '../store.ts'
import { CodeBlock, Inline, Prose } from './text.tsx'

interface ProblemPaneProps {
  problem: Problem
  pattern: PatternGroup | undefined
  note: ProductionNote | undefined
  evidence: Evidence | undefined
  revealed: Revealed
  lang: Lang
  onReveal: (change: Partial<Revealed>) => void
}

/** Shows `O(n^2)` with a real superscript. */
export function Complexity({ text }: { text: string }): ReactNode {
  const parts: ReactNode[] = []
  const pattern = /\^(\d+|[a-z])/g
  let last = 0
  let key = 0
  for (let m = pattern.exec(text); m !== null; m = pattern.exec(text)) {
    if (m.index > last) parts.push(text.slice(last, m.index))
    parts.push(<sup key={key++}>{m[1]}</sup>)
    last = m.index + m[0].length
  }
  if (last < text.length) parts.push(text.slice(last))
  return <span className="cx">{parts}</span>
}

const COMPANIES: { key: keyof Asked; name: string }[] = [
  { key: 'google', name: 'Google' },
  { key: 'amazon', name: 'Amazon' },
  { key: 'microsoft', name: 'Microsoft' },
]

function AskedAt({ evidence }: { evidence: Evidence }): ReactNode {
  const rows: ReactNode[] = []
  if (evidence.leetcode) {
    const all = evidence.leetcode
    const recent = evidence.leetcodeRecent
    rows.push(
      <div className="asked-row" key="lc">
        <span className="asked-src">LeetCode</span>
        <span className="asked-items">
          {COMPANIES.filter((c) => all[c.key] !== null).map((c) => (
            <span className="asked-item" key={c.key}>
              {c.name} <b>{Math.round(all[c.key] as number)}</b>
              {recent && recent[c.key] !== null ? <small> ({Math.round(recent[c.key] as number)} recent)</small> : null}
            </span>
          ))}
        </span>
      </div>,
    )
  }
  if (evidence.gfg) {
    rows.push(
      <div className="asked-row" key="gfg">
        <span className="asked-src">GeeksforGeeks</span>
        <span className="asked-items">
          <span className="asked-item">{evidence.gfg.companies.join(', ')}</span>
          <small>{evidence.gfg.submissions.toLocaleString('en-US')} submissions</small>
        </span>
      </div>,
    )
  }
  if (evidence.hackerrank) {
    rows.push(
      <div className="asked-row" key="hr">
        <span className="asked-src">HackerRank</span>
        <span className="asked-items">
          {evidence.hackerrank.inKit ? <span className="asked-item">Interview Preparation Kit</span> : null}
          <small>solved {evidence.hackerrank.solved.toLocaleString('en-US')} times</small>
        </span>
      </div>,
    )
  }
  if (rows.length === 0) return null
  return (
    <section className="asked" aria-label="How often this is asked">
      <h2>Asked at</h2>
      {rows}
      <details className="asked-about">
        <summary>How to read these</summary>
        <p>
          LeetCode figures are its own frequency score from 0 to 100 for each company, taken from{' '}
          <a href={evidenceSources.leetcode.url} target="_blank" rel="noopener">
            {evidenceSources.leetcode.label}
          </a>{' '}
          ({evidenceSources.leetcode.updated}). The score comes from what LeetCode users report, so treat it as a signal and not a count. The bracketed number is the last six months.
        </p>
        <p>
          GeeksforGeeks company tags and submission counts are from{' '}
          <a href={evidenceSources.gfg.url} target="_blank" rel="noopener">
            {evidenceSources.gfg.label}
          </a>{' '}
          ({evidenceSources.gfg.updated}). HackerRank solve counts are from{' '}
          <a href={evidenceSources.hackerrank.url} target="_blank" rel="noopener">
            {evidenceSources.hackerrank.label}
          </a>{' '}
          ({evidenceSources.hackerrank.updated}).
        </p>
      </details>
    </section>
  )
}

/** The worked examples from the platforms' own statements. Run and Submit check every one of them. */
function PlatformCases({ problem }: { problem: Problem }): ReactNode {
  const cases = problem.platform ?? []
  if (cases.length === 0) return null
  const sites = [...new Set(cases.map((c) => c.site))]
  const counts = sites.map((site) => `${cases.filter((c) => c.site === site).length} from ${site}`)
  return (
    <details className="platform-cases">
      <summary>
        {cases.length === 1 ? 'Run also checks the example' : `Run also checks the ${cases.length} examples`} the original {sites.length === 1 ? 'page shows' : 'pages show'}: {counts.join(', ')}
      </summary>
      <div className="platform-list">
        {cases.map((c) => (
          <div className="platform-case" key={`${c.site}-${c.n}`}>
            <h3>
              {c.site} example {c.n}
            </h3>
            <dl className="io">
              <dt>Input</dt>
              <dd>
                {problem.signature.params.map((p, k) => (
                  <div key={p.name}>
                    <span className="io-name">{p.name} = </span>
                    {preview(c.args[k])}
                  </div>
                ))}
              </dd>
              <dt>Output</dt>
              <dd>{preview(c.expected)}</dd>
            </dl>
          </div>
        ))}
      </div>
    </details>
  )
}

function Solution({ problem, lang }: { problem: Problem; lang: Lang }): ReactNode {
  const code = problem.solutions[lang]
  const [copied, setCopied] = useState(false)
  return (
    <div className="solution">
      <p>
        <Inline text={problem.why} />
      </p>
      <div className="solution-head">
        <span>{lang === 'java' ? 'Java' : 'JavaScript'}</span>
        <button
          type="button"
          className="btn quiet small"
          onClick={() => {
            navigator.clipboard.writeText(code).then(
              () => {
                setCopied(true)
                window.setTimeout(() => setCopied(false), 1500)
              },
              () => setCopied(false),
            )
          }}
        >
          <Copy aria-hidden="true" />
          {copied ? 'Copied' : 'Copy'}
        </button>
      </div>
      <CodeBlock code={code} lang={lang} />
    </div>
  )
}

export function ProblemPane({ problem, pattern, note, evidence, revealed, lang, onReveal }: ProblemPaneProps): ReactNode {
  const [confirming, setConfirming] = useState(false)
  const hintsShown = Math.min(revealed.hints, problem.hints.length)

  return (
    <article className="problem" aria-labelledby="problem-title">
      <header className="problem-head">
        <h1 id="problem-title">{problem.title}</h1>
        <div className="chips">
          <span className={`pill d-${problem.difficulty}`}>{problem.difficulty}</span>
          {pattern ? <span className="chip">{pattern.name}</span> : null}
          {problem.needs ? <span className="chip dashed">needs {problem.needs}</span> : null}
          {problem.links.map((link) => (
            <a key={link.url} className="chip link" href={link.url} target="_blank" rel="noopener">
              {link.site}
              <ArrowSquareOut aria-hidden="true" />
            </a>
          ))}
        </div>
      </header>

      <section className="statement">
        <Prose blocks={problem.statement} />
      </section>

      <section className="examples" aria-label="Examples">
        {problem.examples.map((example, i) => (
          <div className="example" key={i}>
            <h2>Example {i + 1}</h2>
            <dl className="io">
              <dt>Input</dt>
              <dd>
                {problem.signature.params.map((p, k) => (
                  <div key={p.name}>
                    <span className="io-name">{p.name} = </span>
                    {preview(example.args[k])}
                  </div>
                ))}
              </dd>
              <dt>Output</dt>
              <dd>{preview(example.expected)}</dd>
            </dl>
            {example.explain ? (
              <p className="explain">
                <Inline text={example.explain} />
              </p>
            ) : null}
          </div>
        ))}
        <PlatformCases problem={problem} />
      </section>

      <section className="constraints">
        <h2>Constraints</h2>
        <ul>
          {problem.constraints.map((c) => (
            <li key={c}>
              <code>{c}</code>
            </li>
          ))}
        </ul>
      </section>

      {note ? (
        <section className="production" aria-labelledby="production-title">
          <h2 id="production-title">In production</h2>
          <p className="production-where">{note.where}</p>
          <Prose blocks={note.how.split('\n\n')} />
          {note.sources.length > 0 ? (
            <p className="sources">
              {note.sources.map((s) => (
                <a key={s.url} href={s.url} target="_blank" rel="noopener">
                  {s.label}
                  <ArrowSquareOut aria-hidden="true" />
                </a>
              ))}
            </p>
          ) : null}
        </section>
      ) : null}

      {evidence ? <AskedAt evidence={evidence} /> : null}

      <section className="target">
        <h2>Target</h2>
        <p className="target-line">
          <span>
            Time <Complexity text={problem.target.time} />
          </span>
          <span>
            Space <Complexity text={problem.target.space} />
          </span>
        </p>
        {revealed.ladder ? (
          <ol className="ladder">
            {problem.ladder.map((step, i) => (
              <li key={step.name} className={i === problem.ladder.length - 1 ? 'rung best' : 'rung'}>
                <div className="rung-head">
                  <strong>{step.name}</strong>
                  <span className="rung-cost">
                    <Complexity text={step.time} /> time, <Complexity text={step.space} /> space
                  </span>
                </div>
                <p>
                  <Inline text={step.idea} />
                </p>
              </li>
            ))}
          </ol>
        ) : (
          <button type="button" className="btn quiet" onClick={() => onReveal({ ladder: true })}>
            Show the {problem.ladder.length} approaches, slowest to fastest
          </button>
        )}
      </section>

      <section className="hints">
        <h2>Hints</h2>
        {problem.hints.slice(0, hintsShown).map((hint, i) => (
          <p className="hint" key={i}>
            <Lightbulb aria-hidden="true" />
            <span>
              <Inline text={hint} />
            </span>
          </p>
        ))}
        {hintsShown < problem.hints.length ? (
          <button type="button" className="btn quiet" onClick={() => onReveal({ hints: hintsShown + 1 })}>
            Show hint {hintsShown + 1} of {problem.hints.length}
          </button>
        ) : null}
      </section>

      <section className="reveal">
        <h2>Solution</h2>
        {revealed.solution ? (
          <Solution problem={problem} lang={lang} />
        ) : confirming ? (
          <p className="confirm">
            <span>Seeing the answer ends the practice for this problem.</span>
            <button
              type="button"
              className="btn"
              onClick={() => {
                setConfirming(false)
                onReveal({ solution: true, ladder: true })
              }}
            >
              Show it
            </button>
            <button type="button" className="btn quiet" onClick={() => setConfirming(false)}>
              Keep trying
            </button>
          </p>
        ) : (
          <button type="button" className="btn quiet" onClick={() => setConfirming(true)}>
            Show the solution
          </button>
        )}
      </section>
    </article>
  )
}
