// Compiles statements. Alongside the JavaScript it tracks two things javac checks: which variables are
// definitely assigned at each point, and whether each statement can be reached.
import type { Block, Expr, Pos, Stmt, SwitchCase } from './ast.ts'
import type { Compiler } from './compile.ts'
import { arrayInit, castConst, coerce, expr, incdec, isString, primOf, type Node } from './expr.ts'
import { copyDa, meetDa, type Da, type Res, type Target } from './scope.ts'
import { arrayOf, asSuper, boxEmit, convert, DOUBLE, INT, isIntLike, LONG, lub, refWidens, typeToString, unboxed, type ClassType, type PrimType, type Type } from './types.ts'

const MARK = '\u0001'
const END = '\u0002'

/** One line of output, tagged with the Java line it came from. */
export const mark = (line: number, text: string): string => `${MARK}${line}${END}${text}`

/** Splits generated text into lines and the Java line each belongs to. An untagged line belongs with the line above. */
export function unmark(text: string): { lines: string[]; map: number[] } {
  const lines: string[] = []
  const map: number[] = []
  let current = 0
  for (const raw of text.split('\n')) {
    if (raw.startsWith(MARK)) {
      const end = raw.indexOf(END)
      current = Number(raw.slice(1, end))
      lines.push(raw.slice(end + 1))
    } else {
      lines.push(raw)
    }
    map.push(current)
  }
  return { lines, map }
}

const nl = (text: string): string => (text === '' ? '' : `\n${text}`)

const labelPrefix = (t: Target): string => t.labels.map((l) => `L_${l}: `).join('')

function meetAll(parts: Da[]): Da {
  // No path at all means the point cannot be reached, which is what null says.
  let out: Da = null
  let first = true
  for (const p of parts) {
    out = first ? copyDa(p) : meetDa(out, p)
    first = false
  }
  return out
}

export function block(c: Compiler, b: Block): string {
  c.pushScope()
  const text = statements(c, b.body)
  c.popScope()
  return text
}

export function statements(c: Compiler, list: Stmt[], hoist: string[] | null = null): string {
  const out: string[] = []
  for (const s of list) {
    const text = statement(c, s, hoist)
    if (text !== '') out.push(text)
  }
  return out.join('\n')
}

/** A statement in a scope of its own, as the body of an `if` or a loop is. */
function branch(c: Compiler, s: Stmt): string {
  c.pushScope()
  const text = statement(c, s, null)
  c.popScope()
  return text
}

interface Piece {
  js: string
  init: string | null
}

function localPieces(c: Compiler, s: Node2<'local'>): Piece[] {
  const out: Piece[] = []
  for (const d of s.decls) {
    if (s.type.kind === 'var') {
      const fail = (): never => c.err(`cannot infer type for local variable ${d.name}`, d.pos)
      if (!d.init || d.init.kind === 'arrayInit') return fail()
      const r = expr(c, d.init)
      if (r.type.k === 'null' || r.type.k === 'void') return fail()
      const v = c.declareLocal(d.name, r.type, d.pos, s.isFinal)
      v.writes = 1
      c.assigned(v)
      out.push({ js: v.js, init: r.js })
      continue
    }
    let type: Type = c.resolveType(s.type)
    for (let i = 0; i < d.dims; i++) type = arrayOf(type)
    const v = c.declareLocal(d.name, type, d.pos, s.isFinal)
    if (!d.init) {
      out.push({ js: v.js, init: null })
      continue
    }
    const r = d.init.kind === 'arrayInit' ? arrayInit(c, d.init, type) : expr(c, d.init, type)
    const init = coerce(c, r, type, d.init.pos)
    v.writes = 1
    c.assigned(v)
    if (s.isFinal && r.constant !== undefined) {
      // A final local with a constant initializer is itself a constant, usable as a case label.
      if (type.k === 'prim' && r.type.k === 'prim') v.constant = castConst(r.constant, r.type, type)
      else if (isString(type) && typeof r.constant === 'string') v.constant = r.constant
    }
    out.push({ js: v.js, init })
  }
  return out
}

type Node2<K extends Stmt['kind']> = Extract<Stmt, { kind: K }>

function localDecl(c: Compiler, s: Node2<'local'>, hoist: string[] | null): string {
  const pieces = localPieces(c, s)
  if (hoist) {
    // Inside a switch every case shares one scope, so the declaration moves above the switch.
    for (const p of pieces) hoist.push(p.js)
    return pieces
      .filter((p) => p.init !== null)
      .map((p) => `${p.js} = ${p.init};`)
      .join(' ')
  }
  return pieces.map((p) => (p.init === null ? `let ${p.js};` : `let ${p.js} = ${p.init};`)).join(' ')
}

function exprStatement(c: Compiler, e: Expr): string {
  return (e.kind === 'incdec' ? incdec(c, e, true) : expr(c, e)).js
}

export function statement(c: Compiler, s: Stmt, hoist: string[] | null): string {
  if (c.dead) {
    c.dead = false
    c.err('unreachable statement', s.pos)
  }
  const line = s.pos.line
  switch (s.kind) {
    case 'block':
      // The braces matter: two blocks side by side may each declare a variable with the same name.
      return mark(line, '{') + nl(block(c, s)) + '\n}'
    case 'empty':
      return ''
    case 'local': {
      const text = localDecl(c, s, hoist)
      return text === '' ? '' : mark(line, text)
    }
    case 'expr':
      return mark(line, `${exprStatement(c, s.expr)};`)
    case 'if':
      return ifStatement(c, s)
    case 'while': {
      const target = c.pushTarget('loop')
      const t = c.cond(s.test)
      const exit = t.daF !== undefined ? t.daF : copyDa(c.da)
      c.da = copyDa(t.daT !== undefined ? t.daT : c.da)
      const body = branch(c, s.body)
      c.popTarget()
      finishLoop(c, target, t.constant === true, exit)
      return mark(line, `${labelPrefix(target)}while (${t.js}) {`) + nl(body) + '\n}'
    }
    case 'do': {
      const target = c.pushTarget('loop')
      const body = branch(c, s.body)
      const bodyEnds = !c.dead || target.hasContinue
      c.dead = false
      const t = c.cond(s.test)
      const exit = t.daF !== undefined ? t.daF : copyDa(c.da)
      c.popTarget()
      finishLoop(c, target, t.constant === true, exit)
      if (!bodyEnds && !target.hasBreak) {
        c.dead = true
        c.da = null
      }
      return mark(line, `${labelPrefix(target)}do {`) + nl(body) + '\n' + mark(s.test.pos.line, `} while (${t.js});`)
    }
    case 'for':
      return forStatement(c, s)
    case 'foreach':
      return foreachStatement(c, s)
    case 'return':
      return returnStatement(c, s)
    case 'throw': {
      const r = expr(c, s.value)
      if (!refWidens(r.type, c.typeNamed('Throwable'), c.reg)) c.err(`incompatible types: ${typeToString(r.type)} cannot be converted to Throwable`, s.value.pos)
      c.dead = true
      c.da = null
      return mark(line, `throw ${r.js};`)
    }
    case 'break': {
      const target = findTarget(c, s.label, false, s.pos)
      target.hasBreak = true
      target.breakDa = target.breakDa === undefined ? copyDa(c.da) : meetDa(target.breakDa, c.da)
      c.dead = true
      c.da = null
      return mark(line, s.label ? `break L_${s.label};` : 'break;')
    }
    case 'continue': {
      const target = findTarget(c, s.label, true, s.pos)
      target.hasContinue = true
      c.dead = true
      c.da = null
      return mark(line, s.label ? `continue L_${s.label};` : 'continue;')
    }
    case 'try':
      return tryStatement(c, s)
    case 'switch':
      return switchStatement(c, s)
    case 'labeled': {
      const loops = ['while', 'do', 'for', 'foreach', 'labeled']
      if (loops.includes(s.body.kind)) {
        c.pendingLabels.push(s.label)
        return statement(c, s.body, null)
      }
      const target = c.pushTarget('label')
      target.labels.push(s.label)
      const body = branch(c, s.body)
      c.popTarget()
      if (target.hasBreak) {
        c.da = c.dead ? copyDa(target.breakDa ?? null) : meetDa(c.da, target.breakDa ?? null)
        c.dead = false
      }
      return mark(line, `L_${s.label}: {`) + nl(body) + '\n}'
    }
    case 'ctorCall':
      return c.err(`call to ${s.isSuper ? 'super' : 'this'} must be first statement in constructor`, s.pos)
  }
}

function findTarget(c: Compiler, label: string | null, forContinue: boolean, pos: Pos): Target {
  for (let i = c.targets.length - 1; i >= 0; i--) {
    const t = c.targets[i]
    if (label !== null) {
      if (!t.labels.includes(label)) continue
      if (forContinue && t.kind !== 'loop') c.err(`not a loop label: ${label}`, pos)
      return t
    }
    if (t.kind === 'loop' || (t.kind === 'switch' && !forContinue)) return t
  }
  if (label !== null) return c.err(`undefined label: ${label}`, pos)
  return c.err(forContinue ? 'continue outside of loop' : 'break outside switch or loop', pos)
}

/** Sets what is known after a loop: it ends when its condition is false, or at a break. */
function finishLoop(c: Compiler, target: Target, endless: boolean, exit: Da): void {
  const parts: Da[] = []
  if (!endless) parts.push(exit)
  if (target.breakDa !== undefined) parts.push(target.breakDa)
  c.dead = endless && !target.hasBreak
  c.da = c.dead ? null : meetAll(parts)
}

function ifStatement(c: Compiler, s: Node2<'if'>): string {
  const t = c.cond(s.test)
  const after = c.da
  c.da = copyDa(t.daT !== undefined ? t.daT : after)
  const thenText = branch(c, s.then)
  const thenDa = c.da
  const thenDead = c.dead
  c.dead = false
  c.da = copyDa(t.daF !== undefined ? t.daF : after)
  let out = mark(s.pos.line, `if (${t.js}) {`) + nl(thenText) + '\n}'
  if (s.else) {
    const elseText = branch(c, s.else)
    out += ' else {' + nl(elseText) + '\n}'
    c.da = meetDa(thenDa, c.da)
    c.dead = thenDead && c.dead
  } else {
    // Java treats the statement after an `if` as reachable even when the condition is a constant.
    c.da = meetDa(thenDa, c.da)
    c.dead = false
  }
  if (c.dead) c.da = null
  return out
}

function forStatement(c: Compiler, s: Node2<'for'>): string {
  // Labels are taken now, before anything inside the header is compiled.
  const labels = c.takeLabels()
  c.pushScope()
  const inits: string[] = []
  let decl = ''
  for (const st of s.init) {
    if (st.kind === 'local') decl = 'let ' + localPieces(c, st).map((p) => (p.init === null ? p.js : `${p.js} = ${p.init}`)).join(', ')
    else if (st.kind === 'expr') inits.push(exprStatement(c, st.expr))
  }
  const target = c.pushTarget('loop', labels)
  let test = ''
  let endless = true
  let exit: Da = null
  if (s.test) {
    const t = c.cond(s.test)
    test = t.js
    endless = t.constant === true
    exit = t.daF !== undefined ? t.daF : copyDa(c.da)
    c.da = copyDa(t.daT !== undefined ? t.daT : c.da)
  }
  const body = branch(c, s.body)
  // The update also runs after a continue, so it is reachable whenever the loop is.
  c.dead = false
  const update = s.update.map((u) => exprStatement(c, u)).join(', ')
  c.popTarget()
  finishLoop(c, target, endless, exit)
  c.popScope()
  return mark(s.pos.line, `${labelPrefix(target)}for (${decl || inits.join(', ')}; ${test}; ${update}) {`) + nl(body) + '\n}'
}

function foreachStatement(c: Compiler, s: Node2<'foreach'>): string {
  const line = s.pos.line
  const labels = c.takeLabels()
  const it = expr(c, s.iter)
  c.pushScope()
  const id = c.newId()
  let elem: Type
  let head: string
  let item: string
  if (it.type.k === 'array') {
    elem = it.type.elem
    head = `for (let $a${id} = ${it.js}, $i${id} = 0; $i${id} < $a${id}.length; $i${id}++) {`
    item = `$a${id}[$i${id}]`
  } else {
    const ct = it.type.k === 'class' || it.type.k === 'tvar' ? c.classTypeOf(it.type, s.iter.pos) : null
    const view = ct ? asSuper(ct, c.reg.need('Iterable')) : null
    if (!view) return c.err('for-each not applicable to expression type', s.iter.pos)
    elem = view.args.length > 0 ? c.norm(view.args[0]) : c.objectT
    head = `for (let $t${id} = ${it.js}.iterator(); $t${id}.hasNext();) {`
    item = `$t${id}.next()`
  }
  const type = s.varType.kind === 'var' ? elem : c.resolveType(s.varType)
  const before = copyDa(c.da)
  const v = c.declareLocal(s.name, type, s.pos, false)
  v.writes = 1
  c.assigned(v)
  const value = coerce(c, { js: item, type: elem }, type, s.pos)
  const target = c.pushTarget('loop', labels)
  const body = branch(c, s.body)
  c.popTarget()
  c.popScope()
  // The loop may run zero times, so only what was assigned before it is certain afterwards.
  c.dead = false
  c.da = target.breakDa !== undefined ? meetDa(before, target.breakDa) : before
  return mark(line, labelPrefix(target) + head) + '\n' + mark(line, `let ${v.js} = ${value};`) + nl(body) + '\n}'
}

function returnStatement(c: Compiler, s: Node2<'return'>): string {
  const fn = c.fn
  let js: string
  if (s.value === null) {
    if (fn.ret !== null && fn.ret.k !== 'void') c.err('incompatible types: missing return value', s.pos)
    js = fn.isCtor ? 'return this;' : 'return;'
  } else {
    if (fn.isCtor || fn.kind === 'init' || (fn.ret !== null && fn.ret.k === 'void')) c.err('incompatible types: unexpected return value', s.value.pos)
    if (fn.ret === null) {
      // A lambda whose result type is still open: return the boxed form, which every reference type can hold.
      const r = expr(c, s.value)
      if (r.type.k === 'prim') {
        fn.returned.push(c.reg.boxOf(r.type))
        js = `return ${boxEmit(r.type)(r.js)};`
      } else {
        fn.returned.push(r.type)
        js = `return ${r.js};`
      }
    } else {
      const r = expr(c, s.value, fn.ret)
      js = `return ${coerce(c, r, fn.ret, s.value.pos)};`
    }
  }
  c.dead = true
  c.da = null
  return mark(s.pos.line, js)
}

function tryStatement(c: Compiler, s: Node2<'try'>): string {
  const before = copyDa(c.da)
  const throwable = c.typeNamed('Throwable')
  const tryText = block(c, s.body)
  let endDa: Da = c.da
  let allDead = c.dead
  c.dead = false
  let out = mark(s.pos.line, 'try {') + nl(tryText) + '\n}'
  if (s.catches.length > 0) {
    const ev = `$e${c.newId()}`
    // A JavaScript error such as reading a property of null becomes the Java exception it stands for.
    out += ` catch (${ev}) {\n${ev} = $wrap(${ev});`
    let first = true
    for (const k of s.catches) {
      const types = k.types.map((t) => {
        const type = c.resolveType(t)
        if (type.k !== 'class' || !refWidens(type, throwable, c.reg)) c.err(`incompatible types: ${typeToString(type)} cannot be converted to Throwable`, t.pos)
        return type as ClassType
      })
      c.pushScope()
      // A variable assigned inside the try block may not have been reached when the exception was thrown.
      c.da = copyDa(before)
      const v = c.declareLocal(k.name, types.slice(1).reduce((a: Type, b) => lub(a, b, c.reg), types[0]), k.pos, false)
      v.writes = 1
      c.assigned(v)
      const test = types.map((t) => `${ev} instanceof ${t.cls.js}`).join(' || ')
      const body = block(c, k.body)
      c.popScope()
      out += `\n${first ? '' : '} else '}if (${test}) {\n` + mark(k.pos.line, `let ${v.js} = ${ev};`) + nl(body)
      first = false
      endDa = meetDa(endDa, c.da)
      allDead = allDead && c.dead
      c.dead = false
    }
    out += `\n} else {\nthrow ${ev};\n}\n}`
  }
  if (s.finally) {
    c.da = copyDa(before)
    const finText = block(c, s.finally)
    // Whatever the finally block assigns is assigned on every path out of the statement.
    if (endDa !== null && c.da !== null) for (const v of c.da) endDa.add(v)
    out += ' finally {' + nl(finText) + '\n}'
    c.dead = allDead || c.dead
  } else {
    c.dead = allDead
  }
  c.da = c.dead ? null : endDa
  return out
}

// ---- switch ----

function switchSubject(c: Compiler, e: Expr): { js: string; type: Type } {
  const r = expr(c, e)
  if (isString(r.type)) return { js: `$nn(${r.js})`, type: r.type }
  const p = primOf(r)
  if (p && isIntLike(p.type)) return { js: p.js, type: p.type }
  return c.err(`a switch on ${typeToString(r.type)} is not supported on this page. Switch on an int, a char or a String.`, e.pos)
}

function caseLabels(c: Compiler, k: SwitchCase, subject: Type, seen: Set<string>): string {
  const out: string[] = []
  for (const l of k.labels) {
    const r = expr(c, l)
    if (r.constant === undefined) c.err('constant expression required', l.pos)
    const js = coerce(c, r, subject, l.pos)
    const key = `c:${String(r.constant)}`
    if (seen.has(key)) c.err('duplicate case label', l.pos)
    seen.add(key)
    out.push(`case ${js}:`)
  }
  if (k.isDefault) {
    if (seen.has('default')) c.err('duplicate default label', k.pos)
    seen.add('default')
    out.push('default:')
  }
  return out.join(' ')
}

function switchStatement(c: Compiler, s: Node2<'switch'>): string {
  const line = s.pos.line
  const subject = switchSubject(c, s.subject)
  const after = copyDa(c.da)
  const target = c.pushTarget('switch')
  c.pushScope()
  const hoist: string[] = []
  const seen = new Set<string>()
  const parts: string[] = []
  const ends: Da[] = []
  let fallDa: Da = null
  let fallDead = true
  for (const k of s.cases) {
    const labels = caseLabels(c, k, subject.type, seen)
    c.dead = false
    if (s.arrow) {
      c.da = copyDa(after)
      c.pushScope()
      const body = statements(c, k.body)
      c.popScope()
      if (!c.dead) ends.push(c.da)
      parts.push(mark(k.pos.line, `${labels} {`) + nl(body) + (c.dead ? '' : '\nbreak;') + '\n}')
    } else {
      // A case is entered by a jump from the switch, or by falling out of the case above it.
      c.da = fallDead ? copyDa(after) : meetDa(after, fallDa)
      const body = statements(c, k.body, hoist)
      parts.push(mark(k.pos.line, labels) + nl(body))
      fallDa = c.da
      fallDead = c.dead
    }
  }
  c.popScope()
  c.popTarget()
  const hasDefault = seen.has('default')
  if (!s.arrow && !fallDead) ends.push(fallDa)
  if (target.breakDa !== undefined) ends.push(target.breakDa)
  if (!hasDefault || s.cases.length === 0) ends.push(after)
  c.dead = ends.length === 0
  c.da = c.dead ? null : meetAll(ends)
  const open = hoist.length > 0 ? mark(line, `{ let ${hoist.join(', ')};`) + '\n' : ''
  return open + mark(line, `switch (${subject.js}) {`) + nl(parts.join('\n')) + '\n}' + (hoist.length > 0 ? '\n}' : '')
}

/** The type several values of a switch expression share. */
function joinTypes(c: Compiler, a: Type, b: Type): Type {
  const ap = a.k === 'prim' ? a : unboxed(a)
  const bp = b.k === 'prim' ? b : unboxed(b)
  if (ap && bp) {
    if (ap.name === bp.name) return a.k === 'prim' || b.k === 'prim' ? ap : a
    if (ap.name !== 'boolean' && bp.name !== 'boolean') {
      const wide = (p: PrimType, name: string): boolean => p.name === name
      if (wide(ap, 'double') || wide(bp, 'double')) return DOUBLE
      if (wide(ap, 'long') || wide(bp, 'long')) return LONG
      return INT
    }
  }
  return lub(a.k === 'prim' ? c.reg.boxOf(a) : a, b.k === 'prim' ? c.reg.boxOf(b) : b, c.reg)
}

export function switchExpression(c: Compiler, e: Node<'switchExpr'>, expected: Type | null): Res {
  const subject = switchSubject(c, e.subject)
  const after = copyDa(c.da)
  const seen = new Set<string>()
  const arms: { labels: string; value: Res | null; thrown: string; pos: Pos }[] = []
  const ends: Da[] = []
  for (const k of e.cases) {
    const labels = caseLabels(c, k, subject.type, seen)
    c.da = copyDa(after)
    const only = k.body.length === 1 ? k.body[0] : null
    if (k.arrowExpr) {
      arms.push({ labels, value: expr(c, k.arrowExpr, expected), thrown: '', pos: k.arrowExpr.pos })
      ends.push(c.da)
    } else if (only && only.kind === 'throw') {
      arms.push({ labels, value: null, thrown: expr(c, only.value).js, pos: k.pos })
    } else {
      c.err('in a switch expression this page supports "case X -> value;" and "case X -> throw ...;" only', k.pos)
    }
  }
  if (!seen.has('default')) c.err('the switch expression does not cover all possible input values', e.pos)
  const values = arms.flatMap((a) => (a.value ? [a.value] : []))
  if (values.length === 0) c.err('switch expression does not have any result expressions', e.pos)
  c.da = meetAll(ends)
  const fitsExpected = (v: Res, t: Type): boolean => convert(v.type, t, 'loose', c.reg) !== null || (typeof v.constant === 'number' && isIntLike(v.type))
  let type: Type
  if (expected && expected.k !== 'void' && expected.k !== 'unknown' && values.every((v) => fitsExpected(v, expected))) type = expected
  else type = values.slice(1).reduce((t, v) => joinTypes(c, t, v.type), values[0].type)
  const body = arms.map((a) => (a.value ? `${a.labels} return ${coerce(c, a.value, type, a.pos)};` : `${a.labels} throw ${a.thrown};`)).join(' ')
  return { js: `(() => { switch (${subject.js}) { ${body} } })()`, type }
}
