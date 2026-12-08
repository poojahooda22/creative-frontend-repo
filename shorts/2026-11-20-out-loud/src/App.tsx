import { Notebook as NotebookIcon, SlidersHorizontal } from '@phosphor-icons/react'
import { useEffect, useEffectEvent, useRef, useState } from 'react'
import { use } from './host.ts'
import { dropPhrase, emptyNotebook, hasPhrase, keepPhrase, rankedPatterns, recordAnswer, useNotebook } from './notebook.ts'
import type { Orb } from './orb/orb.ts'
import { useSession, type Abilities } from './session.ts'
import { useSettings } from './settings.ts'
import { NotebookPanel, SettingsPanel } from './ui/Panels.tsx'
import { Setup } from './ui/Setup.tsx'
import { Stage } from './ui/Stage.tsx'

/** Asks the viewer once for the tutor's brain, ears and voice. Each stays undefined until the viewer has answered. */
function useAbilities(): Abilities {
  const [abilities, setAbilities] = useState<Abilities>({ sample: undefined, dictation: undefined, tts: undefined })
  useEffect(() => {
    let mounted = true
    void use('sample').then((sample) => mounted && setAbilities((was) => ({ ...was, sample })))
    void use('dictation').then((dictation) => mounted && setAbilities((was) => ({ ...was, dictation })))
    void use('tts').then((tts) => mounted && setAbilities((was) => ({ ...was, tts })))
    return () => {
      mounted = false
    }
  }, [])
  return abilities
}

export default function App() {
  const [settings, updateSettings] = useSettings()
  const abilities = useAbilities()
  const { notebook, status, change } = useNotebook()
  const orb = useRef<Orb | null>(null)
  const [panel, setPanel] = useState<'notebook' | 'settings' | null>(null)

  const session = useSession(abilities, settings, {
    onMarked: (fixes) => change((was) => recordAnswer(was, fixes, Date.now())),
    onPulse: () => orb.current?.pulse(),
  })

  // Space is the talk key anywhere on the page, except where it already means something.
  const onSpace = useEffectEvent((event: KeyboardEvent) => {
    if (!session.config || panel) return
    event.preventDefault()
    session.toggleMic()
  })
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent): void => {
      if (event.code !== 'Space' || event.repeat || event.metaKey || event.ctrlKey || event.altKey) return
      const target = event.target instanceof Element ? event.target : null
      if (target?.closest('input, textarea, select, button, a, summary, dialog, [contenteditable]')) return
      onSpace(event)
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [])

  const hear = session.canSpeak ? session.speak : undefined
  const toWorkOn = rankedPatterns(notebook).length

  return (
    <div className="app">
      <header className="bar gutter">
        <span className="brand">Out Loud</span>
        <nav className="bar-actions" aria-label="Page">
          {session.config && (
            <button type="button" className="button button-small" onClick={session.end}>
              End session
            </button>
          )}
          <button type="button" className="tool" onClick={() => setPanel('notebook')}>
            <NotebookIcon size={18} aria-hidden="true" />
            <span>Notebook</span>
            {toWorkOn > 0 && (
              <span className="count" aria-label={`${toWorkOn} kinds of mistake to work on`}>
                {toWorkOn}
              </span>
            )}
          </button>
          <button type="button" className="tool" onClick={() => setPanel('settings')}>
            <SlidersHorizontal size={18} aria-hidden="true" />
            <span>Settings</span>
          </button>
        </nav>
      </header>

      {session.config ? (
        <Stage
          session={session}
          config={session.config}
          orb={orb}
          autoSend={settings.autoSend}
          onKeep={(phrase) => change((was) => keepPhrase(was, phrase, Date.now()))}
          isKept={(phrase) => hasPhrase(notebook, phrase)}
        />
      ) : (
        <Setup canThink={session.canThink} canListen={session.canListen} canSpeak={session.canSpeak} onBegin={session.begin} />
      )}

      <NotebookPanel
        open={panel === 'notebook'}
        notebook={notebook}
        status={status}
        onClose={() => setPanel(null)}
        onHear={hear}
        onDropPhrase={(phrase) => change((was) => dropPhrase(was, phrase))}
        onClear={() => change(() => emptyNotebook())}
      />
      <SettingsPanel open={panel === 'settings'} settings={settings} onChange={updateSettings} onClose={() => setPanel(null)} onHear={hear} />
    </div>
  )
}
