// A session in progress: the tutor in the rail, the script in the wide column, the learner's mic at its foot.
import { Microphone, PaperPlaneRight, Stop, X } from '@phosphor-icons/react'
import { useEffect, useRef, type KeyboardEvent, type RefObject } from 'react'
import { modeById } from '../content.ts'
import type { Orb, OrbMood } from '../orb/orb.ts'
import type { Phase, Session } from '../session.ts'
import type { Phrase, SessionConfig } from '../tutor.ts'
import { OrbView } from './OrbView.tsx'
import { Marks, TutorLine, YourAnswer } from './Script.tsx'

const MOOD: Record<Phase, OrbMood> = {
  idle: 'idle',
  starting: 'listening',
  listening: 'listening',
  finishing: 'listening',
  thinking: 'thinking',
  speaking: 'speaking',
}

function phaseLabel(phase: Phase, canListen: boolean): string {
  switch (phase) {
    case 'starting':
      return 'Opening the microphone'
    case 'listening':
      return 'Listening'
    case 'finishing':
      return 'Catching your last words'
    case 'thinking':
      return 'Thinking'
    case 'speaking':
      return 'Speaking'
    case 'idle':
      return canListen ? 'Your turn. Press the mic or Space.' : 'Your turn. Type your answer.'
  }
}

interface StageProps {
  session: Session
  config: SessionConfig
  orb: RefObject<Orb | null>
  autoSend: boolean
  onKeep: (phrase: Phrase) => void
  isKept: (phrase: string) => boolean
}

export function Stage({ session, config, orb, autoSend, onKeep, isKept }: StageProps) {
  const { turns, phase, thinking, draft, partial, notice, retryArmed } = session
  const canListen = session.canListen === true
  const canThink = session.canThink === true
  const hear = session.canSpeak ? session.speak : undefined
  const mode = modeById(config.mode)

  const listening = phase === 'starting' || phase === 'listening'
  const micBusy = phase === 'finishing' || thinking || !canThink
  const showSend = draft.trim() !== '' && !listening && phase !== 'finishing' && !thinking
  const showStop = thinking || phase === 'speaking'
  const lastAnswer = turns.map((turn) => turn.role).lastIndexOf('you')

  // Keep the newest line in view as the script grows.
  const scroller = useRef<HTMLDivElement>(null)
  const tail = turns[turns.length - 1]
  const tailKey = `${turns.length}:${tail?.role === 'tutor' ? tail.state : ''}`
  useEffect(() => {
    const element = scroller.current
    if (!element) return
    const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    element.scrollTo({ top: element.scrollHeight, behavior: calm ? 'auto' : 'smooth' })
  }, [tailKey])

  // "Say it again" opens the mic, so focus goes to the control that now closes it: Space and Enter both land there.
  const mic = useRef<HTMLButtonElement>(null)
  const answer = useRef<HTMLTextAreaElement>(null)
  const sayAgain = (): void => {
    session.sayAgain()
    ;(canListen ? mic : answer).current?.focus()
  }

  const onKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>): void => {
    if (event.key !== 'Enter' || event.shiftKey || event.nativeEvent.isComposing) return
    event.preventDefault()
    session.send()
  }

  return (
    <main className="stage">
      <aside className="rail">
        <OrbView mood={MOOD[phase]} handle={orb} />
        <div className="rail-text">
          <p className="phase" role="status" aria-live="polite">
            {phaseLabel(phase, canListen)}
          </p>
          <p className="rail-mode">{mode.label}</p>
          <h1 className="rail-title">{config.prompt.title}</h1>
          {config.prompt.detail && <p className="rail-detail">{config.prompt.detail}</p>}
        </div>
        <dl className="keys">
          {canListen && (
            <div>
              <dt>
                <kbd>Space</kbd>
              </dt>
              <dd>Start and stop talking</dd>
            </div>
          )}
          <div>
            <dt>
              <kbd>Enter</kbd>
            </dt>
            <dd>Send what you typed</dd>
          </div>
          {hear && (
            <div>
              <dt>
                <kbd>Esc</kbd>
              </dt>
              <dd>Stop the voice</dd>
            </div>
          )}
        </dl>
      </aside>

      <div className="desk">
        <div className="script" ref={scroller}>
          <ol className="turns">
            {turns.map((turn, i) => {
              if (turn.role === 'you') return <YourAnswer key={turn.id} turn={turn} />
              const answered = turns[i - 1]
              return (
                <TutorLine key={turn.id} turn={turn} onHear={hear} onAskAgain={session.askAgain}>
                  {answered?.role === 'you' && (
                    <Marks
                      turn={answered}
                      latest={i - 1 === lastAnswer}
                      onHear={hear}
                      onSayAgain={canThink ? sayAgain : undefined}
                      onKeep={onKeep}
                      isKept={isKept}
                    />
                  )}
                </TutorLine>
              )
            })}
          </ol>
        </div>

        <div className="foot">
          <div className="foot-inner">
            {notice && (
              <p className="notice" role="alert">
                <span>{notice}</span>
                <button type="button" className="icon-button" onClick={session.dismissNotice} aria-label="Dismiss this message">
                  <X size={16} />
                </button>
              </p>
            )}
            {retryArmed && (
              <p className="retry-note">
                <span>Second try. Say the same answer again, with the stronger version as your guide.</span>
                <button type="button" className="button button-small" onClick={session.dropRetry}>
                  Cancel
                </button>
              </p>
            )}
            <div className="composer">
              <div className="composer-text">
                <label htmlFor="answer" className="visually-hidden">
                  Your answer
                </label>
                <textarea
                  id="answer"
                  ref={answer}
                  rows={2}
                  value={draft}
                  disabled={!canThink}
                  placeholder={listening ? 'Listening. Say it in your own words.' : canListen ? 'Press the mic and talk, or type here.' : 'Type your answer here.'}
                  onChange={(event) => session.setDraft(event.target.value)}
                  onKeyDown={onKeyDown}
                />
                {partial && (
                  <p className="partial" aria-hidden="true">
                    {partial}
                  </p>
                )}
              </div>
              <div className="composer-actions">
                {showStop && (
                  <button type="button" className="button" onClick={session.cancel}>
                    <Stop size={18} weight="fill" aria-hidden="true" /> Stop
                  </button>
                )}
                {showSend && (
                  <button type="button" className="button" onClick={session.send}>
                    <PaperPlaneRight size={18} weight="fill" aria-hidden="true" /> Send
                  </button>
                )}
                {session.canListen !== false && (
                  <button type="button" ref={mic} className="mic" data-live={listening || undefined} disabled={micBusy || !canListen} onClick={session.toggleMic}>
                    {listening ? <Stop size={22} weight="fill" aria-hidden="true" /> : <Microphone size={22} weight="fill" aria-hidden="true" />}
                    <span>{listening ? (autoSend ? 'Done' : 'Stop') : 'Talk'}</span>
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </main>
  )
}
