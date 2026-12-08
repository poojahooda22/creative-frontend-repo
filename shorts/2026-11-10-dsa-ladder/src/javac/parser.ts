// A recursive-descent parser for the Java this page supports. Error messages follow javac's wording
// and line numbers, because learners will meet the same messages on other judges.
import type {
  Block,
  CatchClause,
  ClassDecl,
  CompilationUnit,
  Expr,
  LambdaParam,
  LocalDecl,
  Member,
  ParamNode,
  Pos,
  PrimName,
  Stmt,
  SwitchCase,
  TypeArgNode,
  TypeNode,
  TypeParamNode,
} from './ast.ts'
import { CompileError, tokenize, type Token } from './lexer.ts'

const PRIMS = new Set(['int', 'long', 'double', 'boolean', 'char', 'byte', 'short', 'float'])
const ASSIGN_OPS = new Set(['=', '+=', '-=', '*=', '/=', '%=', '&=', '|=', '^=', '<<='])
const BINARY_PREC: Record<string, number> = {
  '||': 1,
  '&&': 2,
  '|': 3,
  '^': 4,
  '&': 5,
  '==': 6,
  '!=': 6,
  '<': 7,
  '>': 7,
  '<=': 7,
  '>=': 7,
  instanceof: 7,
  '<<': 8,
  '>>': 8,
  '>>>': 8,
  '+': 9,
  '-': 9,
  '*': 10,
  '/': 10,
  '%': 10,
}

interface Modifiers {
  isStatic: boolean
  isFinal: boolean
  isAbstract: boolean
  isPrivate: boolean
  isDefault: boolean
}

const UNSUPPORTED = 'is not supported on this page'

class Parser {
  private toks: Token[]
  private p = 0

  constructor(source: string) {
    this.toks = tokenize(source)
  }

  // ---- token helpers ----

  private get tok(): Token {
    return this.toks[this.p]
  }

  private peek(n = 1): Token {
    return this.toks[Math.min(this.p + n, this.toks.length - 1)]
  }

  private posOf(t: Token): Pos {
    return { line: t.line, col: t.col }
  }

  private here(): Pos {
    return this.posOf(this.tok)
  }

  private is(text: string, t: Token = this.tok): boolean {
    return (t.kind === 'op' || t.kind === 'kw') && t.text === text
  }

  private isIdent(text: string, t: Token = this.tok): boolean {
    return t.kind === 'id' && t.text === text
  }

  private accept(text: string): boolean {
    if (this.is(text)) {
      this.p++
      return true
    }
    return false
  }

  private fail(message: string, t: Token = this.tok): never {
    throw new CompileError(message, t.line, t.col)
  }

  /** An error placed just after the previous token, which is where javac reports a missing `;` or `)`. */
  private failAfterPrev(message: string): never {
    const prev = this.toks[Math.max(0, this.p - 1)]
    if (this.tok.kind === 'eof') throw new CompileError('reached end of file while parsing', prev.line, prev.col)
    throw new CompileError(message, prev.endLine, prev.endCol)
  }

  private expect(text: string): Token {
    if (!this.is(text)) this.failAfterPrev(`'${text}' expected`)
    return this.toks[this.p++]
  }

  private ident(): string {
    if (this.tok.kind !== 'id') {
      if (this.tok.kind === 'eof') this.failAfterPrev('<identifier> expected')
      this.fail('<identifier> expected')
    }
    return this.toks[this.p++].text
  }

  private adjacent(a: Token, b: Token): boolean {
    return a.end === b.start
  }

  /** Runs `fn`; when it fails to parse, puts the position back and returns null. */
  private attempt<T>(fn: () => T): T | null {
    const save = this.p
    try {
      return fn()
    } catch (e) {
      if (e instanceof CompileError) {
        this.p = save
        return null
      }
      throw e
    }
  }

  // ---- declarations ----

  unit(): CompilationUnit {
    if (this.is('package')) this.skipPast(';')
    while (this.is('import')) this.skipPast(';')
    const classes: ClassDecl[] = []
    while (this.tok.kind !== 'eof') {
      if (this.accept(';')) continue
      const mods = this.modifiers()
      classes.push(this.classDecl(mods, false))
    }
    return { classes }
  }

  private skipPast(text: string): void {
    while (this.tok.kind !== 'eof' && !this.is(text)) this.p++
    this.expect(text)
  }

  private modifiers(): Modifiers {
    const m: Modifiers = { isStatic: false, isFinal: false, isAbstract: false, isPrivate: false, isDefault: false }
    for (;;) {
      const t = this.tok
      if (this.is('@') && !this.is('interface', this.peek())) {
        this.p++
        this.ident()
        while (this.accept('.')) this.ident()
        if (this.is('(')) this.skipBalanced('(', ')')
        continue
      }
      if (t.kind === 'kw') {
        if (t.text === 'static') m.isStatic = true
        else if (t.text === 'final') m.isFinal = true
        else if (t.text === 'abstract') m.isAbstract = true
        else if (t.text === 'private') m.isPrivate = true
        else if (t.text === 'default' && !this.is(':', this.peek()) && !this.is('->', this.peek())) m.isDefault = true
        else if (!['public', 'protected', 'native', 'synchronized', 'transient', 'volatile', 'strictfp'].includes(t.text)) break
        this.p++
        continue
      }
      if (t.kind === 'id' && (t.text === 'sealed' || t.text === 'non') && (this.is('class', this.peek()) || this.is('interface', this.peek()) || this.is('abstract', this.peek()))) {
        this.p++
        continue
      }
      break
    }
    return m
  }

  private skipBalanced(open: string, close: string): void {
    let depth = 0
    for (;;) {
      if (this.tok.kind === 'eof') this.failAfterPrev(`'${close}' expected`)
      if (this.is(open)) depth++
      else if (this.is(close)) {
        depth--
        if (depth === 0) {
          this.p++
          return
        }
      }
      this.p++
    }
  }

  private typeParams(): TypeParamNode[] {
    const out: TypeParamNode[] = []
    if (!this.accept('<')) return out
    do {
      const pos = this.here()
      const name = this.ident()
      let bound: TypeNode | null = null
      if (this.accept('extends')) {
        bound = this.type()
        while (this.accept('&')) this.type()
      }
      out.push({ name, bound, pos })
    } while (this.accept(','))
    this.expect('>')
    return out
  }

  private classDecl(mods: Modifiers, nested: boolean): ClassDecl {
    const pos = this.here()
    if (this.is('enum')) this.fail(`enum ${UNSUPPORTED} yet. Use int constants or a class.`)
    let form: ClassDecl['form']
    if (this.accept('class')) form = 'class'
    else if (this.accept('interface')) form = 'interface'
    else if (this.isIdent('record') && this.peek().kind === 'id') {
      this.p++
      form = 'record'
    } else if (this.is('@') && this.is('interface', this.peek())) {
      return this.fail(`annotation declarations ${UNSUPPORTED}`)
    } else {
      return this.fail('class, interface, enum, or record expected')
    }
    const name = this.ident()
    const typeParams = this.typeParams()
    let components: ParamNode[] = []
    if (form === 'record') components = this.params()
    let superclass: TypeNode | null = null
    const interfaces: TypeNode[] = []
    if (this.accept('extends')) {
      if (form === 'interface') {
        do interfaces.push(this.type())
        while (this.accept(','))
      } else {
        superclass = this.type()
      }
    }
    if (this.accept('implements')) {
      do interfaces.push(this.type())
      while (this.accept(','))
    }
    if (this.isIdent('permits')) {
      this.p++
      do this.type()
      while (this.accept(','))
    }
    this.expect('{')
    const members: Member[] = []
    while (!this.is('}')) {
      if (this.tok.kind === 'eof') this.failAfterPrev("'}' expected")
      if (this.accept(';')) continue
      members.push(this.member(name, form))
    }
    const end = this.here()
    this.expect('}')
    return {
      form,
      name,
      typeParams,
      superclass,
      interfaces,
      members,
      components,
      isStatic: mods.isStatic || form !== 'class' || !nested,
      isAbstract: mods.isAbstract || form === 'interface',
      pos,
      end,
    }
  }

  private member(className: string, form: ClassDecl['form']): Member {
    const pos = this.here()
    const mods = this.modifiers()
    if (this.is('{')) return { kind: 'init', isStatic: mods.isStatic, body: this.block(), pos }
    if (this.is('class') || this.is('interface') || this.is('enum') || (this.isIdent('record') && this.peek().kind === 'id' && this.is('(', this.peek(2)))) {
      const decl = this.classDecl(mods, true)
      if (form === 'interface') decl.isStatic = true
      return { kind: 'class', decl, pos }
    }
    const typeParams = this.typeParams()
    // Constructor: the class name followed by "(".
    if (this.tok.kind === 'id' && this.tok.text === className && this.is('(', this.peek())) {
      this.p++
      const params = this.params()
      this.skipThrows()
      return { kind: 'ctor', params, body: this.block(), pos }
    }
    if (this.tok.kind === 'id' && this.tok.text === className && this.is('{', this.peek()) && form === 'record') {
      return this.fail(`compact record constructors ${UNSUPPORTED}. Write the full constructor.`)
    }
    if (this.tok.kind === 'id' && this.is('(', this.peek())) this.fail('invalid method declaration; return type required')
    let ret: TypeNode | null = null
    if (!this.accept('void')) ret = this.type()
    const namePos = this.here()
    const name = this.ident()
    if (this.is('(')) {
      const params = this.params()
      while (this.accept('[')) {
        this.expect(']')
        if (ret) ret = { kind: 'array', elem: ret, pos: ret.pos }
      }
      this.skipThrows()
      let body: Block | null = null
      if (this.is('{')) {
        if (form === 'interface' && !mods.isStatic && !mods.isDefault && !mods.isPrivate) this.fail('interface abstract methods cannot have body')
        if (form === 'interface') this.fail(`default and static methods in interfaces ${UNSUPPORTED}. Put the method in a class.`, this.toks[this.p - 1])
        body = this.block()
      } else {
        this.expect(';')
      }
      return {
        kind: 'method',
        name,
        typeParams,
        ret,
        params,
        body,
        isStatic: mods.isStatic,
        isAbstract: mods.isAbstract || (form === 'interface' && body === null),
        isPrivate: mods.isPrivate,
        pos: namePos,
      }
    }
    if (ret === null) this.fail("'(' expected")
    const type = ret as TypeNode
    const decls = this.declarators(name, namePos)
    this.expect(';')
    return { kind: 'field', type, decls, isStatic: mods.isStatic || form === 'interface', isFinal: mods.isFinal || form === 'interface', isPrivate: mods.isPrivate, pos }
  }

  private skipThrows(): void {
    if (this.accept('throws')) {
      do this.type()
      while (this.accept(','))
    }
  }

  private params(): ParamNode[] {
    this.expect('(')
    const out: ParamNode[] = []
    if (!this.is(')')) {
      do {
        this.modifiers()
        const pos = this.here()
        let type = this.type()
        const varargs = this.accept('...')
        const name = this.ident()
        while (this.accept('[')) {
          this.expect(']')
          type = { kind: 'array', elem: type, pos: type.pos }
        }
        out.push({ name, type, varargs, pos })
      } while (this.accept(','))
    }
    this.expect(')')
    return out
  }

  /** Declarators after the first name has been read: `= init`, then `, name = init` and so on. */
  private declarators(firstName: string, firstPos: Pos): LocalDecl[] {
    const out: LocalDecl[] = []
    let name = firstName
    let pos = firstPos
    for (;;) {
      let dims = 0
      while (this.accept('[')) {
        this.expect(']')
        dims++
      }
      let init: Expr | null = null
      if (this.accept('=')) init = this.is('{') ? this.arrayInit() : this.expr()
      out.push({ name, dims, init, pos })
      if (!this.accept(',')) break
      pos = this.here()
      name = this.ident()
    }
    return out
  }

  // ---- types ----

  type(): TypeNode {
    const pos = this.here()
    let base: TypeNode
    if (this.tok.kind === 'kw' && PRIMS.has(this.tok.text)) {
      const name = this.toks[this.p++].text as PrimName
      if (name === 'float') throw new CompileError(`float ${UNSUPPORTED}. Use double.`, pos.line, pos.col)
      base = { kind: 'prim', name, pos }
    } else if (this.tok.kind === 'id') {
      let name = this.ident()
      let args: TypeArgNode[] | null = null
      for (;;) {
        if (this.is('<')) args = this.typeArgs()
        if (this.is('.') && this.peek().kind === 'id') {
          this.p++
          name += '.' + this.ident()
          continue
        }
        break
      }
      base = { kind: 'named', name, args, diamond: false, pos }
    } else {
      if (this.tok.kind === 'eof') this.failAfterPrev('<identifier> expected')
      return this.fail(this.is('void') ? "illegal start of type" : '<identifier> expected')
    }
    while (this.is('[') && this.is(']', this.peek())) {
      this.p += 2
      base = { kind: 'array', elem: base, pos }
    }
    return base
  }

  private typeArgs(): TypeArgNode[] {
    this.expect('<')
    const out: TypeArgNode[] = []
    do {
      const pos = this.here()
      if (this.accept('?')) {
        if (this.accept('extends')) out.push({ kind: 'wild', bound: 'extends', type: this.type(), pos })
        else if (this.accept('super')) out.push({ kind: 'wild', bound: 'super', type: this.type(), pos })
        else out.push({ kind: 'wild', bound: null, type: null, pos })
      } else {
        out.push(this.type())
      }
    } while (this.accept(','))
    this.expect('>')
    return out
  }

  // ---- statements ----

  block(): Block {
    const pos = this.here()
    this.expect('{')
    const body: Stmt[] = []
    while (!this.is('}')) {
      if (this.tok.kind === 'eof') this.failAfterPrev("'}' expected")
      body.push(this.statement())
    }
    const end = this.here()
    this.p++
    return { kind: 'block', body, pos, end }
  }

  private isLocalDeclStart(): boolean {
    const t = this.tok
    if (t.kind === 'kw') return PRIMS.has(t.text) || t.text === 'final'
    if (t.kind !== 'id') return false
    if (this.is('@')) return true
    const save = this.p
    const type = this.attempt(() => this.type())
    const ok = type !== null && this.tok.kind === 'id' && ['=', ';', ',', '[', ':'].some((s) => this.is(s, this.peek()))
    this.p = save
    return ok
  }

  private localDecl(): Stmt {
    const pos = this.here()
    const mods = this.modifiers()
    let type = this.type()
    if (type.kind === 'named' && type.name === 'var' && type.args === null) type = { kind: 'var', pos: type.pos }
    const namePos = this.here()
    const name = this.ident()
    const decls = this.declarators(name, namePos)
    return { kind: 'local', type, decls, isFinal: mods.isFinal, pos }
  }

  statement(): Stmt {
    const t = this.tok
    const pos = this.here()
    if (t.kind === 'op') {
      if (t.text === '{') return this.block()
      if (t.text === ';') {
        this.p++
        return { kind: 'empty', pos }
      }
      if (t.text === '@') {
        const s = this.localDecl()
        this.expect(';')
        return s
      }
    }
    if (t.kind === 'kw') {
      switch (t.text) {
        case 'if': {
          this.p++
          this.expect('(')
          const test = this.expr()
          this.expect(')')
          const then = this.statement()
          const otherwise = this.accept('else') ? this.statement() : null
          return { kind: 'if', test, then, else: otherwise, pos }
        }
        case 'while': {
          this.p++
          this.expect('(')
          const test = this.expr()
          this.expect(')')
          return { kind: 'while', test, body: this.statement(), pos }
        }
        case 'do': {
          this.p++
          const body = this.statement()
          this.expect('while')
          this.expect('(')
          const test = this.expr()
          this.expect(')')
          this.expect(';')
          return { kind: 'do', body, test, pos }
        }
        case 'for':
          return this.forStatement()
        case 'return': {
          this.p++
          const value = this.is(';') ? null : this.expr()
          this.expect(';')
          return { kind: 'return', value, pos }
        }
        case 'break':
        case 'continue': {
          this.p++
          const label = this.tok.kind === 'id' ? this.ident() : null
          this.expect(';')
          return { kind: t.text, label, pos }
        }
        case 'throw': {
          this.p++
          const value = this.expr()
          this.expect(';')
          return { kind: 'throw', value, pos }
        }
        case 'try':
          return this.tryStatement()
        case 'switch': {
          // A switch at statement level is always a switch statement, even in arrow form.
          this.p++
          this.expect('(')
          const subject = this.expr()
          this.expect(')')
          const { cases, arrow } = this.switchBody(false)
          return { kind: 'switch', subject, cases, arrow, pos }
        }
        case 'else':
          return this.fail("'else' without 'if'")
        case 'case':
        case 'default':
          return this.fail(`orphaned ${t.text}`)
        case 'catch':
          return this.fail("'catch' without 'try'")
        case 'finally':
          return this.fail("'finally' without 'try'")
        case 'assert': {
          // Assertions are off by default in Java, so the statement does nothing.
          this.p++
          this.expr()
          if (this.accept(':')) this.expr()
          this.expect(';')
          return { kind: 'empty', pos }
        }
        case 'synchronized':
          return this.fail(`synchronized ${UNSUPPORTED}. This page runs one thread.`)
        case 'class':
        case 'interface':
        case 'enum':
        case 'abstract':
          return this.fail(`classes declared inside a method ${UNSUPPORTED}. Declare the class beside the method, inside Solution.`)
        case 'this':
        case 'super':
          if (this.is('(', this.peek())) {
            this.p++
            const args = this.args()
            this.expect(';')
            return { kind: 'ctorCall', isSuper: t.text === 'super', args, pos }
          }
          break
        default:
          break
      }
    }
    if (t.kind === 'id' && this.is(':', this.peek())) {
      this.p += 2
      return { kind: 'labeled', label: t.text, body: this.statement(), pos }
    }
    if (t.kind === 'id' && t.text === 'yield' && !this.is('=', this.peek()) && !this.is('.', this.peek()) && !this.is('(', this.peek())) {
      this.fail(`yield ${UNSUPPORTED}. Use the arrow form with one expression per case.`)
    }
    if (this.isLocalDeclStart()) {
      const s = this.localDecl()
      this.expect(';')
      return s
    }
    const expr = this.expr()
    if (!['assign', 'incdec', 'call', 'new'].includes(expr.kind)) {
      if (this.is(';')) throw new CompileError('not a statement', expr.pos.line, expr.pos.col)
      this.failAfterPrev("';' expected")
    }
    this.expect(';')
    return { kind: 'expr', expr, pos }
  }

  private forStatement(): Stmt {
    const pos = this.here()
    this.p++
    this.expect('(')
    const init: Stmt[] = []
    if (!this.is(';')) {
      if (this.isLocalDeclStart()) {
        const declPos = this.here()
        const mods = this.modifiers()
        let type = this.type()
        if (type.kind === 'named' && type.name === 'var' && type.args === null) type = { kind: 'var', pos: type.pos }
        const namePos = this.here()
        const name = this.ident()
        if (this.accept(':')) {
          const iter = this.expr()
          this.expect(')')
          return { kind: 'foreach', varType: type, name, iter, body: this.statement(), pos }
        }
        init.push({ kind: 'local', type, decls: this.declarators(name, namePos), isFinal: mods.isFinal, pos: declPos })
      } else {
        do {
          const e = this.expr()
          init.push({ kind: 'expr', expr: e, pos: e.pos })
        } while (this.accept(','))
      }
    }
    this.expect(';')
    const test = this.is(';') ? null : this.expr()
    this.expect(';')
    const update: Expr[] = []
    if (!this.is(')')) {
      do update.push(this.expr())
      while (this.accept(','))
    }
    this.expect(')')
    return { kind: 'for', init, test, update, body: this.statement(), pos }
  }

  private tryStatement(): Stmt {
    const pos = this.here()
    this.p++
    if (this.is('(')) this.fail(`try-with-resources ${UNSUPPORTED}`)
    const body = this.block()
    const catches: CatchClause[] = []
    while (this.is('catch')) {
      const cpos = this.here()
      this.p++
      this.expect('(')
      this.modifiers()
      const types = [this.type()]
      while (this.accept('|')) types.push(this.type())
      const name = this.ident()
      this.expect(')')
      catches.push({ types, name, body: this.block(), pos: cpos })
    }
    const fin = this.accept('finally') ? this.block() : null
    if (catches.length === 0 && fin === null) throw new CompileError("'try' without 'catch', 'finally' or resource declarations", pos.line, pos.col)
    return { kind: 'try', body, catches, finally: fin, pos }
  }

  private switchBody(asExpression: boolean): { cases: SwitchCase[]; arrow: boolean } {
    this.expect('{')
    const cases: SwitchCase[] = []
    let arrow: boolean | null = null
    while (!this.is('}')) {
      if (this.tok.kind === 'eof') this.failAfterPrev("'}' expected")
      const pos = this.here()
      const labels: Expr[] = []
      let isDefault = false
      if (this.accept('default')) {
        isDefault = true
      } else if (this.accept('case')) {
        do {
          if (this.accept('default')) isDefault = true
          else labels.push(this.ternary())
        } while (this.accept(','))
      } else {
        this.fail("case, default, or '}' expected")
      }
      const thisArrow = this.is('->')
      if (arrow === null) arrow = thisArrow
      else if (arrow !== thisArrow) this.fail('different case kinds used in the switch')
      if (thisArrow) {
        this.p++
        if (this.is('{')) {
          cases.push({ labels, isDefault, body: [this.block()], arrowExpr: null, pos })
        } else if (this.is('throw')) {
          cases.push({ labels, isDefault, body: [this.statement()], arrowExpr: null, pos })
        } else {
          const e = this.expr()
          this.expect(';')
          if (asExpression) cases.push({ labels, isDefault, body: [], arrowExpr: e, pos })
          else cases.push({ labels, isDefault, body: [{ kind: 'expr', expr: e, pos: e.pos }], arrowExpr: null, pos })
        }
      } else {
        this.expect(':')
        const body: Stmt[] = []
        while (!this.is('case') && !this.is('default') && !this.is('}')) {
          // peek(0), not this.tok: the checker would otherwise keep an earlier narrowing of the token kind.
          if (this.peek(0).kind === 'eof') this.failAfterPrev("'}' expected")
          body.push(this.statement())
        }
        cases.push({ labels, isDefault, body, arrowExpr: null, pos })
      }
    }
    this.p++
    return { cases, arrow: arrow ?? false }
  }

  // ---- expressions ----

  private args(): Expr[] {
    this.expect('(')
    const out: Expr[] = []
    if (!this.is(')')) {
      do out.push(this.expr())
      while (this.accept(','))
    }
    if (!this.is(')')) this.failAfterPrev("')' or ',' expected")
    this.p++
    return out
  }

  private isLambdaStart(): boolean {
    const t = this.tok
    if (t.kind === 'id') return this.is('->', this.peek())
    if (!this.is('(')) return false
    let depth = 0
    for (let k = this.p; k < this.toks.length; k++) {
      const x = this.toks[k]
      if (x.kind === 'eof') return false
      if (this.is('(', x)) depth++
      else if (this.is(')', x)) {
        depth--
        if (depth === 0) return this.is('->', this.toks[k + 1])
      }
    }
    return false
  }

  private lambda(): Expr {
    const pos = this.here()
    const params: LambdaParam[] = []
    if (this.tok.kind === 'id') {
      params.push({ name: this.ident(), type: null, pos })
    } else {
      this.expect('(')
      if (!this.is(')')) {
        do {
          const ppos = this.here()
          this.modifiers()
          if (this.peek(0).kind === 'id' && (this.is(',', this.peek()) || this.is(')', this.peek()))) {
            params.push({ name: this.ident(), type: null, pos: ppos })
          } else {
            let type: TypeNode | null = this.type()
            if (type.kind === 'named' && type.name === 'var' && type.args === null) type = null
            params.push({ name: this.ident(), type, pos: ppos })
          }
        } while (this.accept(','))
      }
      this.expect(')')
    }
    this.expect('->')
    const body = this.is('{') ? this.block() : this.expr()
    return { kind: 'lambda', params, body, pos }
  }

  expr(): Expr {
    if (this.isLambdaStart()) return this.lambda()
    const left = this.ternary()
    const t = this.tok
    let op: string | null = null
    let width = 1
    if (t.kind === 'op' && ASSIGN_OPS.has(t.text)) op = t.text
    else if (this.is('>')) {
      const t1 = this.peek()
      const t2 = this.peek(2)
      if (this.is('>=', t1) && this.adjacent(t, t1)) {
        op = '>>='
        width = 2
      } else if (this.is('>', t1) && this.adjacent(t, t1) && this.is('>=', t2) && this.adjacent(t1, t2)) {
        op = '>>>='
        width = 3
      }
    }
    if (op === null) return left
    const pos = this.here()
    this.p += width
    const value = this.is('{') && op === '=' ? this.arrayInitMisplaced() : this.expr()
    return { kind: 'assign', op, target: left, value, pos }
  }

  private arrayInitMisplaced(): Expr {
    return this.fail('illegal start of expression')
  }

  ternary(): Expr {
    const test = this.binary(1)
    if (!this.is('?')) return test
    const pos = this.here()
    this.p++
    const then = this.expr()
    this.expect(':')
    const otherwise = this.isLambdaStart() ? this.lambda() : this.ternary()
    return { kind: 'cond', test, then, else: otherwise, pos }
  }

  /** The binary operator at the current position and how many tokens it spans, or null. */
  private binaryOp(): { op: string; width: number } | null {
    const t = this.tok
    if (t.kind === 'kw') return t.text === 'instanceof' ? { op: 'instanceof', width: 1 } : null
    if (t.kind !== 'op') return null
    if (t.text === '>') {
      const t1 = this.peek()
      const t2 = this.peek(2)
      if (this.is('>', t1) && this.adjacent(t, t1)) {
        if (this.is('>', t2) && this.adjacent(t1, t2)) return { op: '>>>', width: 3 }
        if (this.is('>=', t2) && this.adjacent(t1, t2)) return null
        return { op: '>>', width: 2 }
      }
      if (this.is('>=', t1) && this.adjacent(t, t1)) return null
      return { op: '>', width: 1 }
    }
    return t.text in BINARY_PREC ? { op: t.text, width: 1 } : null
  }

  private binary(minPrec: number): Expr {
    let left = this.unary()
    for (;;) {
      const found = this.binaryOp()
      if (!found) return left
      const prec = BINARY_PREC[found.op]
      if (prec < minPrec) return left
      const pos = this.here()
      this.p += found.width
      if (found.op === 'instanceof') {
        this.modifiers()
        const type = this.type()
        if (this.tok.kind === 'id') this.fail(`pattern matching with instanceof ${UNSUPPORTED}. Cast on the next line.`)
        left = { kind: 'instanceof', operand: left, type, pos }
        continue
      }
      const right = this.binary(prec + 1)
      left = { kind: 'binary', op: found.op, left, right, pos }
    }
  }

  private startsCastOperand(t: Token): boolean {
    if (t.kind === 'id' || t.kind === 'int' || t.kind === 'long' || t.kind === 'double' || t.kind === 'char' || t.kind === 'string') return true
    if (t.kind === 'kw') return ['this', 'super', 'new', 'true', 'false', 'null', 'switch'].includes(t.text) || PRIMS.has(t.text)
    return t.kind === 'op' && (t.text === '(' || t.text === '!' || t.text === '~')
  }

  private unary(): Expr {
    const t = this.tok
    const pos = this.here()
    if (t.kind === 'op') {
      if (t.text === '+' || t.text === '-') {
        this.p++
        // The most negative int and long can only be written as a negated literal.
        const lit = this.tok
        if (t.text === '-' && (lit.kind === 'int' || lit.kind === 'long') && !lit.radix) {
          const limit = lit.kind === 'int' ? 2147483648n : 9223372036854775808n
          if (lit.value === limit) {
            this.p++
            const value = lit.kind === 'int' ? -2147483648 : -9223372036854775808n
            return this.postfixOps({ kind: 'lit', type: lit.kind, value, pos })
          }
        }
        return { kind: 'unary', op: t.text, operand: this.unary(), pos }
      }
      if (t.text === '!' || t.text === '~') {
        this.p++
        return { kind: 'unary', op: t.text, operand: this.unary(), pos }
      }
      if (t.text === '++' || t.text === '--') {
        this.p++
        return { kind: 'incdec', op: t.text, prefix: true, operand: this.unary(), pos }
      }
      if (t.text === '(') {
        const cast = this.tryCast()
        if (cast) return cast
      }
    }
    return this.postfix()
  }

  private tryCast(): Expr | null {
    const pos = this.here()
    const next = this.peek()
    const save = this.p
    if (next.kind === 'kw' && PRIMS.has(next.text)) {
      this.p++
      const type = this.type()
      if (!this.is(')')) {
        // e.g. `(int[]::new)`; not a cast.
        this.p = save
        return null
      }
      this.p++
      return { kind: 'cast', type, operand: this.unary(), pos }
    }
    if (next.kind !== 'id') return null
    this.p++
    const type = this.attempt(() => this.type())
    if (type === null || !this.is(')') || !this.startsCastOperand(this.peek())) {
      this.p = save
      return null
    }
    this.p++
    if (this.tok.kind === 'kw' && PRIMS.has(this.tok.text)) {
      this.p = save
      return null
    }
    const operand = this.isLambdaStart() ? this.lambda() : this.unary()
    return { kind: 'cast', type, operand, pos }
  }

  private postfix(): Expr {
    return this.postfixOps(this.primary())
  }

  private exprToTypeName(e: Expr): string | null {
    if (e.kind === 'name') return e.name
    if (e.kind === 'field') {
      const head = this.exprToTypeName(e.target)
      return head === null ? null : `${head}.${e.name}`
    }
    return null
  }

  private postfixOps(start: Expr): Expr {
    let e = start
    for (;;) {
      const pos = this.here()
      if (this.is('.')) {
        this.p++
        if (this.is('<')) this.typeArgs()
        if (this.is('new')) {
          // `outer.new Inner(args)`: an inner class made for a given enclosing object.
          const created = this.creation()
          if (created.kind !== 'new') this.fail('illegal start of expression')
          e = { ...created, outer: e }
          continue
        }
        if (this.is('class')) this.fail(`class literals ${UNSUPPORTED}`)
        if (this.is('this')) {
          const qualifier = this.exprToTypeName(e)
          if (qualifier === null) this.fail('illegal start of expression')
          this.p++
          e = { kind: 'this', qualifier, pos: e.pos }
          continue
        }
        const namePos = this.here()
        const name = this.ident()
        if (this.is('(')) e = { kind: 'call', target: e, name, args: this.args(), pos: namePos }
        else e = { kind: 'field', target: e, name, pos: namePos }
      } else if (this.is('[')) {
        if (this.is(']', this.peek())) {
          // `String[]::new`: an array type, only meaningful before `::`.
          const name = this.exprToTypeName(e)
          if (name === null) this.fail('illegal start of expression', this.peek())
          let type: TypeNode = { kind: 'named', name: name as string, args: null, diamond: false, pos: e.pos }
          while (this.is('[') && this.is(']', this.peek())) {
            this.p += 2
            type = { kind: 'array', elem: type, pos: e.pos }
          }
          if (!this.is('::')) this.fail(`class literals ${UNSUPPORTED}`)
          this.p++
          this.expect('new')
          return { kind: 'methodRef', target: null, typeTarget: type, name: 'new', pos }
        }
        this.p++
        const index = this.expr()
        this.expect(']')
        e = { kind: 'index', target: e, index, pos }
      } else if (this.is('++') || this.is('--')) {
        const op = this.toks[this.p++].text as '++' | '--'
        e = { kind: 'incdec', op, prefix: false, operand: e, pos }
      } else if (this.is('::')) {
        this.p++
        const name = this.accept('new') ? 'new' : this.ident()
        e = { kind: 'methodRef', target: e, typeTarget: null, name, pos }
      } else {
        return e
      }
    }
  }

  private arrayInit(): Expr {
    const pos = this.here()
    this.expect('{')
    const elems: Expr[] = []
    while (!this.is('}')) {
      elems.push(this.is('{') ? this.arrayInit() : this.expr())
      if (!this.accept(',')) break
    }
    this.expect('}')
    return { kind: 'arrayInit', elems, pos }
  }

  private primary(): Expr {
    const t = this.tok
    const pos = this.here()
    switch (t.kind) {
      case 'int': {
        this.p++
        const v = t.value as bigint
        if (t.radix) {
          if (v > 0xffffffffn) this.fail('integer number too large', t)
          return { kind: 'lit', type: 'int', value: Number(BigInt.asIntN(32, v)), pos }
        }
        if (v > 2147483647n) this.fail('integer number too large', t)
        return { kind: 'lit', type: 'int', value: Number(v), pos }
      }
      case 'long': {
        this.p++
        const v = t.value as bigint
        if (t.radix) {
          if (v > 0xffffffffffffffffn) this.fail('integer number too large', t)
          return { kind: 'lit', type: 'long', value: BigInt.asIntN(64, v), pos }
        }
        if (v > 9223372036854775807n) this.fail('integer number too large', t)
        return { kind: 'lit', type: 'long', value: v, pos }
      }
      case 'double':
        this.p++
        return { kind: 'lit', type: 'double', value: t.value as number, pos }
      case 'char':
        this.p++
        return { kind: 'lit', type: 'char', value: t.value as number, pos }
      case 'string':
        this.p++
        return { kind: 'lit', type: 'string', value: t.value as string, pos }
      case 'id': {
        this.p++
        if (this.is('(')) return { kind: 'call', target: null, name: t.text, args: this.args(), pos }
        return { kind: 'name', name: t.text, pos }
      }
      case 'kw':
        switch (t.text) {
          case 'true':
          case 'false':
            this.p++
            return { kind: 'lit', type: 'boolean', value: t.text === 'true', pos }
          case 'null':
            this.p++
            return { kind: 'lit', type: 'null', value: null, pos }
          case 'this':
            this.p++
            return { kind: 'this', qualifier: null, pos }
          case 'super':
            this.p++
            if (!this.is('.') && !this.is('::')) this.failAfterPrev("'.' expected")
            return { kind: 'super', pos }
          case 'new':
            return this.creation()
          case 'switch': {
            this.p++
            this.expect('(')
            const subject = this.expr()
            this.expect(')')
            const { cases, arrow } = this.switchBody(true)
            if (!arrow) this.fail(`switch expressions with "case X:" ${UNSUPPORTED}. Use the arrow form: case X -> value;`, t)
            return { kind: 'switchExpr', subject, cases, pos }
          }
          default:
            if (PRIMS.has(t.text)) {
              const type = this.type()
              if (this.accept('::')) {
                this.expect('new')
                return { kind: 'methodRef', target: null, typeTarget: type, name: 'new', pos }
              }
              if (this.is('.')) this.fail(`class literals ${UNSUPPORTED}`)
              this.failAfterPrev("'.class' expected")
            }
            break
        }
        break
      case 'op':
        if (t.text === '(') {
          this.p++
          // Empty parentheses can only begin a lambda, and a lambda would have been read before this point.
          if (this.accept(')')) this.fail('-> expected')
          const inner = this.expr()
          this.expect(')')
          return inner
        }
        break
      default:
        break
    }
    if (t.kind === 'eof') this.failAfterPrev('illegal start of expression')
    // javac says only the first line. A value that starts with [ is a list written the JavaScript or Python way.
    if (t.text === '[') return this.fail('illegal start of expression\nJava has no [ ] list value. Make an array with new: new int[0] is an empty one, new int[] { 1, 2 } holds 1 and 2.')
    return this.fail('illegal start of expression')
  }

  private creation(): Expr {
    const pos = this.here()
    this.p++
    const typePos = this.here()
    let named: TypeNode
    if (this.tok.kind === 'kw' && PRIMS.has(this.tok.text)) {
      const name = this.toks[this.p++].text as PrimName
      if (name === 'float') throw new CompileError(`float ${UNSUPPORTED}. Use double.`, typePos.line, typePos.col)
      named = { kind: 'prim', name, pos: typePos }
    } else {
      let name = this.ident()
      let args: TypeArgNode[] | null = null
      let diamond = false
      for (;;) {
        if (this.is('<')) {
          if (this.is('>', this.peek())) {
            this.p += 2
            diamond = true
          } else {
            args = this.typeArgs()
          }
        }
        if (this.is('.') && this.peek().kind === 'id') {
          this.p++
          name += '.' + this.ident()
          continue
        }
        break
      }
      named = { kind: 'named', name, args, diamond, pos: typePos }
    }
    if (this.is('[')) {
      const dims: Expr[] = []
      let extraDims = 0
      while (this.is('[')) {
        this.p++
        if (this.accept(']')) {
          extraDims++
        } else {
          if (extraDims > 0) this.fail("']' expected")
          dims.push(this.expr())
          this.expect(']')
        }
      }
      let init: Expr | null = null
      if (this.is('{')) {
        if (dims.length > 0) this.fail("';' expected")
        init = this.arrayInit()
      } else if (dims.length === 0) {
        this.failAfterPrev('array dimension missing')
      }
      return { kind: 'newArray', elem: named, dims, extraDims, init, pos }
    }
    if (named.kind === 'prim') this.failAfterPrev("'[' expected")
    if (!this.is('(')) this.failAfterPrev("'(' or '[' expected")
    const args = this.args()
    let body: ClassDecl | null = null
    if (this.is('{')) {
      const bodyPos = this.here()
      this.p++
      const members: Member[] = []
      while (!this.is('}')) {
        if (this.tok.kind === 'eof') this.failAfterPrev("'}' expected")
        if (this.accept(';')) continue
        members.push(this.member('', 'class'))
      }
      const end = this.here()
      this.p++
      body = { form: 'class', name: '', typeParams: [], superclass: null, interfaces: [], members, components: [], isStatic: false, isAbstract: false, pos: bodyPos, end }
    }
    return { kind: 'new', type: named, args, body, outer: null, pos }
  }
}

export function parse(source: string): CompilationUnit {
  return new Parser(source).unit()
}

/** Parses one type written as text, e.g. `Map<String, List<Integer>>`. Used for the library's own signatures. */
export function parseType(text: string): TypeNode {
  return new Parser(text).type()
}
