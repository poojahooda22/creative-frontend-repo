import type { Ref } from 'react'

interface FieldProps {
  id: string
  name: string
  label: string
  type: 'text' | 'email' | 'password'
  autoComplete: string
  placeholder: string
  value: string
  onChange: (value: string) => void
  /** Shown under the input at all times, such as the password rule. */
  hint?: string
  /** Replaces the hint and marks the input invalid. */
  error?: string
  inputRef?: Ref<HTMLInputElement>
}

/** A labelled input with Untitled UI's spacing: label, 6 px, input, 6 px, note. */
export function Field({ id, name, label, type, autoComplete, placeholder, value, onChange, hint, error, inputRef }: FieldProps) {
  const note = error ?? hint
  const noteId = note ? `${id}-note` : undefined
  return (
    <div className="field" data-invalid={error ? 'true' : undefined}>
      <label className="field__label" htmlFor={id}>
        {label}
        <span aria-hidden="true">*</span>
      </label>
      <input
        ref={inputRef}
        className="field__input"
        id={id}
        name={name}
        type={type}
        autoComplete={autoComplete}
        placeholder={placeholder}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        required
        aria-invalid={error ? true : undefined}
        aria-describedby={noteId}
        spellCheck={type === 'text' ? undefined : false}
        autoCapitalize={type === 'text' ? 'words' : 'none'}
      />
      {note ? (
        <p className="field__note" id={noteId}>
          {note}
        </p>
      ) : null}
    </div>
  )
}
