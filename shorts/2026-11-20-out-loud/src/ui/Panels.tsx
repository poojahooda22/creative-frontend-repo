// The two side panels: the notebook, and how the tutor sounds and marks.
import { SpeakerHigh, Trash, X } from '@phosphor-icons/react'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { PATTERNS } from '../content.ts'
import type { Voice } from '../host.ts'
import { rankedPatterns, type Notebook, type NotebookStatus } from '../notebook.ts'
import type { Settings } from '../settings.ts'

interface PanelProps {
  open: boolean
  title: string
  onClose: () => void
  children: ReactNode
}

/** A modal panel on the browser's own dialog, which brings focus handling and Escape with it. */
function Panel({ open, title, onClose, children }: PanelProps) {
  const dialog = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const element = dialog.current
    if (!element) return
    if (open && !element.open) element.showModal()
    else if (!open && element.open) element.close()
  }, [open])

  return (
    <dialog
      ref={dialog}
      className="panel"
      aria-label={title}
      onClose={onClose}
      onClick={(event) => {
        // A click on the dimmed area around the panel lands on the dialog element itself.
        if (event.target === dialog.current) onClose()
      }}
    >
      <div className="panel-inner">
        <header className="panel-head">
          <h2>{title}</h2>
          <button type="button" className="icon-button" onClick={onClose} aria-label={`Close ${title.toLowerCase()}`}>
            <X size={20} />
          </button>
        </header>
        <div className="panel-body">{children}</div>
      </div>
    </dialog>
  )
}

const STATUS_NOTE: Record<NotebookStatus, string> = {
  loading: 'Opening your notebook.',
  slow: 'Your saved notebook has not answered yet. Notes from this visit will be added to it when it does.',
  saved: 'Saved to your account. Only you can read it.',
  'visit-only': 'Not saved here. This notebook lasts until you close the page.',
  unreadable: 'Your saved notebook could not be read, so it was left as it is. Notes from this visit are not saved.',
  'save-failed': 'The last note could not be saved. It will be sent again with your next one.',
}

interface NotebookPanelProps {
  open: boolean
  notebook: Notebook
  status: NotebookStatus
  onClose: () => void
  onHear?: (text: string) => void
  onDropPhrase: (phrase: string) => void
  onClear: () => void
}

export function NotebookPanel({ open, notebook, status, onClose, onHear, onDropPhrase, onClear }: NotebookPanelProps) {
  const [confirming, setConfirming] = useState(false)
  const patterns = rankedPatterns(notebook)
  const empty = patterns.length === 0 && notebook.phrases.length === 0

  return (
    <Panel
      open={open}
      title="Notebook"
      onClose={() => {
        setConfirming(false)
        onClose()
      }}
    >
      <p className="panel-note">{STATUS_NOTE[status]}</p>

      <section className="panel-section">
        <h3>What to work on</h3>
        {patterns.length === 0 ? (
          <p className="empty">
            The mistakes the tutor finds are counted here, with the ones that come back most at the top. Finish one answer to see the first.
          </p>
        ) : (
          <>
            <p className="panel-note">
              From {notebook.answers} marked {notebook.answers === 1 ? 'answer' : 'answers'}. Work on the first one until it drops down the list.
            </p>
            <ol className="patterns">
              {patterns.map((pattern) => (
                <li key={pattern.id}>
                  <div className="pattern-head">
                    <span className="pattern-name">{PATTERNS[pattern.id].name}</span>
                    <span className="pattern-count">{pattern.count === 1 ? 'once' : `${pattern.count} times`}</span>
                  </div>
                  <p className="pattern-rule">{PATTERNS[pattern.id].rule}</p>
                  <ul className="pattern-examples">
                    {pattern.examples.slice(0, 3).map((example) => (
                      <li key={`${example.at}:${example.said}`}>
                        <del>{example.said}</del>
                        <ins>{example.better}</ins>
                      </li>
                    ))}
                  </ul>
                </li>
              ))}
            </ol>
          </>
        )}
      </section>

      <section className="panel-section">
        <h3>Phrases you kept</h3>
        {notebook.phrases.length === 0 ? (
          <p className="empty">When the tutor suggests a phrase, press Keep and it is stored here to practise.</p>
        ) : (
          <ul className="kept">
            {notebook.phrases.map((phrase) => (
              <li key={phrase.phrase}>
                <div>
                  <strong>{phrase.phrase}</strong>
                  <span>{phrase.example}</span>
                </div>
                <div className="row">
                  {onHear && (
                    <button type="button" className="icon-button" onClick={() => onHear(phrase.example)} aria-label={`Hear the example for ${phrase.phrase}`}>
                      <SpeakerHigh size={18} />
                    </button>
                  )}
                  <button type="button" className="icon-button" onClick={() => onDropPhrase(phrase.phrase)} aria-label={`Remove ${phrase.phrase}`}>
                    <Trash size={18} />
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      {!empty && (
        <footer className="panel-foot">
          {confirming ? (
            <>
              <span>Erase every count and phrase? This cannot be undone.</span>
              <button
                type="button"
                className="button button-small button-danger"
                onClick={() => {
                  onClear()
                  setConfirming(false)
                }}
              >
                Erase the notebook
              </button>
              <button type="button" className="button button-small" onClick={() => setConfirming(false)}>
                Keep it
              </button>
            </>
          ) : (
            <button type="button" className="button button-small" onClick={() => setConfirming(true)}>
              Erase the notebook
            </button>
          )}
        </footer>
      )}
    </Panel>
  )
}

const VOICES: { id: Voice; label: string }[] = [
  { id: 'buttery', label: 'Buttery' },
  { id: 'airy', label: 'Airy' },
  { id: 'glassy', label: 'Glassy' },
  { id: 'rounded', label: 'Rounded' },
]

interface SettingsPanelProps {
  open: boolean
  settings: Settings
  onChange: (patch: Partial<Settings>) => void
  onClose: () => void
  /** Speaks a sample line. Absent where the voice is not offered. */
  onHear?: (text: string) => void
}

export function SettingsPanel({ open, settings, onChange, onClose, onHear }: SettingsPanelProps) {
  return (
    <Panel open={open} title="Tutor settings" onClose={onClose}>
      <section className="panel-section">
        <h3>Voice</h3>
        {onHear ? (
          <>
            <div className="chips" role="radiogroup" aria-label="Voice">
              {VOICES.map((voice) => (
                <label key={voice.id} className="chip">
                  <input type="radio" name="voice" id={`voice-${voice.id}`} checked={settings.voice === voice.id} onChange={() => onChange({ voice: voice.id })} />
                  {voice.label}
                </label>
              ))}
            </div>
            <div className="field">
              <label htmlFor="pace">Speaking pace: {settings.rate < 0.95 ? 'slower' : settings.rate > 1.05 ? 'faster' : 'normal'}</label>
              <input id="pace" type="range" min={0.7} max={1.3} step={0.05} value={settings.rate} onChange={(event) => onChange({ rate: Number(event.target.value) })} />
            </div>
            <button type="button" className="button button-small" onClick={() => onHear('This is how I sound at this pace. Tell me how a cache works.')}>
              <SpeakerHigh size={16} aria-hidden="true" /> Hear a sample
            </button>
          </>
        ) : (
          <p className="empty">The tutor&rsquo;s voice is not offered in this browser, so its replies appear as text.</p>
        )}
      </section>

      <section className="panel-section">
        <h3>Marking</h3>
        <div className="field">
          <label htmlFor="max-fixes">
            Fixes per answer: at most {settings.maxFixes}
          </label>
          <input id="max-fixes" type="range" min={1} max={4} step={1} value={settings.maxFixes} onChange={(event) => onChange({ maxFixes: Number(event.target.value) })} />
          <p className="field-help">One fix keeps the conversation moving. Four gives the fullest marking.</p>
        </div>
        <div className="chips" role="radiogroup" aria-label="How the tutor answers">
          <label className="chip">
            <input type="radio" name="depth" id="depth-fast" checked={settings.depth === 'fast'} onChange={() => onChange({ depth: 'fast' })} />
            Quick replies
          </label>
          <label className="chip">
            <input type="radio" name="depth" id="depth-careful" checked={settings.depth === 'careful'} onChange={() => onChange({ depth: 'careful' })} />
            Careful replies
          </label>
        </div>
        <p className="field-help">Quick replies start within a second or two. Careful replies use a stronger model that thinks first, and take several seconds longer.</p>
      </section>

      <section className="panel-section">
        <h3>Microphone</h3>
        <label className="check">
          <input type="checkbox" id="auto-send" checked={settings.autoSend} onChange={(event) => onChange({ autoSend: event.target.checked })} />
          <span>Send my answer as soon as I stop talking</span>
        </label>
        <p className="field-help">Turn this off to read your words and correct them before you send.</p>
      </section>
    </Panel>
  )
}
