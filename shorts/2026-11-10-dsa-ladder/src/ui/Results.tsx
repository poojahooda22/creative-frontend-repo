// What a Run or Submit produced: the verdict, then one row per test that opens to show input, expected and actual.
import { CaretDown, CaretRight, CheckCircle, Timer, WarningCircle, X, XCircle } from '@phosphor-icons/react'
import { useEffect, useState, type ReactNode } from 'react'
import type { Problem } from '../content/types.ts'
import type { Engine, Report } from '../judge/session.ts'
import { preview } from '../judge/values.ts'
import type { ReviewState } from '../review.ts'
import type { CaseResult, CaseStatus } from '../judge/verdict.ts'

interface ReportProps {
  problem: Problem
  report: Report | null
  running: string | null
  onJumpToLine: (line: number) => void
}

/** Says what compiled and ran the code, so a result is never mistaken for another engine's. */
const RAN_BY: Record<Engine, string> = {
  'java-page': 'Compiled and run in this page by its own Java compiler.',
  'java-jdk': 'Compiled and run by the JDK on this machine.',
  js: '',
}

interface ResultsProps extends ReportProps {
  review: ReviewState
  onCloseReview: () => void
}

const STATUS_WORD: Record<CaseStatus, string> = {
  pass: 'Passed',
  wrong: 'Wrong answer',
  error: 'Error',
  timeout: 'Stopped',
  slow: 'Too slow',
  skipped: 'Not run',
}

function StatusIcon({ status }: { status: CaseStatus }): ReactNode {
  if (status === 'pass') return <CheckCircle weight="fill" className="ico ok" aria-hidden="true" />
  if (status === 'slow' || status === 'timeout') return <Timer weight="fill" className="ico warn" aria-hidden="true" />
  if (status === 'skipped') return <span className="ico skip" aria-hidden="true" />
  if (status === 'error') return <WarningCircle weight="fill" className="ico bad" aria-hidden="true" />
  return <XCircle weight="fill" className="ico bad" aria-hidden="true" />
}

function ms(value: number): string {
  if (value < 1) return 'under 1 ms'
  if (value < 10) return `${value.toFixed(1)} ms`
  return `${Math.round(value).toLocaleString('en-US')} ms`
}

function CaseRow({ problem, result, open, onToggle }: { problem: Problem; result: CaseResult; open: boolean; onToggle: () => void }): ReactNode {
  const canOpen = result.status !== 'skipped'
  return (
    <li className={`case ${result.status}`}>
      <button type="button" className="case-head" onClick={onToggle} aria-expanded={open} disabled={!canOpen}>
        {canOpen ? open ? <CaretDown aria-hidden="true" /> : <CaretRight aria-hidden="true" /> : <span className="caret-gap" />}
        <StatusIcon status={result.status} />
        <span className="case-label">{result.label}</span>
        <span className="case-meta">
          {result.status === 'pass' || result.status === 'slow' ? ms(result.ms) : STATUS_WORD[result.status]}
          {result.limitMs !== undefined && (result.status === 'pass' || result.status === 'slow') ? ` of ${result.limitMs.toLocaleString('en-US')} ms` : ''}
        </span>
      </button>
      {open && canOpen ? (
        <div className="case-body">
          {result.message ? <pre className="note-text">{result.message}</pre> : null}
          <dl className="io">
            <dt>Input</dt>
            <dd>
              {problem.signature.params.map((p, i) => (
                <div key={p.name}>
                  <span className="io-name">{p.name} = </span>
                  {preview(result.args[i])}
                </div>
              ))}
            </dd>
            {result.status !== 'error' && result.status !== 'timeout' ? (
              <>
                <dt>Your answer</dt>
                <dd>{preview(result.actual)}</dd>
              </>
            ) : null}
            <dt>Expected</dt>
            <dd>{preview(result.expected)}</dd>
            {result.log ? (
              <>
                <dt>Printed</dt>
                <dd>
                  <pre className="log">{result.log}</pre>
                </dd>
              </>
            ) : null}
          </dl>
        </div>
      ) : null}
    </li>
  )
}

function Verdict({ report }: { report: Extract<Report, { kind: 'results' }> }): ReactNode {
  const { summary, results, mode } = report
  const decisive = summary.decisive >= 0 ? results[summary.decisive] : null
  const scale = results.filter((r) => r.kind === 'scale' && r.status === 'pass')
  const slowest = scale.reduce((worst, r) => Math.max(worst, r.ms), 0)
  if (summary.verdict === 'accepted') {
    return (
      <div className="verdict ok" role="status">
        <strong>{mode === 'run' ? 'Examples pass' : 'Accepted'}</strong>
        <span>
          {mode === 'run'
            ? `${summary.passed} of ${summary.total}. Submit to run the hidden tests and the large inputs.`
            : scale.length > 0
              ? `All ${summary.total} tests pass. The largest input took ${ms(slowest)}.`
              : `All ${summary.total} tests pass.`}
        </span>
      </div>
    )
  }
  if (summary.verdict === 'correct') {
    return (
      <div className="verdict warn" role="status">
        <strong>Correct, not yet fast enough</strong>
        <span>Every answer is right. {decisive ? `"${decisive.label}" ${decisive.status === 'timeout' ? 'had to be stopped' : `took ${ms(decisive.ms)}`}.` : ''} Look at the target complexity and try the next approach.</span>
      </div>
    )
  }
  const title = summary.verdict === 'wrong' ? 'Wrong answer' : summary.verdict === 'error' ? 'Runtime error' : 'Time limit'
  return (
    <div className="verdict bad" role="status">
      <strong>{title}</strong>
      <span>
        {decisive ? `${decisive.label}. ` : ''}
        {summary.passed} of {summary.total} passed.
      </span>
    </div>
  )
}

function ReviewBlock({ review, onClose }: { review: ReviewState; onClose: () => void }): ReactNode {
  if (review.status === 'idle') return null
  const text = review.status === 'thinking' ? '' : review.text
  const busy = review.status === 'thinking' || review.status === 'writing'
  return (
    <section className="review" aria-label="Review by Claude">
      <header className="review-head">
        <h2>Review by Claude</h2>
        <span className="review-note">Claude read your code. It did not run it.</span>
        {busy ? null : (
          <button type="button" className="btn quiet small icon" aria-label="Close the review" title="Close the review" onClick={onClose}>
            <X aria-hidden="true" />
          </button>
        )}
      </header>
      {review.status === 'thinking' ? (
        <p className="running" role="status">
          <span className="spinner" aria-hidden="true" />
          Thinking. The first words can take up to a minute.
        </p>
      ) : null}
      {text ? (
        <p className="review-text" aria-live="polite">
          {text}
        </p>
      ) : null}
      {review.status === 'failed' ? <p className="review-failed">{review.message}</p> : null}
    </section>
  )
}

export function Results({ review, onCloseReview, ...report }: ResultsProps): ReactNode {
  return (
    <div className="results-wrap">
      <ReviewBlock review={review} onClose={onCloseReview} />
      <ReportView {...report} />
    </div>
  )
}

function ReportView({ problem, report, running, onJumpToLine }: ReportProps): ReactNode {
  const [open, setOpen] = useState<number | null>(null)

  // Open the test that decided the verdict, or the first one after a clean run.
  useEffect(() => {
    if (report?.kind === 'results') setOpen(report.summary.decisive >= 0 ? report.summary.decisive : 0)
    else setOpen(null)
  }, [report])

  if (running) {
    return (
      <div className="results">
        <p className="running" role="status">
          <span className="spinner" aria-hidden="true" />
          {running}
        </p>
      </div>
    )
  }
  if (!report) {
    return (
      <div className="results">
        <p className="results-empty">
          <strong>Run</strong> checks the examples. <strong>Submit</strong> adds the hidden tests, then large inputs that tell a fast solution from a slow one.
        </p>
      </div>
    )
  }
  if (report.kind === 'runner-error') {
    return (
      <div className="results">
        <div className="verdict bad" role="status">
          <strong>The run did not finish</strong>
          <span>{report.message}</span>
        </div>
      </div>
    )
  }
  if (report.kind === 'fatal') {
    return (
      <div className="results">
        <div className="verdict bad" role="status">
          <strong>The code could not start</strong>
          <span>Fix this, then run again.</span>
        </div>
        <ul className="diagnostics">
          <li>
            {report.line !== null ? (
              <button type="button" className="line-link" onClick={() => onJumpToLine(report.line as number)}>
                Line {report.line}
              </button>
            ) : null}
            <pre>{report.message}</pre>
          </li>
        </ul>
      </div>
    )
  }
  if (report.kind === 'compile') {
    const outside = report.diagnostics.length > 0 && report.diagnostics.every((d) => d.line === null)
    return (
      <div className="results">
        <div className="verdict bad" role="status">
          <strong>Compile error</strong>
          <span>{outside ? 'The judge could not call your method. Keep the class named Solution and the method header the problem started with.' : 'The compiler stopped before any test ran.'}</span>
        </div>
        {report.diagnostics.length > 0 ? (
          <ul className="diagnostics">
            {report.diagnostics.map((d, i) => (
              <li key={i}>
                {d.line !== null ? (
                  <button type="button" className="line-link" onClick={() => onJumpToLine(d.line as number)}>
                    Line {d.line}
                  </button>
                ) : null}
                <pre>{d.message}</pre>
              </li>
            ))}
          </ul>
        ) : (
          <pre className="log">{report.text}</pre>
        )}
      </div>
    )
  }
  return (
    <div className="results">
      <Verdict report={report} />
      {RAN_BY[report.engine] ? <p className="ran-by">{RAN_BY[report.engine]}</p> : null}
      <ul className="cases">
        {report.results.map((r, i) => (
          <CaseRow key={i} problem={problem} result={r} open={open === i} onToggle={() => setOpen(open === i ? null : i)} />
        ))}
      </ul>
    </div>
  )
}
