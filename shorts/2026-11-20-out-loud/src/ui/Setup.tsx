// The start screen: choose what to practise, and see what one marked answer looks like.
import { useState } from 'react'
import { MODES, modeById, type ModeId, type Prompt } from '../content.ts'
import type { TutorTurn, YouTurn } from '../session.ts'
import { measure } from '../speech.ts'
import type { SessionConfig } from '../tutor.ts'
import { OrbView } from './OrbView.tsx'
import { Marks, TutorLine, YourAnswer } from './Script.tsx'

// One made-up exchange, drawn with the same parts as a real session and labelled as an example.
const EXAMPLE_SAID =
  'so basically load balancer is distribute the requests to the multiple servers so that one server don’t get overloaded and if one server is down it will send to other servers'

const EXAMPLE_YOU: YouTurn = {
  id: 'example-you',
  role: 'you',
  text: EXAMPLE_SAID,
  stats: measure(EXAMPLE_SAID, 14_000),
  typed: false,
  retry: false,
  marking: 'settled',
  reply: {
    say: '',
    fixes: [
      {
        said: 'load balancer is distribute the requests',
        better: 'a load balancer distributes the requests',
        why: 'One load balancer takes a verb with an s, and it needs no “is”.',
        pattern: 'agreement',
      },
      {
        said: 'it will send to other servers',
        better: 'it sends the requests to the other servers',
        why: 'Say what it sends. The listener cannot guess the missing word.',
        pattern: 'word-choice',
      },
    ],
    stronger:
      'A load balancer spreads requests across several servers. This way no single server gets overloaded. If one server goes down, the load balancer sends its requests to the healthy servers.',
    phrases: [],
    tech: null,
    notes: 'complete',
  },
}

const EXAMPLE_TUTOR: TutorTurn = {
  id: 'example-tutor',
  role: 'tutor',
  text: 'Good, you gave the purpose and the failure case. One fix. Instead of load balancer is distribute, say a load balancer distributes. Now, how does the load balancer decide which server gets the next request?',
  raw: null,
  state: 'done',
  problem: null,
}

interface SetupProps {
  canThink: boolean | null
  canListen: boolean | null
  canSpeak: boolean | null
  onBegin: (session: SessionConfig) => void
}

export function Setup({ canThink, canListen, canSpeak, onBegin }: SetupProps) {
  const [modeId, setModeId] = useState<ModeId>('explain')
  const [picked, setPicked] = useState<Record<string, string>>({})
  const [own, setOwn] = useState('')

  const mode = modeById(modeId)
  const chosen = mode.prompts.find((prompt) => prompt.id === picked[modeId]) ?? mode.prompts[0]
  const custom = own.trim()
  const prompt: Prompt = custom ? { id: 'own', title: custom } : chosen

  return (
    <main className="setup gutter">
      <section className="setup-form">
        <h1>Practise explaining systems out loud.</h1>
        <p className="lede">
          Talk through a topic. Your tutor answers in a voice, fixes your sentences in simple English, and asks what an interviewer would ask next.
        </p>

        <fieldset className="choice">
          <legend>What do you want to practise?</legend>
          <div className="chips">
            {MODES.map((option) => (
              <label key={option.id} className="chip">
                <input
                  type="radio"
                  name="mode"
                  id={`mode-${option.id}`}
                  checked={option.id === modeId}
                  onChange={() => {
                    setModeId(option.id)
                    setOwn('')
                  }}
                />
                {option.label}
              </label>
            ))}
          </div>
          <p className="choice-note">{mode.blurb}</p>
        </fieldset>

        <fieldset className="choice">
          <legend>{mode.pick}</legend>
          <div className="chips">
            {mode.prompts.map((option) => (
              <label key={option.id} className="chip">
                <input
                  type="radio"
                  name="prompt"
                  id={`prompt-${option.id}`}
                  checked={!custom && option.id === chosen.id}
                  onChange={() => {
                    setPicked({ ...picked, [modeId]: option.id })
                    setOwn('')
                  }}
                />
                {option.title}
              </label>
            ))}
          </div>
          {!custom && chosen.detail && <p className="prompt-detail">{chosen.detail}</p>}
          <div className="field">
            <label htmlFor="own-prompt">{mode.customLabel}</label>
            <input id="own-prompt" type="text" value={own} maxLength={240} placeholder={mode.customPlaceholder} onChange={(event) => setOwn(event.target.value)} />
          </div>
        </fieldset>

        <div className="start">
          <button type="button" className="button button-primary button-large" disabled={canThink !== true} onClick={() => onBegin({ mode: modeId, prompt })}>
            Start talking
          </button>
          <p className="start-note" role="status">
            {canThink === null && 'Checking what this view offers.'}
            {canThink === false && 'The tutor answers only when this page is open on claude.ai. Here you can look around.'}
            {canThink && canListen === false && 'This browser has no dictation, so you will type your answers. To speak, open the page in Chrome, Edge or the Claude desktop app.'}
            {canThink && canListen !== false && canSpeak === false && 'The tutor’s voice is not offered in this browser. Its replies will appear as text.'}
            {canThink && canListen !== false && canSpeak !== false && 'Press Space or the mic to talk. Press it again when you finish.'}
          </p>
        </div>
      </section>

      <aside className="sheet example" aria-labelledby="example-title">
        <div className="example-head">
          <OrbView mood="idle" />
          <div>
            <h2 id="example-title">What one answer looks like</h2>
            <p>An example. Yours will be marked the same way.</p>
          </div>
        </div>
        <ol className="turns">
          <YourAnswer turn={EXAMPLE_YOU} />
          <TutorLine turn={EXAMPLE_TUTOR}>
            <Marks turn={EXAMPLE_YOU} latest={false} />
          </TutorLine>
        </ol>
      </aside>
    </main>
  )
}
