// Compiles expressions. Every function returns the JavaScript text and the Java type, and follows
// Java's rules for numeric promotion, 32-bit and 64-bit wraparound, evaluation order and string conversion.
import type { Expr, Pos } from './ast.ts'
import { call, creation, lambda, methodRef } from './calls.ts'
import type { Compiler } from './compile.ts'
import { STRINGIFY } from './library.ts'
import { findField, type Found } from './members.ts'
import { copyDa, meetDa, type Place, type Res } from './scope.ts'
import {
  arrayOf,
  BOOLEAN,
  boxEmit,
  castPrim,
  CHAR,
  classType,
  convert,
  DOUBLE,
  fieldSlot,
  INT,
  isClass,
  isIntLike,
  LONG,
  lub,
  NULL,
  refWidens,
  sameType,
  SHORT,
  subst,
  typeToString,
  unboxed,
  unboxEmit,
  UNKNOWN,
  widenPrim,
  type ConstValue,
  type FieldInfo,
  type PrimType,
  type Type,
} from './types.ts'

export type Node<K extends Expr['kind']> = Extract<Expr, { kind: K }>

type Kind = 'int' | 'long' | 'double'
const KIND_TYPE: Record<Kind, PrimType> = { int: INT, long: LONG, double: DOUBLE }

const STRING_EQ =
  'this page does not compile == or != between two Strings. In Java it asks whether they are the same object, not the same text, so it is almost always a bug. Use a.equals(b).'
const boxedEq = (name: string): string =>
  `this page does not compile == or != between two ${name} objects. In Java it asks whether they are the same object, which is only true by accident for small values. Use a.equals(b), or compare the unboxed values.`

export const isString = (t: Type): boolean => isClass(t, 'String')

// ---- constants ----

function numberJs(v: number): string {
  if (Number.isNaN(v)) return 'NaN'
  if (v === Infinity) return 'Infinity'
  if (v === -Infinity) return '(-Infinity)'
  if (Object.is(v, -0)) return '(-0)'
  return v < 0 ? `(${v})` : String(v)
}

/**
 * A long constant. A long is held as a plain number while that is exact (up to 2^53) and as a BigInt
 * beyond, which keeps ordinary long arithmetic as fast as int arithmetic.
 */
const bigJs = (v: bigint): string => {
  const text = v >= -9007199254740991n && v <= 9007199254740991n ? String(v) : `${v}n`
  return v < 0n ? `(${text})` : text
}

/** A compile-time constant as an expression result. */
export function constRes(c: Compiler, value: ConstValue, type: Type): Res {
  const js = typeof value === 'string' ? JSON.stringify(value) : typeof value === 'boolean' ? String(value) : typeof value === 'bigint' ? bigJs(value) : numberJs(value)
  const r: Res = { js, type, constant: value, simple: true }
  if (typeof value === 'string') r.str = true
  if (typeof value === 'boolean') {
    // A constant condition makes the other branch unreachable, so everything counts as assigned there.
    r.daT = value ? copyDa(c.da) : null
    r.daF = value ? null : copyDa(c.da)
  }
  return r
}

const isNumConst = (r: Res): boolean => typeof r.constant === 'number' || typeof r.constant === 'bigint'

function fits(v: number, t: PrimType): boolean {
  if (t.name === 'byte') return v >= -128 && v <= 127
  if (t.name === 'short') return v >= -32768 && v <= 32767
  if (t.name === 'char') return v >= 0 && v <= 65535
  return true
}

function d2i(x: number): number {
  if (Number.isNaN(x)) return 0
  if (x >= 2147483647) return 2147483647
  if (x <= -2147483648) return -2147483648
  return Math.trunc(x)
}

function d2l(x: number): bigint {
  if (Number.isNaN(x)) return 0n
  if (x >= 9223372036854775807) return 9223372036854775807n
  if (x <= -9223372036854775808) return -9223372036854775808n
  return BigInt(Math.trunc(x))
}

/** The value a constant has after a cast between primitive types, worked out at compile time. */
export function castConst(v: ConstValue, from: PrimType, to: PrimType): ConstValue | undefined {
  if (typeof v === 'string') return undefined
  if (typeof v === 'boolean') return to.name === 'boolean' ? v : undefined
  if (to.name === 'boolean') return undefined
  if (to.name === 'long') return typeof v === 'bigint' ? v : from.name === 'double' ? d2l(v) : BigInt(v)
  if (to.name === 'double') return Number(v)
  const i = typeof v === 'bigint' ? Number(BigInt.asIntN(32, v)) : from.name === 'double' ? d2i(v) : v
  if (to.name === 'int') return i | 0
  if (to.name === 'char') return i & 65535
  if (to.name === 'short') return (i << 16) >> 16
  return (i << 24) >> 24
}

function kindOf(t: PrimType): Kind {
  return t.name === 'double' ? 'double' : t.name === 'long' ? 'long' : 'int'
}

function constTo(v: ConstValue, kind: Kind): number | bigint {
  if (kind === 'long') return typeof v === 'bigint' ? v : BigInt(v as number)
  return typeof v === 'bigint' ? Number(v) : (v as number)
}

/** The JavaScript for a numeric primitive value after promotion to int, long or double. */
function toKind(r: Res, kind: Kind): string {
  if (isNumConst(r)) {
    const v = constTo(r.constant as ConstValue, kind)
    return typeof v === 'bigint' ? bigJs(v) : numberJs(v)
  }
  const w = widenPrim(r.type as PrimType, KIND_TYPE[kind])
  return w ? w(r.js) : r.js
}

function fold(op: string, kind: Kind, a: number | bigint, b: number | bigint): ConstValue | undefined {
  if (kind === 'long') {
    const x = a as bigint
    const y = b as bigint
    switch (op) {
      case '+': return BigInt.asIntN(64, x + y)
      case '-': return BigInt.asIntN(64, x - y)
      case '*': return BigInt.asIntN(64, x * y)
      case '/': return y === 0n ? undefined : BigInt.asIntN(64, x / y)
      case '%': return y === 0n ? undefined : x % y
      case '&': return x & y
      case '|': return x | y
      case '^': return x ^ y
      case '<': return x < y
      case '>': return x > y
      case '<=': return x <= y
      case '>=': return x >= y
      case '==': return x === y
      case '!=': return x !== y
      default: return undefined
    }
  }
  const x = a as number
  const y = b as number
  switch (op) {
    case '<': return x < y
    case '>': return x > y
    case '<=': return x <= y
    case '>=': return x >= y
    case '==': return x === y
    case '!=': return x !== y
    default: break
  }
  if (kind === 'double') {
    switch (op) {
      case '+': return x + y
      case '-': return x - y
      case '*': return x * y
      case '/': return x / y
      case '%': return x % y
      default: return undefined
    }
  }
  switch (op) {
    case '+': return (x + y) | 0
    case '-': return (x - y) | 0
    case '*': return Math.imul(x, y)
    case '/': return y === 0 ? undefined : (x / y) | 0
    case '%': return y === 0 ? undefined : (x % y) | 0
    case '&': return x & y
    case '|': return x | y
    case '^': return x ^ y
    default: return undefined
  }
}

/** The JavaScript for an arithmetic or bitwise operator on two operands already promoted to `kind`. */
function arith(op: string, kind: Kind, l: string, r: string, divisorIsNonZero: boolean): string {
  if (kind === 'double') return `(${l} ${op} ${r})`
  if (kind === 'long') {
    const LONG_OPS: Record<string, string> = { '+': '$ladd', '-': '$lsub', '*': '$lmul', '/': '$ldiv', '%': '$lmod', '&': '$land', '|': '$lor', '^': '$lxor' }
    return `${LONG_OPS[op]}(${l}, ${r})`
  }
  switch (op) {
    case '+':
    case '-':
      return `(${l} ${op} ${r} | 0)`
    case '*':
      return `Math.imul(${l}, ${r})`
    case '/':
      return divisorIsNonZero ? `(${l} / ${r} | 0)` : `$idiv(${l}, ${r})`
    case '%':
      return divisorIsNonZero ? `(${l} % ${r} | 0)` : `$imod(${l}, ${r})`
    default:
      return `(${l} ${op} ${r})`
  }
}

/** A value seen as a primitive: itself, or unboxed from its wrapper. null when it is neither. */
export function primOf(r: Res): Res | null {
  if (r.type.k === 'prim') return r
  const p = unboxed(r.type)
  if (!p) return null
  return { js: unboxEmit(p)(r.js), type: p }
}

// ---- conversion ----

function constText(r: Res): string | null {
  const v = r.constant
  if (v === undefined) return null
  if (typeof v === 'string') return v
  if (typeof v === 'boolean' || typeof v === 'bigint') return String(v)
  if (r.type.k !== 'prim') return null
  if (r.type.name === 'char') return String.fromCharCode(v)
  // A double is formatted by the runtime, which knows Java's rules for it.
  return r.type.name === 'double' ? null : String(v)
}

/** The value as a Java string, the way String.valueOf, println and StringBuilder.append turn it into text. */
export function stringify(c: Compiler, r: Res, pos: Pos): string {
  const fixed = constText(r)
  if (fixed !== null) return JSON.stringify(fixed)
  const t = r.type
  if (t.k === 'void') c.err("'void' type not allowed here", pos)
  if (t.k === 'prim') {
    if (t.name === 'char') return `String.fromCharCode(${r.js})`
    if (t.name === 'double') return `$dstr(${r.js})`
    return `("" + ${r.js})`
  }
  if (t.k === 'null') return '"null"'
  if (isString(t)) return r.str ? r.js : `("" + ${r.js})`
  if (t.k === 'array' && t.elem.k === 'prim' && t.elem.name === 'char') return `$S.fromChars(${r.js})`
  return `$str(${r.js})`
}

/** Converts a value to the type an assignment, argument or return needs, or reports why Java refuses. */
export function coerce(c: Compiler, r: Res, to: Type, pos: Pos): string {
  if (to === STRINGIFY) return stringify(c, r, pos)
  const v = r.constant
  if (typeof v === 'number' && isIntLike(r.type)) {
    // An int constant may be stored in a narrower type when it fits.
    const target = to.k === 'prim' ? to : unboxed(to)
    if (target && (target.name === 'byte' || target.name === 'short' || target.name === 'char') && fits(v, target)) {
      return to.k === 'prim' ? r.js : boxEmit(target)(r.js)
    }
    if (to.k === 'prim' && to.name === 'long') return bigJs(BigInt(v))
  }
  if (typeof v === 'bigint' && to.k === 'prim' && to.name === 'double') return numberJs(Number(v))
  const conv = convert(r.type, to, 'loose', c.reg)
  if (conv) return conv(r.js)
  if (r.type.k === 'prim' && to.k === 'prim' && r.type.name !== 'boolean' && to.name !== 'boolean') {
    c.err(`incompatible types: possible lossy conversion from ${typeToString(r.type)} to ${typeToString(to)}`, pos)
  }
  return c.err(`incompatible types: ${typeToString(r.type)} cannot be converted to ${typeToString(to)}`, pos)
}

// ---- entry points ----

export function expr(c: Compiler, e: Expr, expected: Type | null = null): Res {
  const r = exprOrClass(c, e, expected)
  if (r.classRef || r.pkg !== undefined) c.err('cannot find symbol', e.pos)
  return r
}

/** Like `expr`, but a class name is allowed, as the part before the dot in `Integer.MAX_VALUE`. */
export function exprOrClass(c: Compiler, e: Expr, expected: Type | null): Res {
  switch (e.kind) {
    case 'lit':
      if (e.type === 'null') return { js: 'null', type: NULL, simple: true }
      return constRes(c, e.value as ConstValue, e.type === 'string' ? c.stringT : e.type === 'int' ? INT : e.type === 'long' ? LONG : e.type === 'double' ? DOUBLE : e.type === 'char' ? CHAR : BOOLEAN)
    case 'name':
      return nameRef(c, e)
    case 'field':
      return fieldAccess(c, e)
    case 'index':
      return indexAccess(c, e)
    case 'call':
      return call(c, e, expected)
    case 'new':
      return creation(c, e, expected)
    case 'newArray':
      return newArray(c, e)
    case 'arrayInit':
      if (!expected) c.err('illegal initializer', e.pos)
      return arrayInit(c, e, expected as Type)
    case 'unary':
      return unary(c, e)
    case 'incdec':
      return incdec(c, e, false)
    case 'binary':
      return binary(c, e)
    case 'assign':
      return assign(c, e)
    case 'cond':
      return conditional(c, e, expected)
    case 'cast':
      return cast(c, e)
    case 'instanceof':
      return instanceOf(c, e)
    case 'lambda':
      return lambda(c, e, expected)
    case 'methodRef':
      return methodRef(c, e, expected)
    case 'this':
      return { js: c.thisPath(e.qualifier, e.pos), type: c.thisType(e.qualifier, e.pos), simple: e.qualifier === null }
    case 'super':
      return c.err("'.' expected", e.pos)
    case 'switchExpr':
      return c.switchExpression(e, expected)
  }
}

// ---- names and fields ----

function nameRef(c: Compiler, e: Node<'name'>): Res {
  const ref = c.resolveName(e.name, e.pos)
  if (ref === null) {
    if (e.name === 'java' || e.name === 'javax') return { js: '', type: UNKNOWN, pkg: e.name }
    return c.unknown('variable', e.name, c.cls.info, e.pos)
  }
  if (ref.kind === 'class') return { js: ref.cls.js, type: UNKNOWN, classRef: classType(ref.cls) }
  if (ref.kind === 'local') {
    const v = ref.v
    // A variable captured by an anonymous class was assigned before the class was created.
    if (c.da !== null && !c.da.has(v) && v.fn.cls === c.cls) c.err(`variable ${v.name} might not have been initialized`, e.pos)
    if (v.constant !== undefined) return constRes(c, v.constant, v.type)
    return { js: ref.js, type: v.type, simple: true }
  }
  return fieldRes(c, { member: ref.field, map: ref.map }, ref.recv, e.pos)
}

export function fieldRes(c: Compiler, found: Found<FieldInfo>, recv: string | null, pos: Pos): Res {
  const f = found.member
  c.checkPrivate(f.owner, f.isPrivate, f.name, pos)
  const type = c.norm(subst(f.type, found.map))
  if (f.constant !== undefined) return constRes(c, f.constant, type)
  if (f.js !== null) return { js: f.js.replace(/\$0/g, () => recv ?? 'null'), type }
  if (f.isStatic) return { js: c.withInit(f.owner, `${f.owner.js}.$${fieldSlot(f)}`), type }
  if (recv === null) c.err(`non-static variable ${f.name} cannot be referenced from a static context`, pos)
  return { js: `${recv}.$${fieldSlot(f)}`, type, simple: recv === 'this' }
}

function fieldAccess(c: Compiler, e: Node<'field'>): Res {
  if (e.target.kind === 'super') {
    const sup = c.superType(e.pos)
    const f = findField(sup, e.name, c.reg)
    if (!f) c.err('cannot find symbol', e.pos)
    return fieldRes(c, f as Found<FieldInfo>, c.fn.isStatic ? null : 'this', e.pos)
  }
  const t = exprOrClass(c, e.target, null)
  if (t.pkg !== undefined) {
    const cls = c.reg.get(e.name)
    if (cls) return { js: cls.js, type: UNKNOWN, classRef: classType(cls) }
    return { js: '', type: UNKNOWN, pkg: `${t.pkg}.${e.name}` }
  }
  if (t.classRef) {
    const f = findField(t.classRef, e.name, c.reg)
    if (f) {
      if (!f.member.isStatic) c.err(`non-static variable ${e.name} cannot be referenced from a static context`, e.pos)
      return fieldRes(c, f, null, e.pos)
    }
    const nested = c.reg.get(`${t.classRef.cls.name}.${e.name}`)
    if (nested) return { js: nested.js, type: UNKNOWN, classRef: classType(nested) }
    return c.unknown('variable', e.name, t.classRef.cls, e.pos)
  }
  const type = t.type
  if (type.k === 'array') {
    if (e.name === 'length') return { js: `${t.js}.length`, type: INT }
    return c.err(`cannot find symbol\n  symbol:   variable ${e.name}\n  location: an array\nAn array has one field: length.`, e.pos)
  }
  if (type.k === 'prim') c.err(`${typeToString(type)} cannot be dereferenced`, e.pos)
  const holder = c.classTypeOf(type, e.pos)
  const f = findField(holder, e.name, c.reg)
  if (!f) return c.unknown('variable', e.name, holder.cls, e.pos)
  return fieldRes(c, f, t.js, e.pos)
}

// ---- arrays ----

/** `arr[idx]` with Java's bounds check. The array is evaluated first, then the index, then the check. */
function elementRead(c: Compiler, arr: Res, idxJs: string, idxSimple: boolean): string {
  const a = arr.simple ? arr.js : c.newTemp()
  const i = idxSimple ? idxJs : c.newTemp()
  const aExpr = arr.simple ? a : `(${a} = ${arr.js})`
  const iExpr = idxSimple ? i : `(${i} = ${idxJs})`
  return `${aExpr}[${iExpr} >>> 0 < ${a}.length ? ${i} : $oob(${i}, ${a}.length)]`
}

function indexAccess(c: Compiler, e: Node<'index'>): Res {
  const arr = expr(c, e.target)
  if (arr.type.k !== 'array') return c.err(`array required, but ${typeToString(arr.type)} found`, e.pos)
  const idx = expr(c, e.index)
  const idxJs = coerce(c, idx, INT, e.index.pos)
  return { js: elementRead(c, arr, idxJs, idx.simple === true && idx.type.k === 'prim'), type: arr.type.elem }
}

/** One letter for the JavaScript array a Java array of this element type lives in. */
export function arrayKind(elem: Type): string {
  if (elem.k !== 'prim') return 'L'
  switch (elem.name) {
    case 'int': return 'I'
    case 'char': return 'C'
    case 'long': return 'J'
    case 'double': return 'D'
    case 'boolean': return 'Z'
    case 'byte': return 'B'
    case 'short': return 'S'
  }
}

// A long[] is a plain array: its elements are numbers or, past 2^53, BigInts.
const TYPED_ARRAY: Record<string, string> = { I: 'Int32Array', C: 'Uint16Array', D: 'Float64Array', B: 'Int8Array', S: 'Int16Array' }

/** JavaScript for an array holding exactly these element expressions. */
export function arrayLiteral(elem: Type, items: string[]): string {
  const typed = TYPED_ARRAY[arrayKind(elem)]
  return typed ? `${typed}.of(${items.join(', ')})` : `[${items.join(', ')}]`
}

function newArray(c: Compiler, e: Node<'newArray'>): Res {
  let type: Type = c.resolveType(e.elem)
  const base = type
  for (let i = 0; i < e.dims.length + e.extraDims; i++) type = arrayOf(type)
  if (e.init) return arrayInit(c, e.init as Node<'arrayInit'>, type)
  const dims = e.dims.map((d) => coerce(c, expr(c, d), INT, d.pos))
  // The innermost arrays made here hold null when further dimensions are left open.
  const leaf = e.extraDims > 0 ? 'L' : arrayKind(base)
  if (dims.length === 1) return { js: `$new${leaf}(${dims[0]})`, type }
  return { js: `$newMulti([${dims.join(', ')}], "${leaf}")`, type }
}

export function arrayInit(c: Compiler, e: Node<'arrayInit'>, type: Type): Res {
  if (type.k !== 'array') return c.err(`illegal initializer for ${typeToString(type)}`, e.pos)
  const elem = type.elem
  const items = e.elems.map((x) => {
    const r = x.kind === 'arrayInit' ? arrayInit(c, x, elem) : expr(c, x, elem)
    return coerce(c, r, elem, x.pos)
  })
  return { js: arrayLiteral(elem, items), type }
}

// ---- operators ----

function unary(c: Compiler, e: Node<'unary'>): Res {
  const v = expr(c, e.operand)
  const p = primOf(v)
  const bad = (): never => c.err(`bad operand type ${typeToString(v.type)} for unary operator '${e.op}'`, e.pos)
  if (!p) return bad()
  const pt = p.type as PrimType
  if (e.op === '!') {
    if (pt.name !== 'boolean') return bad()
    if (typeof p.constant === 'boolean') return constRes(c, !p.constant, BOOLEAN)
    const r: Res = { js: `(!${p.js})`, type: BOOLEAN }
    if (v.daT !== undefined) r.daF = v.daT
    if (v.daF !== undefined) r.daT = v.daF
    return r
  }
  if (pt.name === 'boolean') return bad()
  const kind = kindOf(pt)
  const type = KIND_TYPE[kind]
  const x = toKind(p, kind)
  const k = isNumConst(p) ? constTo(p.constant as ConstValue, kind) : undefined
  if (e.op === '+') return k === undefined ? { js: x, type } : constRes(c, k, type)
  if (e.op === '~') {
    if (kind === 'double') return bad()
    if (k !== undefined) return constRes(c, typeof k === 'bigint' ? ~k : ~k, type)
    return { js: kind === 'long' ? `$lnot(${x})` : `(~${x})`, type }
  }
  if (k !== undefined) return constRes(c, typeof k === 'bigint' ? BigInt.asIntN(64, -k) : kind === 'int' ? -k | 0 : -k, type)
  if (kind === 'int') return { js: `(-${x} | 0)`, type }
  if (kind === 'long') return { js: `$lneg(${x})`, type }
  return { js: `(-${x})`, type }
}

function binary(c: Compiler, e: Node<'binary'>): Res {
  if (e.op === '&&' || e.op === '||') return logical(c, e)
  const l = expr(c, e.left)
  const r = expr(c, e.right)
  return binaryOp(c, e.op, l, r, e.pos)
}

function boolOperand(c: Compiler, r: Res, op: string, pos: Pos): Res {
  const p = primOf(r)
  if (!p || (p.type as PrimType).name !== 'boolean') return c.err(`bad operand types for binary operator '${op}'`, pos)
  if (p === r) return r
  return { ...p, daT: r.daT, daF: r.daF }
}

function logical(c: Compiler, e: Node<'binary'>): Res {
  const and = e.op === '&&'
  const l = boolOperand(c, expr(c, e.left), e.op, e.pos)
  const afterL = c.da
  const lT = l.daT !== undefined ? l.daT : afterL
  const lF = l.daF !== undefined ? l.daF : afterL
  // The right operand only runs when the left one did not already decide the result.
  c.da = copyDa(and ? lT : lF)
  const r = boolOperand(c, expr(c, e.right), e.op, e.pos)
  const afterR = c.da
  const rT = r.daT !== undefined ? r.daT : afterR
  const rF = r.daF !== undefined ? r.daF : afterR
  const daT = and ? copyDa(rT) : meetDa(lT, rT)
  const daF = and ? meetDa(lF, rF) : copyDa(rF)
  c.da = meetDa(daT, daF)
  if (typeof l.constant === 'boolean' && typeof r.constant === 'boolean') {
    const res = constRes(c, and ? l.constant && r.constant : l.constant || r.constant, BOOLEAN)
    res.daT = daT
    res.daF = daF
    return res
  }
  return { js: `(${l.js} ${e.op} ${r.js})`, type: BOOLEAN, daT, daF }
}

/** One operand of a string concatenation, as JavaScript that `+` will turn into the right text. */
function piece(r: Res): { js: string; str: boolean } {
  const t = r.type
  if (t.k === 'prim') {
    if (t.name === 'char') return { js: `String.fromCharCode(${r.js})`, str: true }
    if (t.name === 'double') return { js: `$dstr(${r.js})`, str: true }
    return { js: r.js, str: false }
  }
  if (t.k === 'null') return { js: 'null', str: false }
  if (isString(t)) return { js: r.js, str: r.str === true }
  return { js: `$str(${r.js})`, str: true }
}

function concat(c: Compiler, l: Res, r: Res, pos: Pos): Res {
  if (l.type.k === 'void' || r.type.k === 'void') c.err("'void' type not allowed here", pos)
  const fa = constText(l)
  const fb = constText(r)
  if (fa !== null && fb !== null) return constRes(c, fa + fb, c.stringT)
  const a = piece(l)
  const b = piece(r)
  // A String that is null and a number must still join as text, so an empty string leads when neither side is certain.
  const lead = a.str || b.str ? '' : '"" + '
  return { js: `(${lead}${a.js} + ${b.js})`, type: c.stringT, str: true }
}

function equality(c: Compiler, op: string, l: Res, r: Res, pos: Pos): Res {
  const js = op === '==' ? '===' : '!=='
  const bad = (): never => c.err(`bad operand types for binary operator '${op}'`, pos)
  if (l.type.k === 'void' || r.type.k === 'void') return bad()
  if (l.type.k === 'prim' || r.type.k === 'prim') {
    const a = primOf(l)
    const b = primOf(r)
    if (!a || !b) return bad()
    const at = a.type as PrimType
    const bt = b.type as PrimType
    if ((at.name === 'boolean') !== (bt.name === 'boolean')) return bad()
    if (at.name === 'boolean') {
      if (typeof a.constant === 'boolean' && typeof b.constant === 'boolean') return constRes(c, (a.constant === b.constant) === (op === '=='), BOOLEAN)
      return { js: `(${a.js} ${js} ${b.js})`, type: BOOLEAN }
    }
    const kind: Kind = at.name === 'double' || bt.name === 'double' ? 'double' : at.name === 'long' || bt.name === 'long' ? 'long' : 'int'
    if (isNumConst(a) && isNumConst(b)) {
      const v = fold(op, kind, constTo(a.constant as ConstValue, kind), constTo(b.constant as ConstValue, kind))
      if (v !== undefined) return constRes(c, v, BOOLEAN)
    }
    return { js: `(${toKind(a, kind)} ${js} ${toKind(b, kind)})`, type: BOOLEAN }
  }
  if (l.type.k !== 'null' && r.type.k !== 'null') {
    if (isString(l.type) && isString(r.type)) c.err(STRING_EQ, pos)
    if (unboxed(l.type) && unboxed(r.type)) c.err(boxedEq(typeToString(l.type)), pos)
    const loose = (t: Type): boolean => t.k === 'tvar' || t.k === 'unknown' || (t.k === 'class' && t.cls.form === 'interface')
    if (!refWidens(l.type, r.type, c.reg) && !refWidens(r.type, l.type, c.reg) && !loose(l.type) && !loose(r.type)) {
      c.err(`incomparable types: ${typeToString(l.type)} and ${typeToString(r.type)}`, pos)
    }
  }
  return { js: `(${l.js} ${js} ${r.js})`, type: BOOLEAN }
}

function shift(c: Compiler, op: string, a: Res, b: Res, pos: Pos): Res {
  const at = a.type as PrimType
  const bt = b.type as PrimType
  if (at.name === 'double' || bt.name === 'double') c.err(`bad operand types for binary operator '${op}'`, pos)
  const kind: Kind = at.name === 'long' ? 'long' : 'int'
  if (isNumConst(a) && isNumConst(b)) {
    const n = Number(BigInt.asIntN(32, BigInt(b.constant as number | bigint)))
    if (kind === 'int') {
      const x = a.constant as number
      return constRes(c, op === '<<' ? x << n : op === '>>' ? x >> n : (x >>> n) | 0, INT)
    }
    const x = a.constant as bigint
    const s = BigInt(n & 63)
    return constRes(c, op === '<<' ? BigInt.asIntN(64, x << s) : op === '>>' ? x >> s : BigInt.asIntN(64, BigInt.asUintN(64, x) >> s), LONG)
  }
  // JavaScript masks an int shift count to five bits, as Java does. A long count is cut to int first.
  const count = bt.name === 'long' ? `$l2i(${b.js})` : b.js
  if (kind === 'int') {
    const x = toKind(a, 'int')
    return { js: op === '>>>' ? `(${x} >>> ${count} | 0)` : `(${x} ${op} ${count})`, type: INT }
  }
  const fn = op === '<<' ? '$lshl' : op === '>>' ? '$lshr' : '$lushr'
  return { js: `${fn}(${toKind(a, 'long')}, ${count})`, type: LONG }
}

/** A binary operator applied to two compiled operands. Shared by `a op b` and `a op= b`. */
export function binaryOp(c: Compiler, op: string, l: Res, r: Res, pos: Pos): Res {
  const bad = (): never => c.err(`bad operand types for binary operator '${op}'`, pos)
  if (op === '+' && (isString(l.type) || isString(r.type))) return concat(c, l, r, pos)
  if (op === '==' || op === '!=') return equality(c, op, l, r, pos)
  const a = primOf(l)
  const b = primOf(r)
  if (!a || !b) return bad()
  const at = a.type as PrimType
  const bt = b.type as PrimType
  if (at.name === 'boolean' || bt.name === 'boolean') {
    if (at.name !== bt.name || !(op === '&' || op === '|' || op === '^')) return bad()
    if (typeof a.constant === 'boolean' && typeof b.constant === 'boolean') {
      const x = a.constant
      const y = b.constant
      return constRes(c, op === '&' ? x && y : op === '|' ? x || y : x !== y, BOOLEAN)
    }
    // Both sides always run, unlike && and ||.
    return { js: op === '^' ? `(${a.js} !== ${b.js})` : `!!(${a.js} ${op} ${b.js})`, type: BOOLEAN }
  }
  if (op === '<<' || op === '>>' || op === '>>>') return shift(c, op, a, b, pos)
  const kind: Kind = at.name === 'double' || bt.name === 'double' ? 'double' : at.name === 'long' || bt.name === 'long' ? 'long' : 'int'
  const bitwise = op === '&' || op === '|' || op === '^'
  if (bitwise && kind === 'double') return bad()
  const relational = op === '<' || op === '>' || op === '<=' || op === '>='
  if (!relational && !bitwise && !['+', '-', '*', '/', '%'].includes(op)) return bad()
  if (isNumConst(a) && isNumConst(b)) {
    const v = fold(op, kind, constTo(a.constant as ConstValue, kind), constTo(b.constant as ConstValue, kind))
    if (v !== undefined) return constRes(c, v, relational ? BOOLEAN : KIND_TYPE[kind])
  }
  const x = toKind(a, kind)
  const y = toKind(b, kind)
  if (relational) return { js: `(${x} ${op} ${y})`, type: BOOLEAN }
  const nonZero = isNumConst(b) && Number(b.constant) !== 0
  return { js: arith(op, kind, x, y, nonZero), type: KIND_TYPE[kind] }
}

// ---- assignment ----

/** True for an expression that cannot throw, call anything or change a variable. */
function isTrivial(e: Expr): boolean {
  switch (e.kind) {
    case 'lit':
    case 'name':
    case 'this':
      return true
    case 'unary':
      return isTrivial(e.operand)
    case 'binary':
      return e.op !== '/' && e.op !== '%' && isTrivial(e.left) && isTrivial(e.right)
    case 'cast':
      return e.type.kind === 'prim' && isTrivial(e.operand)
    case 'cond':
      return isTrivial(e.test) && isTrivial(e.then) && isTrivial(e.else)
    default:
      return false
  }
}

function fieldPlace(c: Compiler, found: Found<FieldInfo>, recv: string | null, pos: Pos): Place {
  const f = found.member
  c.checkPrivate(f.owner, f.isPrivate, f.name, pos)
  if (f.js !== null || f.owner.library) c.err(`cannot assign a value to final variable ${f.name}`, pos)
  const type = c.norm(subst(f.type, found.map))
  const setup: string[] = []
  let target: string
  if (f.isStatic) {
    target = `${f.owner.js}.$${fieldSlot(f)}`
    if (c.needsInit(f.owner)) setup.push(`${f.owner.js}.$c()`)
  } else {
    if (recv === null) c.err(`non-static variable ${f.name} cannot be referenced from a static context`, pos)
    target = `${recv}.$${fieldSlot(f)}`
  }
  return { type, local: null, field: f, setup, check: null, read: target, write: (x) => `${target} = ${x}`, inline: null }
}

/**
 * The thing on the left of an assignment.
 * mode 'w': it is only written, and the right-hand side is trivial.
 * mode 'late': it is only written, and the right-hand side must run before an array's bounds check, as Java orders it.
 * mode 'rw': it is read and then written, as in `+=` and `++`.
 */
function place(c: Compiler, e: Expr, mode: 'w' | 'late' | 'rw'): Place {
  if (e.kind === 'name') {
    const ref = c.resolveName(e.name, e.pos)
    if (ref === null || ref.kind === 'class') return c.err('cannot find symbol', e.pos)
    if (ref.kind === 'local') {
      const v = ref.v
      if (mode === 'rw' && c.da !== null && !c.da.has(v) && v.fn.cls === c.cls) c.err(`variable ${v.name} might not have been initialized`, e.pos)
      return { type: v.type, local: v, field: null, setup: [], check: null, read: ref.js, write: (x) => `${ref.js} = ${x}`, inline: null }
    }
    return fieldPlace(c, { member: ref.field, map: ref.map }, ref.recv, e.pos)
  }
  if (e.kind === 'field') {
    if (e.target.kind === 'super') {
      const f = findField(c.superType(e.pos), e.name, c.reg)
      if (!f) return c.err('cannot find symbol', e.pos)
      return fieldPlace(c, f, c.fn.isStatic ? null : 'this', e.pos)
    }
    const t = exprOrClass(c, e.target, null)
    if (t.pkg !== undefined) return c.err('cannot find symbol', e.pos)
    if (t.classRef) {
      const f = findField(t.classRef, e.name, c.reg)
      if (!f) return c.err('cannot find symbol', e.pos)
      if (!f.member.isStatic) c.err(`non-static variable ${e.name} cannot be referenced from a static context`, e.pos)
      return fieldPlace(c, f, null, e.pos)
    }
    if (t.type.k === 'array') return c.err(e.name === 'length' ? 'cannot assign a value to final variable length' : 'cannot find symbol', e.pos)
    if (t.type.k === 'prim') c.err(`${typeToString(t.type)} cannot be dereferenced`, e.pos)
    const f = findField(c.classTypeOf(t.type, e.pos), e.name, c.reg)
    if (!f) return c.err('cannot find symbol', e.pos)
    if (f.member.isStatic) return fieldPlace(c, f, null, e.pos)
    if (mode !== 'rw' || t.simple) return fieldPlace(c, f, t.js, e.pos)
    const tmp = c.newTemp()
    const p = fieldPlace(c, f, tmp, e.pos)
    p.setup.unshift(`${tmp} = ${t.js}`)
    return p
  }
  if (e.kind === 'index') {
    const arr = expr(c, e.target)
    if (arr.type.k !== 'array') return c.err(`array required, but ${typeToString(arr.type)} found`, e.pos)
    const idx = expr(c, e.index)
    const idxJs = coerce(c, idx, INT, e.index.pos)
    const idxSimple = idx.simple === true && idx.type.k === 'prim'
    // When the right-hand side runs first it may change a variable, so both parts are saved before it.
    const saveArr = mode === 'late' ? true : !arr.simple
    const saveIdx = mode === 'late' ? idx.constant === undefined : !idxSimple
    const setup: string[] = []
    let a = arr.js
    let i = idxJs
    if (saveArr) {
      a = c.newTemp()
      setup.push(`${a} = ${arr.js}`)
    }
    if (saveIdx) {
      i = c.newTemp()
      setup.push(`${i} = ${idxJs}`)
    }
    return {
      type: arr.type.elem,
      local: null,
      field: null,
      setup,
      check: `(${i} >>> 0 < ${a}.length || $oob(${i}, ${a}.length))`,
      read: `${a}[${i}]`,
      write: (x) => `${a}[${i}] = ${x}`,
      inline: !saveArr && !saveIdx ? (x) => `${a}[${i} >>> 0 < ${a}.length ? ${i} : $oob(${i}, ${a}.length)] = ${x}` : null,
    }
  }
  return c.err('unexpected type', e.pos)
}

/** Records that a variable or field is being assigned, and refuses what Java refuses. */
function noteWrite(c: Compiler, p: Place, pos: Pos): void {
  const v = p.local
  if (v) {
    // In code that cannot be reached (da is null) nothing was assigned before, as javac sees it.
    const assignedBefore = c.da !== null && c.da.has(v)
    if (v.isFinal && assignedBefore) c.err(`cannot assign a value to final variable ${v.name}`, pos)
    if (v.fn !== c.fn) {
      const inClass = v.fn.cls !== c.fn.cls
      c.err(`local variables referenced from ${inClass ? 'an inner class' : 'a lambda expression'} must be final or effectively final`, pos)
    }
    v.writes = assignedBefore ? Math.max(v.writes, 1) + 1 : Math.max(v.writes, 1)
    c.assigned(v)
  }
  const f = p.field
  if (f && f.isFinal && !(c.fn.isInit && c.cls.info === f.owner && c.fn.isStatic === f.isStatic)) {
    c.err(`cannot assign a value to final variable ${f.name}`, pos)
  }
}

function castBack(c: Compiler, r: Res, to: Type, op: string, pos: Pos): string {
  const bad = (): never => c.err(`bad operand types for binary operator '${op}'`, pos)
  if (isString(to)) return isString(r.type) ? r.js : bad()
  const target = to.k === 'prim' ? to : unboxed(to)
  if (!target || r.type.k !== 'prim') return bad()
  const f = castPrim(r.type, target)
  if (!f) return bad()
  const v = f(r.js)
  return to.k === 'prim' ? v : boxEmit(target)(v)
}

function assign(c: Compiler, e: Node<'assign'>): Res {
  if (e.op === '=') {
    const trivial = isTrivial(e.value)
    const p = place(c, e.target, trivial ? 'w' : 'late')
    const rhs = expr(c, e.value, p.type)
    const v = coerce(c, rhs, p.type, e.value.pos)
    noteWrite(c, p, e.pos)
    if (p.check !== null) {
      if (trivial) {
        if (p.inline) return { js: `(${p.inline(v)})`, type: p.type }
        return { js: `(${[...p.setup, p.check, p.write(v)].join(', ')})`, type: p.type }
      }
      // Java evaluates the array, the index and the right-hand side before it checks the index.
      const tmp = c.newTemp()
      return { js: `(${[...p.setup, `${tmp} = ${v}`, p.check, p.write(tmp)].join(', ')})`, type: p.type }
    }
    return { js: `(${[...p.setup, p.write(v)].join(', ')})`, type: p.type }
  }
  const op = e.op.slice(0, -1)
  const p = place(c, e.target, 'rw')
  const rhs = expr(c, e.value)
  noteWrite(c, p, e.pos)
  const result = binaryOp(c, op, { js: p.read, type: p.type }, rhs, e.pos)
  // `a op= b` stores back with an implicit cast to the type of `a`.
  const back = castBack(c, result, p.type, op, e.pos)
  const parts = [...p.setup]
  if (p.check !== null) parts.push(p.check)
  parts.push(p.write(back))
  return { js: `(${parts.join(', ')})`, type: p.type }
}

/** `++` and `--`. `asStatement` is true when the value is not used. */
export function incdec(c: Compiler, e: Node<'incdec'>, asStatement: boolean): Res {
  const p = place(c, e.operand, 'rw')
  noteWrite(c, p, e.pos)
  const t = p.type
  const pt = t.k === 'prim' ? t : unboxed(t)
  if (!pt || pt.name === 'boolean') return c.err(`bad operand type ${typeToString(t)} for unary operator '${e.op}'`, e.pos)
  const step = e.op === '++' ? '+' : '-'
  const undo = e.op === '++' ? '-' : '+'
  const cur = t.k === 'prim' ? p.read : unboxEmit(pt)(p.read)
  const apply = (value: string, sign: string): string => {
    switch (pt.name) {
      case 'int': return `(${value} ${sign} 1 | 0)`
      case 'long': return `${sign === '+' ? '$ladd' : '$lsub'}(${value}, 1)`
      case 'double': return `(${value} ${sign} 1)`
      case 'char': return `(${value} ${sign} 1 & 65535)`
      case 'short': return `(${value} ${sign} 1 << 16 >> 16)`
      case 'byte': return `(${value} ${sign} 1 << 24 >> 24)`
      default: return value
    }
  }
  const next = apply(cur, step)
  const store = p.write(t.k === 'prim' ? next : boxEmit(pt)(next))
  const pre = [...p.setup]
  if (p.check !== null) pre.push(p.check)
  if (asStatement || e.prefix) return { js: `(${[...pre, store].join(', ')})`, type: t }
  if (t.k !== 'prim' || pt.name === 'double') {
    const tmp = c.newTemp()
    return { js: `(${[...pre, `${tmp} = ${p.read}`, store, tmp].join(', ')})`, type: t }
  }
  // The old value is the stored value with the step taken back, which needs no temporary.
  return { js: `(${[...pre, apply(`(${store})`, undo)].join(', ')})`, type: t }
}

// ---- ?: cast instanceof ----

function conditional(c: Compiler, e: Node<'cond'>, expected: Type | null): Res {
  const t = c.cond(e.test)
  const after = c.da
  c.da = copyDa(t.daT !== undefined ? t.daT : after)
  const a = expr(c, e.then, expected)
  const aDa = c.da
  c.da = copyDa(t.daF !== undefined ? t.daF : after)
  const b = expr(c, e.else, expected)
  const bDa = c.da
  c.da = meetDa(aDa, bDa)
  if (expected && (expected.k === 'prim' || isString(expected) || unboxed(expected))) {
    // In an assignment each branch must fit the target on its own.
    for (const [arm, node] of [[a, e.then], [b, e.else]] as const) {
      const ok = convert(arm.type, expected, 'loose', c.reg) !== null || (typeof arm.constant === 'number' && isIntLike(arm.type))
      if (!ok) c.err('incompatible types: bad type in conditional expression', node.pos)
    }
  }
  const type = condType(c, a, b, expected, e.pos)
  if (typeof t.constant === 'boolean' && a.constant !== undefined && b.constant !== undefined && type.k === 'prim') {
    const chosen = t.constant ? a : b
    const k = castConst(chosen.constant as ConstValue, chosen.type as PrimType, type)
    if (k !== undefined) return constRes(c, k, type)
  }
  const res: Res = { js: `(${t.js} ? ${coerce(c, a, type, e.then.pos)} : ${coerce(c, b, type, e.else.pos)})`, type }
  if (type.k === 'prim' && type.name === 'boolean') {
    res.daT = meetDa(a.daT !== undefined ? a.daT : aDa, b.daT !== undefined ? b.daT : bDa)
    res.daF = meetDa(a.daF !== undefined ? a.daF : aDa, b.daF !== undefined ? b.daF : bDa)
  }
  return res
}

function condType(c: Compiler, a: Res, b: Res, expected: Type | null, pos: Pos): Type {
  const at = a.type
  const bt = b.type
  if (at.k === 'void' || bt.k === 'void') return c.err('incompatible types: bad type in conditional expression', pos)
  const ap = at.k === 'prim' ? at : unboxed(at)
  const bp = bt.k === 'prim' ? bt : unboxed(bt)
  if (ap && bp) {
    const aBool = ap.name === 'boolean'
    const bBool = bp.name === 'boolean'
    if (aBool && bBool) return at.k === 'prim' || bt.k === 'prim' ? BOOLEAN : at
    if (!aBool && !bBool) {
      if (at.k !== 'prim' && bt.k !== 'prim' && sameType(at, bt)) return at
      if (ap.name === bp.name) return ap
      // An int constant next to a narrower type takes that type when it fits: `flag ? 1 : 'x'` is a char.
      const narrows = (x: Res, xp: PrimType, other: PrimType): boolean =>
        xp.name === 'int' && typeof x.constant === 'number' && (other.name === 'byte' || other.name === 'short' || other.name === 'char') && fits(x.constant, other)
      if (narrows(a, ap, bp)) return bp
      if (narrows(b, bp, ap)) return ap
      if ((ap.name === 'byte' && bp.name === 'short') || (ap.name === 'short' && bp.name === 'byte')) return SHORT
      return KIND_TYPE[ap.name === 'double' || bp.name === 'double' ? 'double' : ap.name === 'long' || bp.name === 'long' ? 'long' : 'int']
    }
  }
  const ar = at.k === 'prim' ? c.reg.boxOf(at) : at
  const br = bt.k === 'prim' ? c.reg.boxOf(bt) : bt
  if (expected && expected.k !== 'prim' && expected.k !== 'void' && refWidens(ar, expected, c.reg) && refWidens(br, expected, c.reg)) return expected
  return lub(ar, br, c.reg)
}

function checkedCast(v: string, to: Type): string {
  if (to.k !== 'class') return v
  if (['String', 'Integer', 'Long', 'Double', 'Character', 'Boolean', 'Short', 'Byte'].includes(to.cls.name)) return `$cast.${to.cls.name}(${v})`
  if (to.cls.form === 'interface' || to.cls.js === '') return v
  return `$cast.to(${v}, ${to.cls.js})`
}

function cast(c: Compiler, e: Node<'cast'>): Res {
  const to = c.resolveType(e.type)
  const v = e.operand.kind === 'lambda' || e.operand.kind === 'methodRef' ? expr(c, e.operand, to) : expr(c, e.operand)
  const from = v.type
  const fail = (): never => c.err(`incompatible types: ${typeToString(from)} cannot be converted to ${typeToString(to)}`, e.pos)
  if (from.k === 'void') return fail()
  if (to.k === 'prim') {
    if (from.k === 'prim') {
      const f = castPrim(from, to)
      if (!f) return fail()
      if (v.constant !== undefined) {
        const k = castConst(v.constant, from, to)
        if (k !== undefined) return constRes(c, k, to)
      }
      return { js: f(v.js), type: to }
    }
    const p = unboxed(from)
    if (p) {
      const w = widenPrim(p, to)
      if (!w) return fail()
      return { js: w(unboxEmit(p)(v.js)), type: to }
    }
    // From Object, Number or a type variable: cast to the wrapper, then unbox.
    const box = c.reg.boxOf(to)
    if (from.k === 'null' || !castable(c, from, box)) return fail()
    return { js: unboxEmit(to)(`$cast.${box.cls.name}(${v.js})`), type: to }
  }
  if (from.k === 'prim') {
    if (!refWidens(c.reg.boxOf(from), to, c.reg)) return fail()
    return { js: boxEmit(from)(v.js), type: to }
  }
  if (from.k === 'null' || refWidens(from, to, c.reg)) return { js: v.js, type: to, simple: v.simple, str: v.str }
  if (!castable(c, from, to)) return fail()
  return { js: checkedCast(v.js, to), type: to }
}

function castable(c: Compiler, from: Type, to: Type): boolean {
  if (refWidens(to, from, c.reg)) return true
  const open = (t: Type): boolean => t.k === 'tvar' || t.k === 'unknown' || t.k === 'wild' || (t.k === 'class' && t.cls.form === 'interface')
  return open(from) || open(to)
}

function instanceOf(c: Compiler, e: Node<'instanceof'>): Res {
  const v = expr(c, e.operand)
  const t = c.resolveType(e.type)
  if (v.type.k === 'prim' || v.type.k === 'void') c.err('unexpected type', e.operand.pos)
  if (t.k === 'array') return { js: `$isArray(${v.js}, "${arrayKind(t.elem)}")`, type: BOOLEAN }
  if (t.k !== 'class') return c.err('unexpected type', e.type.pos)
  const x = v.js
  let js: string
  switch (t.cls.name) {
    case 'Object': js = `(${x} !== null)`; break
    case 'String': js = `(typeof ${x} === "string")`; break
    case 'Integer':
    case 'Short':
    case 'Byte': js = `(typeof ${x} === "number")`; break
    case 'Long': js = `(typeof ${x} === "bigint")`; break
    case 'Boolean': js = `(typeof ${x} === "boolean")`; break
    case 'Double': js = `(${x} instanceof $Dbl)`; break
    case 'Character': js = `(${x} instanceof $Ch)`; break
    case 'Number': js = `$isNumber(${x})`; break
    case 'Comparable': js = `$isComparable(${x})`; break
    case 'CharSequence': js = `$isCharSequence(${x})`; break
    case 'List': js = `(${x} instanceof $AbstractList)`; break
    case 'Set': js = `(${x} instanceof $AbstractSet)`; break
    case 'Map': js = `(${x} instanceof $AbstractMap)`; break
    case 'Collection': js = `(${x} instanceof $AbstractCollection)`; break
    default:
      if (t.cls.form === 'interface') {
        if (t.cls.library) return c.err(`instanceof ${t.cls.name} is not supported on this page`, e.type.pos)
        js = `$instOf(${x}, ${JSON.stringify(t.cls.name)})`
      } else if (t.cls.js !== '') js = `(${x} instanceof ${t.cls.js})`
      else return c.err(`instanceof ${t.cls.name} is not supported on this page`, e.type.pos)
  }
  return { js, type: BOOLEAN }
}
