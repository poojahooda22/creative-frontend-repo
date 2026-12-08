// The type model: what a Java type is here, how classes and their members are described,
// and the rules for subtyping, conversion and type-argument inference.
import type { ClassDecl, CtorDecl, MethodDecl } from './ast.ts'

export type PrimName = 'int' | 'long' | 'double' | 'boolean' | 'char' | 'byte' | 'short'

export interface PrimType {
  k: 'prim'
  name: PrimName
}
export interface ClassType {
  k: 'class'
  cls: ClassInfo
  /** One per type parameter of the class, or empty for a raw use. */
  args: Type[]
}
export interface ArrayType {
  k: 'array'
  elem: Type
}
export interface TVar {
  k: 'tvar'
  name: string
  bound: Type | null
}
export interface WildType {
  k: 'wild'
  bound: 'extends' | 'super' | null
  type: Type | null
}
/** `unknown` stands for a type that could not be worked out; it converts to and from anything. */
export type Type = PrimType | ClassType | ArrayType | TVar | WildType | { k: 'void' } | { k: 'null' } | { k: 'unknown' }

export const INT: PrimType = { k: 'prim', name: 'int' }
export const LONG: PrimType = { k: 'prim', name: 'long' }
export const DOUBLE: PrimType = { k: 'prim', name: 'double' }
export const BOOLEAN: PrimType = { k: 'prim', name: 'boolean' }
export const CHAR: PrimType = { k: 'prim', name: 'char' }
export const BYTE: PrimType = { k: 'prim', name: 'byte' }
export const SHORT: PrimType = { k: 'prim', name: 'short' }
export const VOID: Type = { k: 'void' }
export const NULL: Type = { k: 'null' }
export const UNKNOWN: Type = { k: 'unknown' }

export const PRIMS: Record<PrimName, PrimType> = { int: INT, long: LONG, double: DOUBLE, boolean: BOOLEAN, char: CHAR, byte: BYTE, short: SHORT }

export type ConstValue = number | bigint | string | boolean

/** How a call to a method is written in JavaScript. */
export type JsCall =
  /** `receiver.name(args)`, or `Class.name(args)` for a static method. */
  | { kind: 'method'; name: string }
  /** Text with `$0` for the receiver, `$1`... for arguments and `$*` for all arguments. */
  | { kind: 'template'; text: string }

export interface MethodInfo {
  name: string
  owner: ClassInfo
  typeParams: TVar[]
  params: Type[]
  varargs: boolean
  ret: Type
  isStatic: boolean
  isAbstract: boolean
  isPrivate: boolean
  js: JsCall
  decl: MethodDecl | CtorDecl | null
}

export interface FieldInfo {
  name: string
  owner: ClassInfo
  type: Type
  isStatic: boolean
  isFinal: boolean
  isPrivate: boolean
  /** Library fields: the JavaScript expression (`$0` is the receiver). User fields: null. */
  js: string | null
  constant?: ConstValue
  /** Set when a subclass declares a field with the name of an inherited one: both then need their own slot. */
  slot?: string
}

/** The property a learner's field is stored under, after the `$`. */
export function fieldSlot(f: FieldInfo): string {
  return f.slot ?? f.name
}

export interface ClassInfo {
  /** The Java name as written in source, e.g. `ArrayList` or `Map.Entry`. Empty for an anonymous class. */
  name: string
  /** The JavaScript class this compiles to. */
  js: string
  form: 'class' | 'interface'
  typeParams: TVar[]
  superclass: ClassType | null
  interfaces: ClassType[]
  fields: Map<string, FieldInfo>
  methods: Map<string, MethodInfo[]>
  ctors: MethodInfo[]
  library: boolean
  isAbstract: boolean
  /** True when instances are built as `new X().$iN(args)`: every user class, and library classes a user class may extend. */
  protocol: boolean
  /** The class this one is declared inside, if any. */
  outer: ClassInfo | null
  /** False for an inner or anonymous class, which carries a reference to its enclosing instance. */
  isStatic: boolean
  decl: ClassDecl | null
  isRecord: boolean
}

export function classType(cls: ClassInfo, args: Type[] = []): ClassType {
  return { k: 'class', cls, args }
}

export function arrayOf(elem: Type): ArrayType {
  return { k: 'array', elem }
}

export const isPrim = (t: Type): t is PrimType => t.k === 'prim'
export const isRef = (t: Type): boolean => t.k === 'class' || t.k === 'array' || t.k === 'tvar' || t.k === 'null' || t.k === 'unknown' || t.k === 'wild'
export const isNumeric = (t: Type): boolean => t.k === 'prim' && t.name !== 'boolean'
export const isIntegral = (t: Type): boolean => t.k === 'prim' && t.name !== 'boolean' && t.name !== 'double'
/** int, short, byte and char all live in a JavaScript number and promote to int. */
export const isIntLike = (t: Type): boolean => t.k === 'prim' && (t.name === 'int' || t.name === 'short' || t.name === 'byte' || t.name === 'char')
export const isClass = (t: Type, name: string): t is ClassType => t.k === 'class' && t.cls.name === name

const BOX_NAME: Record<PrimName, string> = { int: 'Integer', long: 'Long', double: 'Double', boolean: 'Boolean', char: 'Character', byte: 'Byte', short: 'Short' }
const UNBOX_NAME: Record<string, PrimName> = { Integer: 'int', Long: 'long', Double: 'double', Boolean: 'boolean', Character: 'char', Byte: 'byte', Short: 'short' }

/** The set of classes known to a compilation: the library plus the learner's own. */
export class Registry {
  private byName = new Map<string, ClassInfo>()
  private parent: Registry | null

  constructor(parent: Registry | null = null) {
    this.parent = parent
  }

  add(cls: ClassInfo): void {
    this.byName.set(cls.name, cls)
  }

  /** A second name for a class, e.g. `Entry` for `Map.Entry`. */
  alias(name: string, cls: ClassInfo): void {
    this.byName.set(name, cls)
  }

  get(name: string): ClassInfo | null {
    return this.byName.get(name) ?? this.parent?.get(name) ?? null
  }

  need(name: string): ClassInfo {
    const c = this.get(name)
    if (!c) throw new Error(`internal: class ${name} is not declared`)
    return c
  }

  own(): ClassInfo[] {
    return [...new Set(this.byName.values())]
  }

  /** Every name a class can be written with here, the library's included. */
  names(): string[] {
    return [...this.byName.keys(), ...(this.parent?.names() ?? [])]
  }

  boxOf(p: PrimType): ClassType {
    return classType(this.need(BOX_NAME[p.name]))
  }
}

/** The primitive a wrapper class unboxes to, or null. */
export function unboxed(t: Type): PrimType | null {
  if (t.k !== 'class') return null
  const name = UNBOX_NAME[t.cls.name]
  return name ? PRIMS[name] : null
}

export function typeToString(t: Type): string {
  switch (t.k) {
    case 'prim':
      return t.name
    case 'void':
      return 'void'
    case 'null':
      return '<null>'
    case 'unknown':
      return 'Object'
    case 'array':
      return typeToString(t.elem) + '[]'
    case 'tvar':
      return t.name
    case 'wild':
      return t.bound === null || t.type === null ? '?' : `? ${t.bound} ${typeToString(t.type)}`
    case 'class':
      return t.args.length > 0 ? `${t.cls.name}<${t.args.map(typeToString).join(',')}>` : t.cls.name
  }
}

export function sameType(a: Type, b: Type): boolean {
  if (a === b) return true
  if (a.k === 'unknown' || b.k === 'unknown') return true
  if (a.k !== b.k) return false
  switch (a.k) {
    case 'prim':
      return a.name === (b as PrimType).name
    case 'array':
      return sameType(a.elem, (b as ArrayType).elem)
    case 'tvar':
      return a === b
    case 'wild': {
      const w = b as WildType
      return a.bound === w.bound && (a.type === null || w.type === null ? a.type === w.type : sameType(a.type, w.type))
    }
    case 'class': {
      const c = b as ClassType
      if (a.cls !== c.cls) return false
      if (a.args.length === 0 || c.args.length === 0) return true
      return a.args.every((x, i) => sameType(x, c.args[i]))
    }
    default:
      return true
  }
}

export type Bindings = Map<TVar, Type>

export function subst(t: Type, map: Bindings): Type {
  if (map.size === 0) return t
  switch (t.k) {
    case 'tvar':
      return map.get(t) ?? t
    case 'array': {
      const elem = subst(t.elem, map)
      return elem === t.elem ? t : arrayOf(elem)
    }
    case 'wild': {
      if (t.type === null) return t
      const inner = subst(t.type, map)
      return inner === t.type ? t : { k: 'wild', bound: t.bound, type: inner }
    }
    case 'class': {
      if (t.args.length === 0) return t
      let changed = false
      const args = t.args.map((a) => {
        const s = subst(a, map)
        if (s !== a) changed = true
        return s
      })
      return changed ? classType(t.cls, args) : t
    }
    default:
      return t
  }
}

/** The substitution a parameterized class type implies: its type parameters to its arguments. */
export function bindingsOf(t: ClassType): Bindings {
  const map: Bindings = new Map()
  t.cls.typeParams.forEach((p, i) => map.set(p, t.args.length > 0 ? t.args[i] : UNKNOWN))
  return map
}

/** The direct supertypes of a class type, with its type arguments carried through. */
export function supertypes(t: ClassType): ClassType[] {
  const map = bindingsOf(t)
  const out: ClassType[] = []
  if (t.cls.superclass) out.push(subst(t.cls.superclass, map) as ClassType)
  for (const i of t.cls.interfaces) out.push(subst(i, map) as ClassType)
  return out
}

/** `t` viewed as an instance of `target` (one of its supertypes), or null when it is not one. */
export function asSuper(t: ClassType, target: ClassInfo): ClassType | null {
  if (t.cls === target) return t
  for (const s of supertypes(t)) {
    const found = asSuper(s, target)
    if (found) return found
  }
  return null
}

export function isSubclass(a: ClassInfo, b: ClassInfo): boolean {
  if (a === b) return true
  if (a.superclass && isSubclass(a.superclass.cls, b)) return true
  return a.interfaces.some((i) => isSubclass(i.cls, b))
}

/** A wildcard read as the most specific type known for it. */
export function upperBound(t: Type, objectType: Type): Type {
  if (t.k === 'wild') return t.bound === 'extends' && t.type ? t.type : t.bound === 'super' && t.type ? t.type : objectType
  return t
}

/** Whether a type argument `actual` fits where `formal` is declared, e.g. Integer in `? extends Number`. */
function argFits(actual: Type, formal: Type, reg: Registry): boolean {
  if (actual.k === 'unknown' || formal.k === 'unknown') return true
  if (formal.k === 'wild') {
    if (formal.bound === null || formal.type === null) return true
    const a = actual.k === 'wild' ? (actual.type ?? UNKNOWN) : actual
    if (formal.bound === 'extends') return refWidens(a, formal.type, reg)
    return refWidens(formal.type, a, reg)
  }
  if (actual.k === 'wild') return false
  return sameType(actual, formal)
}

/** Reference widening: `from` can be used where `to` is expected without any conversion. */
export function refWidens(from: Type, to: Type, reg: Registry): boolean {
  if (from.k === 'unknown' || to.k === 'unknown') return true
  if (from.k === 'null') return to.k !== 'prim' && to.k !== 'void'
  if (to.k === 'wild') return to.type === null || refWidens(from, to.type, reg)
  if (from.k === 'wild') return refWidens(upperBound(from, classType(reg.need('Object'))), to, reg)
  if (to.k === 'tvar') return from === to
  if (from.k === 'tvar') return from.bound ? refWidens(from.bound, to, reg) : isClass(to, 'Object')
  if (to.k === 'class' && to.cls.name === 'Object') return from.k === 'class' || from.k === 'array'
  if (from.k === 'array') {
    if (to.k !== 'array') return false
    // An int[] is never an Object[] or a T[]: arrays of primitives only match themselves.
    if (from.elem.k === 'prim' || to.elem.k === 'prim') return from.elem.k === 'prim' && to.elem.k === 'prim' && from.elem.name === to.elem.name
    return refWidens(from.elem, to.elem, reg)
  }
  if (from.k !== 'class' || to.k !== 'class') return false
  const view = asSuper(from, to.cls)
  if (!view) return false
  if (view.args.length === 0 || to.args.length === 0) return true
  return view.args.every((a, i) => argFits(a, to.args[i], reg))
}

const WIDEN: Record<PrimName, PrimName[]> = {
  byte: ['short', 'int', 'long', 'double'],
  short: ['int', 'long', 'double'],
  char: ['int', 'long', 'double'],
  int: ['long', 'double'],
  long: ['double'],
  double: [],
  boolean: [],
}

export type Emit = (js: string) => string
const SAME: Emit = (js) => js

/** JavaScript for a widening primitive conversion, or null when `to` is not wider. */
export function widenPrim(from: PrimType, to: PrimType): Emit | null {
  if (from.name === to.name) return SAME
  if (!WIDEN[from.name].includes(to.name)) return null
  // A long is a plain number while it fits one exactly, so an int is already a valid long.
  if (from.name === 'long') return (js) => `$l2d(${js})`
  return SAME
}

/** JavaScript for any cast between two numeric primitive types. */
export function castPrim(from: PrimType, to: PrimType): Emit | null {
  if (from.name === 'boolean' || to.name === 'boolean') return from.name === to.name ? SAME : null
  const wide = widenPrim(from, to)
  if (wide) return wide
  if (from.name === 'long') {
    if (to.name === 'int') return (js) => `$l2i(${js})`
    if (to.name === 'short') return (js) => `($l2i(${js}) << 16 >> 16)`
    if (to.name === 'byte') return (js) => `($l2i(${js}) << 24 >> 24)`
    return (js) => `($l2i(${js}) & 65535)`
  }
  if (from.name === 'double') {
    if (to.name === 'long') return (js) => `$d2l(${js})`
    if (to.name === 'int') return (js) => `$d2i(${js})`
    if (to.name === 'short') return (js) => `($d2i(${js}) << 16 >> 16)`
    if (to.name === 'byte') return (js) => `($d2i(${js}) << 24 >> 24)`
    return (js) => `($d2i(${js}) & 65535)`
  }
  if (to.name === 'char') return (js) => `(${js} & 65535)`
  if (to.name === 'short') return (js) => `(${js} << 16 >> 16)`
  return (js) => `(${js} << 24 >> 24)`
}

/** Boxing a primitive value held in JavaScript form. */
export function boxEmit(p: PrimType): Emit {
  if (p.name === 'char') return (js) => `$bc(${js})`
  if (p.name === 'double') return (js) => `$bd(${js})`
  // A Long is always a BigInt, which is how it is told apart from an Integer inside a collection.
  if (p.name === 'long') return (js) => `$bl(${js})`
  return SAME
}

/** Unboxing: null becomes a NullPointerException. */
export function unboxEmit(p: PrimType): Emit {
  if (p.name === 'char' || p.name === 'double') return (js) => `${js}.v`
  if (p.name === 'long') return (js) => `$ul(${js})`
  return (js) => `$u(${js})`
}

export type ConvMode = 'strict' | 'loose'

/**
 * How a value of type `from` becomes a `to` in an assignment or a method call.
 * strict: identity and widening only. loose: boxing and unboxing as well.
 * Returns the JavaScript rewrite, or null when Java does not allow it.
 */
export function convert(from: Type, to: Type, mode: ConvMode, reg: Registry): Emit | null {
  if (to.k === 'void' || from.k === 'void') return null
  // An unknown type stands for some reference type, so a primitive still has to be boxed or unboxed.
  if (to.k === 'unknown') return from.k === 'prim' ? (mode === 'strict' ? null : boxEmit(from)) : SAME
  if (from.k === 'unknown') return to.k === 'prim' ? (mode === 'strict' ? null : unboxEmit(to)) : SAME
  if (from.k === 'prim' && to.k === 'prim') return widenPrim(from, to)
  if (from.k === 'prim') {
    if (mode === 'strict') return null
    // Boxing gives exactly the wrapper of this primitive, which may then widen to a supertype.
    const boxed = reg.boxOf(from)
    if (!refWidens(boxed, to, reg)) return null
    return boxEmit(from)
  }
  if (to.k === 'prim') {
    if (mode === 'strict') return null
    const p = unboxed(from)
    if (!p) return null
    const wide = widenPrim(p, to)
    if (!wide) return null
    const un = unboxEmit(p)
    return (js) => wide(un(js))
  }
  return refWidens(from, to, reg) ? SAME : null
}

/** The type both branches of `?:` (or several values) can be read as. */
export function lub(a: Type, b: Type, reg: Registry): Type {
  if (a.k === 'null') return b
  if (b.k === 'null') return a
  if (refWidens(a, b, reg)) return b
  if (refWidens(b, a, reg)) return a
  // Otherwise the nearest class both extend, as in `catch (A | B e)`.
  if (a.k === 'class' && b.k === 'class') {
    for (let s: ClassType | null = a; s; s = s.cls.superclass ? (subst(s.cls.superclass, bindingsOf(s)) as ClassType) : null) {
      if (refWidens(b, s, reg)) return s
    }
  }
  return classType(reg.need('Object'))
}

/**
 * Works out type variables by matching a declared type against the type of an actual value.
 * Only variables in `open` are bound. The first binding wins unless a later one is wider.
 */
export function infer(formal: Type, actual: Type, open: Set<TVar>, out: Bindings, reg: Registry): void {
  if (actual.k === 'null' || actual.k === 'unknown' || actual.k === 'void') return
  switch (formal.k) {
    case 'tvar': {
      if (!open.has(formal)) return
      const value = actual.k === 'prim' ? reg.boxOf(actual) : actual.k === 'wild' ? upperBound(actual, classType(reg.need('Object'))) : actual
      const had = out.get(formal)
      if (!had) out.set(formal, value)
      else if (!refWidens(value, had, reg)) out.set(formal, lub(had, value, reg))
      return
    }
    case 'wild':
      if (formal.type) infer(formal.type, actual, open, out, reg)
      return
    case 'array':
      if (actual.k === 'array') infer(formal.elem, actual.elem, open, out, reg)
      return
    case 'class': {
      if (formal.args.length === 0) return
      let a: Type = actual
      if (a.k === 'prim') a = reg.boxOf(a)
      if (a.k === 'tvar' && a.bound) a = a.bound
      if (a.k !== 'class') return
      const view = asSuper(a, formal.cls)
      if (!view || view.args.length === 0) return
      formal.args.forEach((f, i) => {
        const arg = view.args[i]
        infer(f, arg.k === 'wild' ? (arg.type ?? UNKNOWN) : arg, open, out, reg)
      })
      return
    }
    default:
      return
  }
}

/** A short code for a parameter type, used to give overloaded methods different JavaScript names. */
export function erasureCode(t: Type): string {
  switch (t.k) {
    case 'prim':
      return t.name
    case 'array':
      return erasureCode(t.elem) + 'Arr'
    case 'class':
      return t.cls.name.replace(/\./g, '')
    case 'tvar':
      return t.bound ? erasureCode(t.bound) : 'Object'
    default:
      return 'Object'
  }
}
