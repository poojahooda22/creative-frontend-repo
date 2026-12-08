// Turns Java source text into tokens. Line and column numbers are 1-based and match the editor.

export type TokenKind = 'id' | 'kw' | 'int' | 'long' | 'double' | 'char' | 'string' | 'op' | 'eof'

export interface Token {
  kind: TokenKind
  /** The exact source text for identifiers, keywords and operators. */
  text: string
  /** Literal value: a bigint for int and long, a number for double and char (the UTF-16 unit), a string for string. */
  value?: bigint | number | string
  /** True for hex, octal and binary integer literals, which may use the full unsigned range. */
  radix?: boolean
  start: number
  end: number
  line: number
  col: number
  /** Line and column just past the token, where a missing `;` is reported. */
  endLine: number
  endCol: number
}

/** A problem in the learner's code, reported the way javac words it. */
export class CompileError extends Error {
  line: number
  col: number
  constructor(message: string, line: number, col: number) {
    super(message)
    this.name = 'CompileError'
    this.line = line
    this.col = col
  }
}

const KEYWORDS = new Set([
  'abstract', 'assert', 'boolean', 'break', 'byte', 'case', 'catch', 'char', 'class', 'const', 'continue', 'default', 'do', 'double', 'else',
  'enum', 'extends', 'final', 'finally', 'float', 'for', 'goto', 'if', 'implements', 'import', 'instanceof', 'int', 'interface', 'long',
  'native', 'new', 'package', 'private', 'protected', 'public', 'return', 'short', 'static', 'strictfp', 'super', 'switch', 'synchronized',
  'this', 'throw', 'throws', 'transient', 'try', 'void', 'volatile', 'while', 'true', 'false', 'null',
])

// Longest first. `>` is never joined with a following `>` here: the parser joins them where a shift is meant,
// so that `List<List<Integer>>` needs no special case.
const OPERATORS = [
  '...', '<<=', '->', '::', '++', '--', '&&', '||', '==', '!=', '<=', '>=', '+=', '-=', '*=', '/=', '%=', '&=', '|=', '^=', '<<',
  '(', ')', '{', '}', '[', ']', ';', ',', '.', '=', '>', '<', '!', '~', '?', ':', '+', '-', '*', '/', '&', '|', '^', '%', '@',
]

const isIdStart = (c: string): boolean => (c >= 'a' && c <= 'z') || (c >= 'A' && c <= 'Z') || c === '_' || c === '$' || c > '\u007f'
const isDigit = (c: string): boolean => c >= '0' && c <= '9'
const isIdPart = (c: string): boolean => isIdStart(c) || isDigit(c)

export function tokenize(src: string): Token[] {
  const tokens: Token[] = []
  let i = 0
  let line = 1
  let lineStart = 0

  const fail = (message: string, at: number): never => {
    throw new CompileError(message, line, at - lineStart + 1)
  }

  function readEscape(): number {
    // `i` is on the character after the backslash.
    const c = src[i++]
    switch (c) {
      case 'n': return 10
      case 't': return 9
      case 'r': return 13
      case 'b': return 8
      case 'f': return 12
      case 's': return 32
      case '0': case '1': case '2': case '3': case '4': case '5': case '6': case '7': {
        let v = c.charCodeAt(0) - 48
        const max = c <= '3' ? 2 : 1
        for (let k = 0; k < max && src[i] >= '0' && src[i] <= '7'; k++) v = v * 8 + (src.charCodeAt(i++) - 48)
        return v
      }
      case 'u': {
        while (src[i] === 'u') i++
        const hex = src.slice(i, i + 4)
        if (!/^[0-9a-fA-F]{4}$/.test(hex)) fail('illegal unicode escape', i)
        i += 4
        return parseInt(hex, 16)
      }
      case '\\': return 92
      case "'": return 39
      case '"': return 34
      default:
        return fail('illegal escape character', i - 1)
    }
  }

  function readNumber(start: number): Token {
    let radix = 10
    let digits = ''
    let isFloat = false
    if (src[i] === '0' && (src[i + 1] === 'x' || src[i + 1] === 'X')) {
      radix = 16
      i += 2
      while (/[0-9a-fA-F_]/.test(src[i] ?? '')) digits += src[i++]
    } else if (src[i] === '0' && (src[i + 1] === 'b' || src[i + 1] === 'B')) {
      radix = 2
      i += 2
      while (/[01_]/.test(src[i] ?? '')) digits += src[i++]
    } else {
      while (isDigit(src[i] ?? '') || src[i] === '_') digits += src[i++]
      if (src[i] === '.' && isDigit(src[i + 1] ?? '')) {
        isFloat = true
        digits += src[i++]
        while (isDigit(src[i] ?? '') || src[i] === '_') digits += src[i++]
      } else if (src[i] === '.' && !isIdStart(src[i + 1] ?? '') && src[i + 1] !== '.') {
        // "1." is a double literal.
        isFloat = true
        digits += src[i++]
      }
      if (src[i] === 'e' || src[i] === 'E') {
        const save = i
        let exp = src[i++]
        if (src[i] === '+' || src[i] === '-') exp += src[i++]
        if (isDigit(src[i] ?? '')) {
          while (isDigit(src[i] ?? '')) exp += src[i++]
          digits += exp
          isFloat = true
        } else {
          i = save
        }
      }
    }
    digits = digits.replace(/_/g, '')
    const suffix = src[i] ?? ''
    const make = (kind: TokenKind, value: bigint | number, isRadix: boolean): Token => ({
      kind,
      text: src.slice(start, i),
      value,
      radix: isRadix,
      start,
      end: i,
      line,
      col: start - lineStart + 1,
      endLine: line,
      endCol: i - lineStart + 1,
    })
    if (suffix === 'f' || suffix === 'F') {
      i++
      return fail('float is not supported on this page. Use double: write the number without the f.', start)
    }
    if (suffix === 'd' || suffix === 'D') {
      i++
      return make('double', Number(digits), false)
    }
    if (isFloat) return make('double', Number(digits), false)
    if (digits === '') fail('malformed number', start)
    if (radix === 10 && digits.length > 1 && digits[0] === '0') {
      if (!/^[0-7]+$/.test(digits)) fail('integer number too large', start)
      radix = 8
    }
    const value = radix === 10 ? BigInt(digits) : radix === 16 ? BigInt('0x' + digits) : radix === 8 ? BigInt('0o' + digits) : BigInt('0b' + digits)
    if (suffix === 'L' || suffix === 'l') {
      i++
      return make('long', value, radix !== 10)
    }
    if (isIdStart(src[i] ?? '')) fail('malformed number', start)
    return make('int', value, radix !== 10)
  }

  while (i < src.length) {
    const c = src[i]
    if (c === '\n') {
      i++
      line++
      lineStart = i
      continue
    }
    if (c === ' ' || c === '\t' || c === '\r' || c === '\f') {
      i++
      continue
    }
    if (c === '/' && src[i + 1] === '/') {
      while (i < src.length && src[i] !== '\n') i++
      continue
    }
    if (c === '/' && src[i + 1] === '*') {
      const at = i
      i += 2
      while (i < src.length && !(src[i] === '*' && src[i + 1] === '/')) {
        if (src[i] === '\n') {
          line++
          lineStart = i + 1
        }
        i++
      }
      if (i >= src.length) fail('unterminated comment', at)
      i += 2
      continue
    }
    const start = i
    const col = start - lineStart + 1
    const push = (kind: TokenKind, text: string, value?: bigint | number | string): void => {
      tokens.push({ kind, text, value, start, end: i, line, col, endLine: line, endCol: i - lineStart + 1 })
    }
    if (isIdStart(c)) {
      while (i < src.length && isIdPart(src[i])) i++
      const text = src.slice(start, i)
      // The compiler keeps `$` for the names it generates.
      if (text.includes('$')) fail('names containing $ are not supported on this page', start)
      push(KEYWORDS.has(text) ? 'kw' : 'id', text)
      continue
    }
    if (isDigit(c) || (c === '.' && isDigit(src[i + 1] ?? ''))) {
      if (c === '.') {
        // ".5" style literal
        let digits = '0'
        digits += src[i++]
        while (isDigit(src[i] ?? '') || src[i] === '_') digits += src[i++]
        if (src[i] === 'e' || src[i] === 'E') {
          digits += src[i++]
          if (src[i] === '+' || src[i] === '-') digits += src[i++]
          while (isDigit(src[i] ?? '')) digits += src[i++]
        }
        if (src[i] === 'f' || src[i] === 'F') fail('float is not supported on this page. Use double: write the number without the f.', start)
        if (src[i] === 'd' || src[i] === 'D') i++
        push('double', src.slice(start, i), Number(digits.replace(/_/g, '')))
        continue
      }
      tokens.push(readNumber(start))
      continue
    }
    if (c === "'") {
      i++
      if (src[i] === "'") fail('empty character literal', start)
      if (i >= src.length || src[i] === '\n') fail('unclosed character literal', start)
      let value: number
      if (src[i] === '\\') {
        i++
        value = readEscape()
      } else {
        value = src.charCodeAt(i++)
      }
      if (src[i] !== "'") fail('unclosed character literal', start)
      i++
      push('char', src.slice(start, i), value)
      continue
    }
    if (c === '"') {
      if (src.startsWith('"""', i)) fail('text blocks (""") are not supported on this page. Use ordinary string literals.', start)
      i++
      let value = ''
      for (;;) {
        if (i >= src.length || src[i] === '\n') fail('unclosed string literal', start)
        const d = src[i]
        if (d === '"') {
          i++
          break
        }
        if (d === '\\') {
          i++
          value += String.fromCharCode(readEscape())
        } else {
          value += d
          i++
        }
      }
      push('string', src.slice(start, i), value)
      continue
    }
    let matched = false
    for (const op of OPERATORS) {
      if (src.startsWith(op, i)) {
        i += op.length
        push('op', op)
        matched = true
        break
      }
    }
    if (!matched) fail(`illegal character: '${c}'`, start)
  }
  tokens.push({ kind: 'eof', text: '<end of file>', start: src.length, end: src.length, line, col: src.length - lineStart + 1, endLine: line, endCol: src.length - lineStart + 1 })
  return tokens
}
