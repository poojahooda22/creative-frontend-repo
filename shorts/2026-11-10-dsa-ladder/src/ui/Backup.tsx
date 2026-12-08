// Moves progress between browsers as text. Progress lives in the browser it was made in, and the
// published page and the local app are two different places, so this is how the two are brought together.
import { useState, type ReactNode } from 'react'
import { exportSaved, importSaved } from '../store.ts'

export function Backup({ onImported }: { onImported: () => void }): ReactNode {
  const [text, setText] = useState('')
  const [message, setMessage] = useState<{ tone: 'ok' | 'bad'; text: string } | null>(null)

  const copy = (): void => {
    const exported = exportSaved()
    navigator.clipboard.writeText(exported).then(
      () => setMessage({ tone: 'ok', text: 'Copied. Paste it into this box in the other browser.' }),
      () => {
        // Some viewers refuse clipboard access. The text goes into the box to be copied by hand.
        setText(exported)
        setMessage({ tone: 'ok', text: 'Select the text below and copy it.' })
      },
    )
  }

  const load = (): void => {
    const result = importSaved(text.trim())
    if (!result.ok) {
      setMessage({ tone: 'bad', text: result.reason })
      return
    }
    setText('')
    setMessage({ tone: 'ok', text: `Loaded progress for ${result.problems} ${result.problems === 1 ? 'problem' : 'problems'}.` })
    onImported()
  }

  return (
    <details className="backup">
      <summary>Move progress between browsers</summary>
      <p>Code and progress stay in the browser they were made in. Copy them here, then paste them into the same box on the other side.</p>
      <button type="button" className="btn small" onClick={copy}>
        Copy my progress
      </button>
      <label htmlFor="backup-text" className="sr-only">
        Exported progress
      </label>
      <textarea id="backup-text" rows={3} spellCheck={false} placeholder="Paste an export here" value={text} onChange={(e) => setText(e.target.value)} />
      <button type="button" className="btn small" onClick={load} disabled={text.trim().length === 0}>
        Load pasted progress
      </button>
      {message ? (
        <p className={`backup-message ${message.tone}`} role="status">
          {message.text}
        </p>
      ) : null}
    </details>
  )
}
