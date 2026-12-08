// Small text renderers: inline `code` and **bold** in problem prose, and highlighted read-only code.
import { javaLanguage } from '@codemirror/lang-java'
import { javascriptLanguage } from '@codemirror/lang-javascript'
import { classHighlighter, highlightCode } from '@lezer/highlight'
import type { ReactNode } from 'react'
import type { Lang } from '../content/types.ts'

/** Renders `code`, **bold** and powers such as n^2 inside one line of prose. Everything else is plain text. */
export function Inline({ text }: { text: string }): ReactNode {
  const parts: ReactNode[] = []
  const pattern = /`([^`]+)`|\*\*([^*]+)\*\*|\^(\d+|[a-z])(?![A-Za-z0-9])/g
  let last = 0
  let key = 0
  for (let m = pattern.exec(text); m !== null; m = pattern.exec(text)) {
    if (m.index > last) parts.push(text.slice(last, m.index))
    if (m[1] !== undefined) parts.push(<code key={key++}>{m[1]}</code>)
    else if (m[2] !== undefined) parts.push(<strong key={key++}>{m[2]}</strong>)
    else parts.push(<sup key={key++}>{m[3]}</sup>)
    last = m.index + m[0].length
  }
  if (last < text.length) parts.push(text.slice(last))
  return parts
}

/** Paragraphs, with runs of "- " entries grouped into lists. */
export function Prose({ blocks }: { blocks: string[] }): ReactNode {
  const out: ReactNode[] = []
  let items: string[] = []
  const flushItems = (): void => {
    if (items.length === 0) return
    out.push(
      <ul key={`l${out.length}`}>
        {items.map((item, i) => (
          <li key={i}>
            <Inline text={item} />
          </li>
        ))}
      </ul>,
    )
    items = []
  }
  for (const block of blocks) {
    if (block.startsWith('- ')) {
      items.push(block.slice(2))
      continue
    }
    flushItems()
    out.push(
      <p key={`p${out.length}`}>
        <Inline text={block} />
      </p>,
    )
  }
  flushItems()
  return out
}

/** Read-only code with the same token classes the editor uses. */
export function CodeBlock({ code, lang }: { code: string; lang: Lang }): ReactNode {
  const parser = lang === 'java' ? javaLanguage.parser : javascriptLanguage.parser
  const parts: ReactNode[] = []
  let key = 0
  highlightCode(
    code,
    parser.parse(code),
    classHighlighter,
    (text, classes) => {
      parts.push(classes ? <span key={key++} className={classes}>{text}</span> : text)
    },
    () => {
      parts.push('\n')
    },
  )
  return (
    <pre className="code">
      <code>{parts}</code>
    </pre>
  )
}
