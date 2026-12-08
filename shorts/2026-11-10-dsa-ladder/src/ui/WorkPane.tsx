// The right pane: language choice, the editor, Run and Submit, and the results.
import { ArrowCounterClockwise, ChatTeardropText, PaperPlaneTilt, Play, Stop } from '@phosphor-icons/react'
import { useState, type ReactNode } from 'react'
import type { Lang, Problem } from '../content/types.ts'
import type { Report } from '../judge/session.ts'
import type { ReviewState } from '../review.ts'
import type { RunMode } from '../judge/verdict.ts'
import { Editor } from './Editor.tsx'
import { Results } from './Results.tsx'

interface WorkPaneProps {
  problem: Problem
  lang: Lang
  /** Changes when the editor must be rebuilt from `code`: another problem, another language, or a reset. */
  docKey: string
  code: string
  report: Report | null
  running: string | null
  errorLine: number | null
  jump: number
  onLang: (lang: Lang) => void
  onChange: (code: string) => void
  onReset: () => void
  onStart: (mode: RunMode) => void
  onStop: () => void
  onJumpToLine: (line: number) => void
  /** True only where the page can ask Claude. */
  canReview: boolean
  review: ReviewState
  onReview: () => void
  onStopReview: () => void
  onCloseReview: () => void
}

/** What runs Java in this page, what it covers and what it leaves out. Closed until the learner opens it. */
function JavaNote(): ReactNode {
  return (
    <details className="java-note">
      <summary>How Java runs here</summary>
      <p>
        Your Java is compiled in this page, by a compiler written for this trainer, and then run in the browser. It keeps Java's rules: <code>int</code> and <code>long</code> wrap
        around, <code>/</code> on whole numbers drops the remainder, a <code>char</code> is a number, and <code>HashMap</code> gives its keys back in Java's order. Compile
        errors and exceptions point at your line, in the words javac and the JVM use.
      </p>
      <p>
        It is checked against JDK 21. {__JAVA_CHECKS__.programs} recorded programs must print, throw and fail to compile here exactly as they do on the real JDK, and the
        reference solution of every problem must pass every test both ways. Code outside those checks can still differ: if a result looks wrong for Java, run it on a JDK too.
      </p>
      <p>
        <strong>Covered:</strong> classes, interfaces, records, generics, lambdas, arrays, <code>String</code>, <code>StringBuilder</code>, <code>Math</code>, the wrapper classes,{' '}
        <code>ArrayList</code>, <code>LinkedList</code>, <code>ArrayDeque</code>, <code>Stack</code>, <code>PriorityQueue</code>, <code>HashMap</code>, <code>TreeMap</code>,{' '}
        <code>HashSet</code>, <code>TreeSet</code> and their linked versions, <code>Arrays</code>, <code>Collections</code>, and the common part of streams.
      </p>
      <p>
        <strong>Left out:</strong> <code>enum</code>, <code>float</code>, threads, <code>Scanner</code> and files, <code>BigInteger</code>, and <code>instanceof</code> that names a
        variable. Comparing two Strings or two <code>Integer</code> objects with <code>==</code> is refused on purpose, with the reason: use <code>equals</code>.
      </p>
      <p>
        <strong>Different from javac:</strong> it stops at the first error where javac lists them all, and after javac's words it may add one line of help. <code>Math.log</code>,{' '}
        <code>exp</code>, <code>sin</code> and <code>pow</code> with a fraction can differ from a JDK in the last digit, which Java allows.
      </p>
    </details>
  )
}

const LANGS: { id: Lang; name: string }[] = [
  { id: 'java', name: 'Java' },
  { id: 'js', name: 'JavaScript' },
]

export function WorkPane(props: WorkPaneProps): ReactNode {
  const { problem, lang, docKey, code, report, running, errorLine, jump, onLang, onChange, onReset, onStart, onStop, onJumpToLine } = props
  const { canReview, review, onReview, onStopReview, onCloseReview } = props
  const [confirmReset, setConfirmReset] = useState(false)
  const busy = running !== null
  const reviewing = review.status === 'thinking' || review.status === 'writing'

  return (
    <section className="work" aria-label="Code">
      <div className="work-bar">
        <div className="filter-row" role="group" aria-label="Language">
          {LANGS.map((l) => (
            <button key={l.id} type="button" className="seg" aria-pressed={lang === l.id} onClick={() => onLang(l.id)}>
              {l.name}
            </button>
          ))}
        </div>
        {confirmReset ? (
          <span className="confirm-inline">
            Replace your code with the starting code?
            <button
              type="button"
              className="btn small"
              onClick={() => {
                setConfirmReset(false)
                onReset()
              }}
            >
              Replace
            </button>
            <button type="button" className="btn quiet small" onClick={() => setConfirmReset(false)}>
              Keep
            </button>
          </span>
        ) : (
          <button type="button" className="btn quiet small" onClick={() => setConfirmReset(true)}>
            <ArrowCounterClockwise aria-hidden="true" />
            Reset
          </button>
        )}
      </div>

      <Editor docKey={docKey} initial={code} lang={lang} errorLine={errorLine} jump={jump} onChange={onChange} onRun={() => onStart('run')} onSubmit={() => onStart('submit')} />

      <div className="actions">
        {busy ? (
          <button type="button" className="btn" onClick={onStop}>
            <Stop weight="fill" aria-hidden="true" />
            Stop
          </button>
        ) : (
          <>
            <button type="button" className="btn" onClick={() => onStart('run')} title="Run the examples (Ctrl or Cmd + Enter)">
              <Play weight="fill" aria-hidden="true" />
              Run
            </button>
            <button type="button" className="btn primary" onClick={() => onStart('submit')} title="Run every test (Ctrl or Cmd + Shift + Enter)">
              <PaperPlaneTilt weight="fill" aria-hidden="true" />
              Submit
            </button>
          </>
        )}
        {canReview ? (
          reviewing ? (
            <button type="button" className="btn" onClick={onStopReview}>
              <Stop weight="fill" aria-hidden="true" />
              Stop review
            </button>
          ) : (
            <button type="button" className="btn" onClick={onReview} title="Ask Claude to read your code and compare it with the target">
              <ChatTeardropText aria-hidden="true" />
              Review
            </button>
          )
        ) : null}
        <span className="actions-hint">Ctrl + Enter runs the examples</span>
      </div>

      {lang === 'java' ? <JavaNote /> : null}

      <Results
        problem={problem}
        report={report}
        running={running}
        onJumpToLine={onJumpToLine}
        review={review}
        onCloseReview={onCloseReview}
      />
    </section>
  )
}
