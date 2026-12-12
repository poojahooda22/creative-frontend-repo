import { useId, useImperativeHandle, useRef, useState, type FormEvent, type Ref } from 'react'

export interface NewListDialogHandle {
  open: () => void
}

interface NewListDialogProps {
  ref: Ref<NewListDialogHandle>
  /** Called with the cleaned-up name; the dialog closes itself afterwards. */
  onCreate: (name: string) => void
}

/** The "New watchlist" dialog both watchlist panels open. A native modal: Escape closes it and focus returns. */
export function NewListDialog({ ref, onCreate }: NewListDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null)
  const nameRef = useRef<HTMLInputElement>(null)
  const [nameError, setNameError] = useState('')
  const baseId = useId()

  useImperativeHandle(ref, () => ({
    open: () => {
      if (nameRef.current) nameRef.current.value = ''
      setNameError('')
      dialogRef.current?.showModal()
    },
  }))

  const create = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const name = (nameRef.current?.value ?? '').trim().replace(/\s+/g, ' ')
    if (name.length === 0) {
      setNameError('Give the list a name.')
      nameRef.current?.focus()
      return
    }
    setNameError('')
    onCreate(name)
    dialogRef.current?.close()
  }

  return (
    <dialog className="newlist" ref={dialogRef} aria-labelledby={`${baseId}-new-title`}>
      <form className="newlist__form" onSubmit={create} noValidate>
        <h3 className="newlist__title" id={`${baseId}-new-title`}>
          New watchlist
        </h3>
        <label className="newlist__label" htmlFor={`${baseId}-new-name`}>
          Name
        </label>
        <input
          ref={nameRef}
          className="newlist__input"
          id={`${baseId}-new-name`}
          name="name"
          type="text"
          maxLength={40}
          autoComplete="off"
          placeholder="Dividend picks"
          aria-invalid={nameError ? true : undefined}
          aria-describedby={nameError ? `${baseId}-new-error` : undefined}
        />
        {nameError ? (
          <p className="newlist__error" id={`${baseId}-new-error`}>
            {nameError}
          </p>
        ) : null}
        <div className="newlist__actions">
          <button className="newlist__cancel" type="button" onClick={() => dialogRef.current?.close()}>
            Cancel
          </button>
          <button className="newlist__create" type="submit">
            Create
          </button>
        </div>
      </form>
    </dialog>
  )
}
