import { Check } from '@phosphor-icons/react'
import { useEffect, useId, useRef, useState, type KeyboardEvent } from 'react'
import chevronDown16 from './fno/chevron-down-16.svg'
import './select.css'

export interface SelectOption<T extends string> {
  value: T
  label: string
}

interface SelectProps<T extends string> {
  /** The accessible name; the chip itself shows only the chosen option. */
  label: string
  value: T
  options: readonly SelectOption<T>[]
  onChange: (value: T) => void
  className?: string
  /** chip: a filter chip (F&O); plain: text with a chevron; field: a full-width input box. */
  variant?: 'chip' | 'plain' | 'field'
}

/**
 * A select drawn in the dashboard's own style. The browser's native list can't be themed (its
 * background, corners and font come from the operating system), so this follows the WAI-ARIA APG
 * select-only combobox instead: focus stays on the button, the highlighted option is announced
 * through aria-activedescendant, and the keys match a native select.
 */
export function Select<T extends string>({ label, value, options, onChange, className, variant = 'chip' }: SelectProps<T>) {
  const [open, setOpen] = useState(false)
  const [active, setActive] = useState(0)
  const rootRef = useRef<HTMLDivElement>(null)
  const labelId = useId()
  const listId = useId()
  const optionId = (index: number) => `${listId}-option-${index}`
  const selectedIndex = Math.max(
    0,
    options.findIndex((option) => option.value === value),
  )
  const last = options.length - 1

  // A click or tap anywhere else closes the list. Blur alone isn't enough: Safari doesn't focus a
  // button when it's clicked, so the button would never lose focus.
  useEffect(() => {
    if (!open) return
    const onPointerDown = (event: globalThis.PointerEvent) => {
      if (event.target instanceof Node && rootRef.current?.contains(event.target)) return
      setOpen(false)
    }
    document.addEventListener('pointerdown', onPointerDown)
    return () => document.removeEventListener('pointerdown', onPointerDown)
  }, [open])

  // A long list scrolls: keep the highlighted option in view as the arrow keys move through it.
  useEffect(() => {
    if (open) document.getElementById(`${listId}-option-${active}`)?.scrollIntoView({ block: 'nearest' })
  }, [open, active, listId])

  const show = (index: number) => {
    setActive(index)
    setOpen(true)
  }

  const choose = (index: number) => {
    setOpen(false)
    if (options[index].value !== value) onChange(options[index].value)
  }

  // Type a letter to jump to the next option that starts with it.
  const jump = (key: string, from: number): number | null => {
    const letter = key.toLowerCase()
    for (let step = 1; step <= options.length; step += 1) {
      const index = (from + step) % options.length
      if (options[index].label.toLowerCase().startsWith(letter)) return index
    }
    return null
  }

  const onKeyDown = (event: KeyboardEvent<HTMLButtonElement>) => {
    const printable = event.key.length === 1 && event.key !== ' ' && !event.ctrlKey && !event.metaKey && !event.altKey
    if (!open) {
      if (['ArrowDown', 'ArrowUp', 'Enter', ' '].includes(event.key)) {
        event.preventDefault()
        show(selectedIndex)
      } else if (event.key === 'Home') {
        event.preventDefault()
        show(0)
      } else if (event.key === 'End') {
        event.preventDefault()
        show(last)
      } else if (printable) {
        const index = jump(event.key, selectedIndex)
        if (index !== null) show(index)
      }
      return
    }
    switch (event.key) {
      case 'ArrowDown':
        event.preventDefault()
        setActive((index) => Math.min(last, index + 1))
        return
      case 'ArrowUp':
        event.preventDefault()
        if (event.altKey) choose(active)
        else setActive((index) => Math.max(0, index - 1))
        return
      case 'Home':
        event.preventDefault()
        setActive(0)
        return
      case 'End':
        event.preventDefault()
        setActive(last)
        return
      case 'Enter':
      case ' ':
        event.preventDefault()
        choose(active)
        return
      case 'Escape':
        event.preventDefault()
        setOpen(false)
        return
      case 'Tab':
        // As the APG pattern does: keep the highlighted option and let focus move on.
        choose(active)
        return
      default:
        if (printable) {
          const index = jump(event.key, active)
          if (index !== null) setActive(index)
        }
    }
  }

  return (
    <div ref={rootRef} className={['select', `select--${variant}`, className].filter(Boolean).join(' ')}>
      <span id={labelId} className="sr-only">
        {label}
      </span>
      <button
        type="button"
        role="combobox"
        className={variant === 'chip' ? 'chip select__button' : 'select__button'}
        aria-labelledby={labelId}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={listId}
        aria-activedescendant={open ? optionId(active) : undefined}
        onClick={() => (open ? setOpen(false) : show(selectedIndex))}
        onKeyDown={onKeyDown}
        onBlur={(event) => {
          if (!(event.relatedTarget instanceof Node && rootRef.current?.contains(event.relatedTarget))) setOpen(false)
        }}
      >
        <span className="select__value">{options[selectedIndex].label}</span>
        <img className="select__chevron" src={chevronDown16} alt="" width={16} height={16} />
      </button>
      {/* Pressing an option must not take focus from the button, which owns the keyboard. */}
      <ul id={listId} className="select__list" role="listbox" aria-labelledby={labelId} hidden={!open} onMouseDown={(event) => event.preventDefault()}>
        {options.map((option, index) => {
          const selected = option.value === value
          return (
            <li
              key={option.value}
              id={optionId(index)}
              className="select__option"
              role="option"
              aria-selected={selected}
              data-active={index === active || undefined}
              onMouseMove={() => setActive(index)}
              onClick={() => choose(index)}
            >
              <span>{option.label}</span>
              {selected ? <Check className="select__check" size={14} weight="bold" aria-hidden="true" /> : null}
            </li>
          )
        })}
      </ul>
    </div>
  )
}
