// The script of a session: what the learner said, what the tutor said back, and the tutor's marks.
// The marks sit under the tutor's line. They arrive after it, so nothing already on screen moves.
import { ArrowCounterClockwise, BookmarkSimple, Check, SpeakerHigh, Warning } from '@phosphor-icons/react'
import { Fragment, type ReactNode } from 'react'
import { PATTERNS } from '../content.ts'
import type { TutorTurn, YouTurn } from '../session.ts'
import { flagSpans, markChanges } from '../speech.ts'
import type { Fix, Phrase } from '../tutor.ts'

function plural(count: number, one: string, many: string): string {
  return `${count} ${count === 1 ? one : many}`
}

export function YourAnswer({ turn }: { turn: YouTurn }) {
  const { stats } = turn
  const quotes = turn.reply?.fixes.map((fix) => fix.said) ?? []
  return (
    <li className="turn turn-you">
      <div className="who">
        <span>You</span>
        {turn.retry && <span className="tag">Second try</span>}
        {turn.typed && <span className="tag">Typed</span>}
      </div>
      <p className="said">
        {flagSpans(turn.text, quotes).map((span, i) =>
          span.flagged ? (
            <span key={i} className="flag">
              {span.text}
            </span>
          ) : (
            span.text
          ),
        )}
      </p>
      <ul className="stats">
        <li>{plural(stats.words, 'word', 'words')}</li>
        {stats.seconds !== null && <li>{plural(stats.seconds, 'second', 'seconds')} with the mic open</li>}
        {stats.wpm !== null && <li>{stats.wpm} words a minute</li>}
        {stats.fillers.map((filler) => (
          <li key={filler.word}>
            &ldquo;{filler.word}&rdquo; {filler.count === 1 ? 'once' : `${filler.count} times`}
          </li>
        ))}
      </ul>
    </li>
  )
}

interface TutorLineProps {
  turn: TutorTurn
  /** Absent where the voice is not offered, and on the example sheet. */
  onHear?: (text: string) => void
  onAskAgain?: () => void
  /** The marks on the answer this line replies to. */
  children?: ReactNode
}

export function TutorLine({ turn, onHear, onAskAgain, children }: TutorLineProps) {
  return (
    <li className="turn turn-tutor">
      <div className="who">
        <span>Tutor</span>
        {onHear && turn.state === 'done' && (
          <button type="button" className="icon-button" onClick={() => onHear(turn.text)} aria-label="Hear this line again">
            <SpeakerHigh size={18} />
          </button>
        )}
      </div>
      {turn.text ? <p className="tutor-line">{turn.text}</p> : turn.state === 'writing' && <p className="thinking">Thinking</p>}
      {turn.problem && (
        <p className="problem">
          <span>{turn.problem}</span>
          {turn.state === 'failed' && onAskAgain && (
            <button type="button" className="button button-small" onClick={onAskAgain}>
              Ask again
            </button>
          )}
        </p>
      )}
      {children}
    </li>
  )
}

function FixRow({ fix }: { fix: Fix }) {
  const marked = markChanges(fix.said, fix.better)
  return (
    <li className="fix">
      <p className="fix-said">
        <span className="visually-hidden">You said: </span>
        {marked.said.map((word, i) => (
          <Fragment key={i}>{word.changed ? <del>{word.word}</del> : word.word} </Fragment>
        ))}
      </p>
      <p className="fix-better">
        <span className="visually-hidden">Say instead: </span>
        {marked.better.map((word, i) => (
          <Fragment key={i}>{word.changed ? <mark>{word.word}</mark> : word.word} </Fragment>
        ))}
      </p>
      <p className="fix-why">
        {fix.why}
        {fix.pattern !== 'other' && <span className="fix-pattern">{PATTERNS[fix.pattern].name}</span>}
      </p>
    </li>
  )
}

interface MarksProps {
  /** The answer the marks are about. */
  turn: YouTurn
  /** Only the newest answer can be said again. */
  latest: boolean
  onHear?: (text: string) => void
  onSayAgain?: () => void
  onKeep?: (phrase: Phrase) => void
  isKept?: (phrase: string) => boolean
}

export function Marks({ turn, latest, onHear, onSayAgain, onKeep, isKept }: MarksProps) {
  const reply = turn.reply
  if (!reply) return null
  const settled = turn.marking === 'settled'
  const canSayAgain = latest && settled && onSayAgain
  const empty = !reply.tech && reply.fixes.length === 0 && !reply.stronger && reply.phrases.length === 0
  if (empty && !settled) return null

  return (
    <div className="marks">
      {reply.tech && (
        <p className="tech">
          <Warning size={18} weight="fill" aria-hidden="true" />
          <span>
            <strong>Check the facts.</strong> {reply.tech}
          </span>
        </p>
      )}

      {reply.fixes.length > 0 && (
        <ul className="fixes">
          {reply.fixes.map((fix, i) => (
            <FixRow key={i} fix={fix} />
          ))}
        </ul>
      )}
      {settled && reply.notes !== 'missing' && reply.fixes.length === 0 && (
        <p className="clean">
          <Check size={18} weight="bold" aria-hidden="true" /> Nothing to fix in this answer.
        </p>
      )}

      {reply.stronger && (
        <div className="stronger">
          <h3>A stronger way to say it</h3>
          <p>{reply.stronger}</p>
          {(onHear || canSayAgain) && (
            <div className="row">
              {onHear && (
                <button type="button" className="button button-small" onClick={() => onHear(reply.stronger)}>
                  <SpeakerHigh size={16} aria-hidden="true" /> Hear it
                </button>
              )}
              {canSayAgain && (
                <button type="button" className="button button-small" onClick={onSayAgain}>
                  <ArrowCounterClockwise size={16} aria-hidden="true" /> Say it again
                </button>
              )}
            </div>
          )}
        </div>
      )}

      {reply.phrases.length > 0 && (
        <div className="phrases">
          <h3>Phrases worth keeping</h3>
          <ul>
            {reply.phrases.map((phrase) => {
              const kept = isKept?.(phrase.phrase) ?? false
              return (
                <li key={phrase.phrase}>
                  <div>
                    <strong>{phrase.phrase}</strong>
                    <span>{phrase.example}</span>
                  </div>
                  {onKeep && (
                    <button type="button" className="button button-small" onClick={() => onKeep(phrase)} disabled={kept}>
                      <BookmarkSimple size={16} weight={kept ? 'fill' : 'regular'} aria-hidden="true" /> {kept ? 'Kept' : 'Keep'}
                    </button>
                  )}
                </li>
              )
            })}
          </ul>
        </div>
      )}

      {settled && reply.notes !== 'complete' && <p className="problem">Some of the tutor&rsquo;s notes for this answer could not be read.</p>}
    </div>
  )
}
