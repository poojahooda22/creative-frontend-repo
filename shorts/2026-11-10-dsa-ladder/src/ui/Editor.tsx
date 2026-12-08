// The code editor: CodeMirror 6 with Java or JavaScript, styled from the page's own colour tokens.
import { closeBrackets, closeBracketsKeymap } from '@codemirror/autocomplete'
import { defaultKeymap, history, historyKeymap, indentWithTab } from '@codemirror/commands'
import { java } from '@codemirror/lang-java'
import { javascript } from '@codemirror/lang-javascript'
import { bracketMatching, indentOnInput, indentUnit, syntaxHighlighting } from '@codemirror/language'
import { EditorState, Prec, StateEffect, StateField } from '@codemirror/state'
import { Decoration, EditorView, drawSelection, highlightActiveLine, highlightActiveLineGutter, keymap, lineNumbers, type DecorationSet } from '@codemirror/view'
import { classHighlighter } from '@lezer/highlight'
import { useEffect, useRef } from 'react'
import type { Lang } from '../content/types.ts'

const setErrorLine = StateEffect.define<number | null>()

/** One highlighted line for the latest error. Any edit clears it. */
const errorLineField = StateField.define<DecorationSet>({
  create: () => Decoration.none,
  update(marks, tr) {
    for (const effect of tr.effects) {
      if (!effect.is(setErrorLine)) continue
      if (effect.value === null || effect.value < 1 || effect.value > tr.state.doc.lines) return Decoration.none
      const line = tr.state.doc.line(effect.value)
      return Decoration.set([Decoration.line({ class: 'cm-errorLine' }).range(line.from)])
    }
    return tr.docChanged ? Decoration.none : marks
  },
  provide: (field) => EditorView.decorations.from(field),
})

const theme = EditorView.theme({
  '&': { height: '100%', fontSize: '13.5px', backgroundColor: 'var(--surface)', color: 'var(--ink)' },
  '&.cm-focused': { outline: 'none' },
  '.cm-scroller': { fontFamily: 'var(--f-mono)', lineHeight: '1.6' },
  '.cm-content': { caretColor: 'var(--accent)', padding: '10px 0' },
  '.cm-gutters': { backgroundColor: 'var(--surface)', color: 'var(--muted)', border: 'none' },
  '.cm-lineNumbers .cm-gutterElement': { padding: '0 10px 0 14px', minWidth: '34px' },
  '.cm-activeLine': { backgroundColor: 'var(--line-soft)' },
  '.cm-activeLineGutter': { backgroundColor: 'var(--line-soft)', color: 'var(--ink-2)' },
  '.cm-cursor': { borderLeftColor: 'var(--ink)' },
  '.cm-selectionBackground, &.cm-focused > .cm-scroller > .cm-selectionLayer .cm-selectionBackground': { backgroundColor: 'var(--select)' },
  '.cm-matchingBracket, &.cm-focused .cm-matchingBracket': { backgroundColor: 'var(--accent-soft)', outline: 'none' },
  '.cm-errorLine': { backgroundColor: 'var(--hard-soft)' },
})

interface EditorProps {
  /** Identifies the document. A new key mounts a fresh editor with `initial` as its text. */
  docKey: string
  initial: string
  lang: Lang
  errorLine: number | null
  /** Changes only when the caller asks the editor to move the cursor to `errorLine`. */
  jump: number
  onChange: (code: string) => void
  onRun: () => void
  onSubmit: () => void
}

export function Editor({ docKey, initial, lang, errorLine, jump, onChange, onRun, onSubmit }: EditorProps) {
  const host = useRef<HTMLDivElement>(null)
  const view = useRef<EditorView | null>(null)
  // The editor is created once per document, so its callbacks read the latest props through a ref.
  const latest = useRef({ onChange, onRun, onSubmit })
  latest.current = { onChange, onRun, onSubmit }

  useEffect(() => {
    if (!host.current) return
    const created = new EditorView({
      parent: host.current,
      state: EditorState.create({
        doc: initial,
        extensions: [
          lineNumbers(),
          highlightActiveLine(),
          highlightActiveLineGutter(),
          drawSelection(),
          history(),
          indentOnInput(),
          bracketMatching(),
          closeBrackets(),
          lang === 'java' ? java() : javascript(),
          indentUnit.of(lang === 'java' ? '    ' : '  '),
          EditorState.tabSize.of(4),
          syntaxHighlighting(classHighlighter),
          errorLineField,
          theme,
          Prec.highest(
            keymap.of([
              {
                key: 'Mod-Enter',
                run: () => {
                  latest.current.onRun()
                  return true
                },
              },
              {
                key: 'Mod-Shift-Enter',
                run: () => {
                  latest.current.onSubmit()
                  return true
                },
              },
            ]),
          ),
          keymap.of([...closeBracketsKeymap, ...defaultKeymap, ...historyKeymap, indentWithTab]),
          EditorView.updateListener.of((u) => {
            if (u.docChanged) latest.current.onChange(u.state.doc.toString())
          }),
          EditorView.contentAttributes.of({ 'aria-label': 'Code editor. Press Escape, then Tab, to leave it.' }),
        ],
      }),
    })
    view.current = created
    return () => {
      created.destroy()
      view.current = null
    }
    // `initial` is read once per document on purpose: later edits live in the editor itself.
  }, [docKey, lang])

  useEffect(() => {
    view.current?.dispatch({ effects: setErrorLine.of(errorLine) })
  }, [errorLine, docKey, lang])

  useEffect(() => {
    const v = view.current
    if (!v || jump === 0 || errorLine === null || errorLine < 1 || errorLine > v.state.doc.lines) return
    const line = v.state.doc.line(errorLine)
    v.dispatch({ selection: { anchor: line.from }, effects: EditorView.scrollIntoView(line.from, { y: 'center' }) })
    v.focus()
    // Moves only when the caller bumps `jump`.
  }, [jump])

  return <div className="editor" ref={host} />
}
