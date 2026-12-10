// The compiler: declares the learner's classes, resolves names the way Java scopes them, and writes each
// class as a JavaScript class. Expressions, calls and statements live in expr.ts, calls.ts and stmt.ts.
import type { ClassDecl, CtorDecl, Expr, MethodDecl, Pos, TypeArgNode, TypeNode } from './ast.ts'
import { resolve, type Cand } from './calls.ts'
import { arrayInit, castConst, coerce, expr, isString, primOf, stringify, type Node } from './expr.ts'
import { CompileError } from './lexer.ts'
import { library } from './library.ts'
import { findField, findMethods, hierarchy, jsNameOf, signatureKey } from './members.ts'
import { parse } from './parser.ts'
import { copyDa, Scope, type ClassCtx, type Da, type FnCtx, type LocalVar, type NameRef, type Res, type Target } from './scope.ts'
import { block, mark, statements, switchExpression, unmark } from './stmt.ts'
import {
  arrayOf,
  asSuper,
  bindingsOf,
  boxEmit,
  classType,
  erasureCode,
  fieldSlot,
  infer,
  isSubclass,
  lub,
  PRIMS,
  Registry,
  sameType,
  subst,
  typeToString,
  UNKNOWN,
  upperBound,
  VOID,
  type Bindings,
  type ClassInfo,
  type ClassType,
  type ConstValue,
  type FieldInfo,
  type MethodInfo,
  type PrimType,
  type TVar,
  type Type,
} from './types.ts'

export interface CompiledMethod {
  name: string
  js: string
  params: string[]
  returns: string
  isStatic: boolean
}

export interface CompiledClass {
  /** The Java name, e.g. `Solution`. */
  name: string
  js: string
  methods: CompiledMethod[]
  /** The JavaScript name of the constructor that takes no arguments, or null. */
  noArgCtor: string | null
  /** True when the class has static setup that must run before first use. */
  needsInit: boolean
  isTopLevel: boolean
}

export interface MethodRange {
  name: string
  from: number
  to: number
}

export interface Compiled {
  /** The JavaScript for every class. It expects the runtime to be defined before it. */
  js: string
  /** The Java line each line of `js` came from. */
  lines: number[]
  classes: CompiledClass[]
  /** Where each method starts and ends in the Java source, to name the method in an error. */
  ranges: MethodRange[]
}

const NOT_HERE: Record<string, string> = {
  Scanner: 'Scanner is not available on this page. The judge calls your method with the test input, so there is nothing to read.',
  BufferedReader: 'BufferedReader is not available on this page. The judge calls your method with the test input, so there is nothing to read.',
  BigInteger: 'BigInteger is not supported on this page yet. Use long, or do the arithmetic digit by digit.',
  BigDecimal: 'BigDecimal is not supported on this page yet. Use double or long.',
  Thread: 'Threads are not supported on this page.',
}

const STATIC_RESERVED = new Set(['name', 'length', 'prototype', 'caller', 'arguments'])

function defaultJs(t: Type): string {
  if (t.k !== 'prim') return 'null'
  return t.name === 'boolean' ? 'false' : '0'
}

function constJs(v: ConstValue): string {
  if (typeof v === 'string') return JSON.stringify(v)
  // A long is a plain number while that is exact, and a BigInt beyond.
  if (typeof v === 'bigint') return v >= -9007199254740991n && v <= 9007199254740991n ? String(v) : `${v}n`
  if (typeof v === 'number' && Object.is(v, -0)) return '-0'
  return String(v)
}

/** True for an initializer that can only be a constant: no calls, no `new`, nothing with an effect. */
function constShaped(e: Expr): boolean {
  switch (e.kind) {
    case 'lit':
    case 'name':
      return true
    case 'field':
      return constShaped(e.target)
    case 'unary':
      return constShaped(e.operand)
    case 'binary':
      return constShaped(e.left) && constShaped(e.right)
    case 'cast':
      return constShaped(e.operand)
    case 'cond':
      return constShaped(e.test) && constShaped(e.then) && constShaped(e.else)
    default:
      return false
  }
}

/** How many single-letter edits turn one name into the other, counted only up to `limit`. */
function editDistance(a: string, b: string, limit: number): number {
  if (Math.abs(a.length - b.length) > limit) return limit + 1
  let prev = Array.from({ length: b.length + 1 }, (_, j) => j)
  for (let i = 1; i <= a.length; i++) {
    const row = [i]
    let best = i
    for (let j = 1; j <= b.length; j++) {
      // A swap of two neighbouring letters counts once, as the slip it is.
      const swapped = i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]
      const cost = a[i - 1] === b[j - 1] ? prev[j - 1] : Math.min(prev[j - 1], prev[j], row[j - 1]) + 1
      row.push(swapped ? Math.min(cost, prev[j - 1]) : cost)
      best = Math.min(best, row[j])
    }
    if (best > limit) return limit + 1
    prev = row
  }
  return prev[b.length]
}

/** The known name a misspelt one most likely stands for, or null when nothing is close. */
function nearestName(name: string, known: Iterable<string>): string | null {
  const lower = name.toLowerCase()
  // A one or two letter name is one slip away from every other short name, so only its capitals may differ.
  const limit = name.length <= 2 ? 0 : name.length <= 4 ? 1 : 2
  let best: string | null = null
  let bestScore = limit + 1
  for (const k of known) {
    if (k === name) continue
    // Only the capitals differ: the closest slip there is.
    const d = k.toLowerCase() === lower ? 0 : editDistance(name, k, limit)
    if (d < bestScore) {
      best = k
      bestScore = d
    }
  }
  return best
}

/** Method names from JavaScript and Python that Java spells another way, with the Java spelling. */
const HABITS: Record<string, { on: string; say: string }[]> = {
  has: [
    { on: 'Map', say: 'A Java Map asks with containsKey(key).' },
    { on: 'Collection', say: 'A Java collection asks with contains(value).' },
  ],
  includes: [
    { on: 'Collection', say: 'A Java collection asks with contains(value).' },
    { on: 'String', say: 'A Java String asks with contains(text).' },
  ],
  set: [{ on: 'Map', say: 'A Java Map stores with put(key, value).' }],
  delete: [
    { on: 'Map', say: 'A Java Map removes with remove(key).' },
    { on: 'Collection', say: 'A Java collection removes with remove(value).' },
  ],
  keys: [{ on: 'Map', say: "A Java Map gives its keys with keySet()." }],
  entries: [{ on: 'Map', say: 'A Java Map gives its pairs with entrySet().' }],
  push: [{ on: 'List', say: 'A Java List adds at the end with add(value).' }],
  append: [{ on: 'Collection', say: 'A Java collection adds with add(value).' }],
  length: [
    { on: 'Collection', say: 'A Java collection counts with size(). Only arrays and Strings have a length.' },
    { on: 'Map', say: 'A Java Map counts with size().' },
  ],
  size: [{ on: 'String', say: 'A Java String counts with length().' }],
  charCodeAt: [{ on: 'String', say: 'In Java, charAt(i) is already a number: use s.charAt(i).' }],
  substr: [{ on: 'String', say: 'A Java String cuts with substring(from, to).' }],
  slice: [
    { on: 'String', say: 'A Java String cuts with substring(from, to).' },
    { on: 'List', say: 'A Java List cuts with subList(from, to).' },
  ],
  startswith: [{ on: 'String', say: 'Java spells it startsWith, with a capital W.' }],
  endswith: [{ on: 'String', say: 'Java spells it endsWith, with a capital W.' }],
}

function otherLanguageHabit(name: string, types: ClassType[]): string | null {
  const rows = HABITS[name] ?? HABITS[name.toLowerCase()]
  if (!rows) return null
  const row = rows.find((r) => types.some((t) => t.cls.name === r.on))
  return row ? row.say : null
}

export class Compiler {
  reg = new Registry(library)
  objectT: ClassType
  stringT: ClassType
  cls!: ClassCtx
  fn!: FnCtx
  scope!: Scope
  /** Which variables are definitely assigned here. null when this point cannot be reached. */
  da: Da = new Set()
  /** True after a return, throw, break or continue, until the next reachable statement. */
  dead = false
  targets: Target[] = []
  pendingLabels: string[] = []

  private ids = 0
  private ctxOf = new Map<ClassInfo, ClassCtx>()
  private named: ClassInfo[] = []
  private anonymousText: string[] = []
  private ranges: MethodRange[] = []
  private ownStaticInit = new Set<ClassInfo>()
  private methodTvars = new Map<MethodDecl, Map<string, TVar>>()
  private extraTvars: Map<string, TVar>[] = []

  constructor() {
    this.objectT = classType(this.reg.need('Object'))
    this.stringT = classType(this.reg.need('String'))
  }

  // ---- small helpers used everywhere ----

  err(message: string, pos: Pos): never {
    throw new CompileError(message, pos.line, pos.col)
  }

  /**
   * javac's "cannot find symbol", with what was looked for and where. This page has only part of Java's
   * library, so a miss in a library class, or an unknown class, may be the page's gap and the message says so.
   */
  unknown(what: 'method' | 'variable' | 'class', name: string, where: ClassInfo | null, pos: Pos): never {
    const lines = ['cannot find symbol', `  symbol:   ${what} ${name}`]
    if (where && where.name !== '') lines.push(`  location: ${where.form} ${where.name}`)
    // javac stops at the three lines above. The line after them is this page's own help.
    const types = where ? hierarchy(classType(where, where.typeParams), this.reg) : []
    let habit = what === 'method' ? otherLanguageHabit(name, types) : null
    // The right name with the wrong brackets: list.size for a method, node.val() for a field.
    if (!habit && what === 'variable' && types.some((t) => t.cls.methods.has(name))) habit = `${name} is a method here. Write it with brackets: ${name}()`
    if (!habit && what === 'variable') habit = otherLanguageHabit(name, types)
    if (!habit && what === 'method' && types.some((t) => t.cls.fields.has(name))) habit = `${name} is a field here, not a method. Write it without brackets.`
    const meant = nearestName(name, this.namesLike(what, where))
    if (habit) lines.push(habit)
    else if (meant) lines.push(`Did you mean ${meant}?`)
    else if (what === 'class') lines.push(`This page has only part of Java's library. If ${name} is a class from it, it is missing here.`)
    else if (where?.library) lines.push(`This page has only part of Java's library. If ${where.name} has ${name} in Java, it is missing here.`)
    return this.err(lines.join('\n'), pos)
  }

  /** The names a misspelt one could have been meant as: classes, the methods of a class, or the variables in reach. */
  private namesLike(what: 'method' | 'variable' | 'class', where: ClassInfo | null): Set<string> {
    const names = new Set<string>()
    if (what === 'class') {
      for (const n of this.reg.names()) names.add(n)
      return names
    }
    if (where) {
      for (const t of hierarchy(classType(where, where.typeParams), this.reg)) {
        for (const n of what === 'method' ? t.cls.methods.keys() : t.cls.fields.keys()) names.add(n)
      }
    }
    if (what === 'variable' && where === this.cls.info) {
      for (let s: Scope | null = this.scope; s; s = s.parent) for (const n of s.vars.keys()) names.add(n)
      // A capital first letter reads as a class: Sytem.out for System.out.
      for (const n of this.reg.names()) names.add(n)
    }
    return names
  }

  newId(): number {
    return ++this.ids
  }

  /** A fresh temporary, declared at the top of the function being written. */
  newTemp(): string {
    const name = `$${++this.ids}`
    this.fn.temps.push(name)
    return name
  }

  typeNamed(name: string): ClassType {
    return classType(this.reg.need(name))
  }

  /** A wildcard read as the type its values have. */
  norm(t: Type): Type {
    return t.k === 'wild' ? upperBound(t, this.objectT) : t
  }

  /** The class type whose members a value of type `t` has. */
  classTypeOf(t: Type, pos: Pos): ClassType {
    switch (t.k) {
      case 'class':
        return t
      case 'tvar':
        return t.bound ? this.classTypeOf(t.bound, pos) : this.objectT
      case 'wild':
        return this.classTypeOf(upperBound(t, this.objectT), pos)
      case 'unknown':
        return this.objectT
      default:
        return this.err(`${typeToString(t)} cannot be dereferenced`, pos)
    }
  }

  pushScope(): void {
    this.scope = new Scope(this.scope, this.fn)
  }

  popScope(): void {
    this.scope = this.scope.parent as Scope
  }

  declareLocal(name: string, type: Type, pos: Pos, isFinal: boolean): LocalVar {
    // Java does not let a local hide another local of the same method, lambdas included.
    for (let s: Scope | null = this.scope; s && s.fn.cls === this.cls; s = s.parent) {
      if (s.vars.has(name)) this.err(`variable ${name} is already defined in method ${this.fn.label}`, pos)
    }
    const v: LocalVar = { name, type, js: `_${name}`, isFinal, writes: 0, captured: null, fn: this.fn }
    this.scope.vars.set(name, v)
    this.fn.declared.push(v)
    return v
  }

  assigned(v: LocalVar): void {
    if (this.da !== null) this.da.add(v)
  }

  takeLabels(): string[] {
    const labels = this.pendingLabels
    this.pendingLabels = []
    return labels
  }

  pushTarget(kind: Target['kind'], labels: string[] = kind === 'loop' ? this.takeLabels() : []): Target {
    const t: Target = { kind, labels, hasBreak: false, hasContinue: false, breakDa: undefined }
    this.targets.push(t)
    return t
  }

  popTarget(): void {
    this.targets.pop()
  }

  /** A condition: a boolean, or a Boolean that is unboxed. */
  cond(e: Expr): Res {
    const r = expr(this, e)
    const p = primOf(r)
    if (!p || (p.type as PrimType).name !== 'boolean') return this.err(`incompatible types: ${typeToString(r.type)} cannot be converted to boolean`, e.pos)
    return p === r ? r : { ...p, daT: r.daT, daF: r.daF }
  }

  switchExpression(e: Node<'switchExpr'>, expected: Type | null): Res {
    return switchExpression(this, e, expected)
  }

  // ---- types ----

  private typeVar(name: string): TVar | null {
    for (let i = this.extraTvars.length - 1; i >= 0; i--) {
      const v = this.extraTvars[i].get(name)
      if (v) return v
    }
    for (let f: FnCtx | null = this.fn ?? null; f; f = f.parent) {
      const v = f.tvars.get(name)
      if (v) return v
    }
    for (let c: ClassCtx | null = this.cls ?? null; c; c = c.outer) {
      const v = c.info.typeParams.find((p) => p.name === name)
      if (v) return v
    }
    return null
  }

  lookupClass(rawName: string, pos: Pos): ClassInfo {
    // `java.util.List` and `List` name the same class here.
    const name = rawName.replace(/^(?:[a-z_]\w*\.)+(?=[A-Z])/, '')
    const cls = this.reg.get(name)
    if (cls) return cls
    const reason = NOT_HERE[name]
    if (reason) return this.err(reason, pos)
    return this.unknown('class', rawName, null, pos)
  }

  resolveType(node: TypeNode | TypeArgNode): Type {
    switch (node.kind) {
      case 'prim':
        if (node.name === 'float') return this.err('float is not supported on this page. Use double.', node.pos)
        return PRIMS[node.name]
      case 'array':
        return arrayOf(this.resolveType(node.elem))
      case 'var':
        return this.err("'var' is not allowed here", node.pos)
      case 'wild':
        return { k: 'wild', bound: node.bound, type: node.type ? this.resolveType(node.type) : null }
      case 'named': {
        const tv = this.typeVar(node.name)
        if (tv) return tv
        const cls = this.lookupClass(node.name, node.pos)
        if (node.args === null) return classType(cls)
        if (cls.typeParams.length !== node.args.length) {
          this.err(cls.typeParams.length === 0 ? `type ${cls.name} does not take parameters` : `wrong number of type arguments; required ${cls.typeParams.length}`, node.pos)
        }
        const args = node.args.map((a) => {
          const t = this.resolveType(a)
          if (t.k === 'prim') this.err('unexpected type', a.pos)
          return t
        })
        return classType(cls, args)
      }
    }
  }

  // ---- names ----

  /** How the current code reads a local variable, capturing it when it belongs to an enclosing method. */
  private localJs(v: LocalVar, pos: Pos): string {
    if (v.fn === this.fn) return v.js
    if (v.fn.cls === this.cls) {
      // Read from inside a lambda: JavaScript closes over it directly.
      v.captured ??= { pos, by: 'lambda' }
      return v.js
    }
    // Read from inside an anonymous class: every class between here and the variable keeps a copy.
    v.captured ??= { pos, by: 'class' }
    const prop = `$c_${v.name}`
    for (let c: ClassCtx | null = this.cls; c && c !== v.fn.cls; c = c.outer) c.captures.set(v, prop)
    return `this.${prop}`
  }

  resolveName(name: string, pos: Pos): NameRef | null {
    let ctx: ClassCtx | null = this.cls
    let scope: Scope | null = this.scope
    while (ctx) {
      for (let s: Scope | null = scope; s && s.fn.cls === ctx; s = s.parent) {
        const v = s.vars.get(name)
        if (v) return { kind: 'local', v, js: this.localJs(v, pos) }
      }
      const f = findField(classType(ctx.info, ctx.info.typeParams), name, this.reg)
      if (f) return { kind: 'field', field: f.member, map: f.map, recv: f.member.isStatic ? null : this.instancePath(ctx) }
      // An anonymous class also sees the variables of the method it was created in.
      scope = ctx.outerScope
      ctx = ctx.outer
    }
    if (this.typeVar(name)) return null
    const cls = this.reg.get(name)
    return cls ? { kind: 'class', cls } : null
  }

  /** JavaScript for the instance of `target` that encloses the current code, or null in a static context. */
  instancePath(target: ClassCtx): string | null {
    if (this.fn.isStatic) return null
    let path = 'this'
    for (let c: ClassCtx | null = this.cls; c; c = c.outer) {
      if (c === target) return path
      if (c.info.isStatic) return null
      path += '.$outer'
    }
    return null
  }

  thisPath(qualifier: string | null, pos: Pos): string {
    const fail = (): never => this.err('non-static variable this cannot be referenced from a static context', pos)
    if (qualifier === null) return this.fn.isStatic ? fail() : 'this'
    for (let c: ClassCtx | null = this.cls; c; c = c.outer) {
      if (c.info.name === qualifier) return this.instancePath(c) ?? fail()
    }
    return this.err('not an enclosing class: ' + qualifier, pos)
  }

  thisType(qualifier: string | null, pos: Pos): ClassType {
    if (qualifier === null) return classType(this.cls.info, this.cls.info.typeParams)
    for (let c: ClassCtx | null = this.cls; c; c = c.outer) {
      if (c.info.name === qualifier) return classType(c.info, c.info.typeParams)
    }
    return this.err('not an enclosing class: ' + qualifier, pos)
  }

  superType(pos: Pos): ClassType {
    if (this.fn.isStatic) this.err('non-static variable super cannot be referenced from a static context', pos)
    return this.cls.info.superclass ?? this.objectT
  }

  /** JavaScript for the enclosing object a new instance of the inner class `cls` belongs to. */
  enclosingInstance(cls: ClassInfo, pos: Pos): string {
    const outer = cls.outer ? this.ctxOf.get(cls.outer) : undefined
    const path = outer ? this.instancePath(outer) : null
    if (path === null) return this.err('non-static variable this cannot be referenced from a static context', pos)
    return path
  }

  unqualifiedMethods(name: string): { cands: Cand[]; recv: string | null; owner: string } | null {
    for (let c: ClassCtx | null = this.cls; c; c = c.outer) {
      const found = findMethods(classType(c.info, c.info.typeParams), name, this.reg)
      if (found.length > 0) return { cands: found.map((f) => ({ m: f.member, map: f.map })), recv: this.instancePath(c), owner: c.info.name }
    }
    return null
  }

  checkPrivate(owner: ClassInfo, isPrivate: boolean, name: string, pos: Pos): void {
    if (!isPrivate || owner.library) return
    const top = (c: ClassInfo): ClassInfo => (c.outer ? top(c.outer) : c)
    if (top(owner) !== top(this.cls.info)) this.err(`${name} has private access in ${owner.name}`, pos)
  }

  /** True when the class has static fields or blocks that must run before it is first used. */
  needsInit(cls: ClassInfo): boolean {
    if (cls.library) return false
    if (this.ownStaticInit.has(cls)) return true
    return cls.superclass !== null && this.needsInit(cls.superclass.cls)
  }

  /** Wraps a use of a class so that its static setup has run, as Java initializes a class on first use. */
  withInit(owner: ClassInfo, js: string): string {
    if (!this.needsInit(owner)) return js
    // Code of the class itself, or of a subclass, only runs once the class is set up.
    if (isSubclass(this.cls.info, owner)) return js
    return `(${owner.js}.$c(), ${js})`
  }

  // ---- functions ----

  private makeFn(kind: FnCtx['kind'], isStatic: boolean, more: Partial<FnCtx> = {}): FnCtx {
    return { kind, cls: this.cls, isStatic, isInit: false, isCtor: false, ret: VOID, returned: [], temps: [], parent: null, label: '', declared: [], tvars: new Map(), ...more }
  }

  /** Runs `body` as the inside of a new function, then puts the surrounding state back. */
  private enter<T>(fn: FnCtx, body: () => T): T {
    const saved = { fn: this.fn, scope: this.scope, da: this.da, dead: this.dead, targets: this.targets, labels: this.pendingLabels }
    this.fn = fn
    this.scope = new Scope(null, fn)
    this.da = new Set()
    this.dead = false
    this.targets = []
    this.pendingLabels = []
    try {
      return body()
    } finally {
      this.fn = saved.fn
      this.scope = saved.scope
      this.da = saved.da
      this.dead = saved.dead
      this.targets = saved.targets
      this.pendingLabels = saved.labels
    }
  }

  private declareParams(params: { name: string; type: Type; pos: Pos }[]): string[] {
    return params.map((p) => {
      const v = this.declareLocal(p.name, p.type, p.pos, false)
      v.writes = 1
      this.assigned(v)
      return v.js
    })
  }

  private checkCaptures(fn: FnCtx): void {
    for (const v of fn.declared) {
      if (v.captured && v.writes > 1) {
        this.err(`local variables referenced from ${v.captured.by === 'lambda' ? 'a lambda expression' : 'an inner class'} must be final or effectively final`, v.captured.pos)
      }
    }
  }

  /** Compiles a lambda's body. `ret` is null when the result type is still to be worked out from the body. */
  lambdaBody(e: Node<'lambda'>, paramTypes: Type[], ret: Type | null): { js: string; type: Type | null } {
    const saved = { fn: this.fn, scope: this.scope, da: this.da, dead: this.dead, targets: this.targets, labels: this.pendingLabels }
    const fn = this.makeFn('lambda', saved.fn.isStatic, { ret, parent: saved.fn, label: saved.fn.label, tvars: saved.fn.tvars })
    this.fn = fn
    this.scope = new Scope(saved.scope, fn)
    this.da = copyDa(saved.da)
    this.dead = false
    this.targets = []
    this.pendingLabels = []
    try {
      const params = this.declareParams(e.params.map((p, i) => ({ name: p.name, type: paramTypes[i], pos: p.pos }))).join(', ')
      let js: string
      let type: Type | null = null
      if (e.body.kind === 'block') {
        const text = block(this, e.body)
        if (ret === null) type = fn.returned.length > 0 ? fn.returned.slice(1).reduce((a, b) => lub(a, b, this.reg), fn.returned[0]) : VOID
        else if (ret.k !== 'void' && !this.dead) this.err('missing return statement', e.body.end)
        const temps = fn.temps.length > 0 ? `\nlet ${fn.temps.join(', ')};` : ''
        js = `(${params}) => {${temps}${text === '' ? '' : `\n${text}`}\n}`
      } else {
        const r = expr(this, e.body, ret !== null && ret.k !== 'void' ? ret : null)
        let value: string
        if (ret === null) {
          // The result type is open: hand back the boxed form, which any reference type can hold.
          if (r.type.k === 'prim') {
            type = this.reg.boxOf(r.type)
            value = boxEmit(r.type)(r.js)
          } else {
            type = r.type
            value = r.js
          }
        } else if (ret.k === 'void') {
          value = r.js
        } else {
          if (r.type.k === 'void') this.err('incompatible types: bad return type in lambda expression', e.body.pos)
          value = coerce(this, r, ret, e.body.pos)
        }
        js = fn.temps.length > 0 ? `(${params}) => { let ${fn.temps.join(', ')}; return ${value}; }` : `(${params}) => (${value})`
      }
      this.checkCaptures(fn)
      return { js, type }
    } finally {
      this.fn = saved.fn
      this.scope = saved.scope
      this.da = saved.da
      this.dead = saved.dead
      this.targets = saved.targets
      this.pendingLabels = saved.labels
    }
  }

  // ---- declarations ----

  private declareAll(classes: ClassDecl[]): void {
    const shell = (d: ClassDecl, outer: ClassCtx | null): void => {
      if (this.reg.own().some((c) => c.name === d.name)) this.err(`duplicate class: ${d.name}`, d.pos)
      const info: ClassInfo = {
        name: d.name,
        js: outer ? `${outer.info.js}$${d.name}` : `C$${d.name}`,
        form: d.form === 'interface' ? 'interface' : 'class',
        typeParams: d.typeParams.map((p) => ({ k: 'tvar', name: p.name, bound: null })),
        superclass: null,
        interfaces: [],
        fields: new Map(),
        methods: new Map(),
        ctors: [],
        library: false,
        isAbstract: d.isAbstract,
        protocol: true,
        outer: outer ? outer.info : null,
        isStatic: d.isStatic,
        decl: d,
        isRecord: d.form === 'record',
      }
      this.reg.add(info)
      if (outer) this.reg.alias(`${outer.info.name}.${d.name}`, info)
      const ctx: ClassCtx = { info, outer, outerScope: null, captures: new Map() }
      this.ctxOf.set(info, ctx)
      this.named.push(info)
      for (const m of d.members) if (m.kind === 'class') shell(m.decl, ctx)
    }
    for (const d of classes) shell(d, null)
    for (const info of this.named) this.declareHeader(this.ctxOf.get(info) as ClassCtx)
    for (const info of this.named) {
      for (let s = info.superclass; s; s = s.cls.superclass) if (s.cls === info) this.err(`cyclic inheritance involving ${info.name}`, (info.decl as ClassDecl).pos)
    }
    for (const info of this.named) this.declareMembers(this.ctxOf.get(info) as ClassCtx)
    for (const info of this.ordered()) {
      // A field that hides an inherited one gets a slot of its own, so both values exist as in Java.
      for (const f of info.fields.values()) {
        for (let s = info.superclass; s && !s.cls.library; s = s.cls.superclass) {
          if (s.cls.fields.has(f.name)) f.slot = `${f.name}$${info.js}`
        }
      }
    }
    this.assignNames(this.ordered())
    this.computeConstants()
    for (const info of this.named) {
      this.checkAbstract(info)
      const d = info.decl as ClassDecl
      const own = d.members.some((m) => (m.kind === 'init' && m.isStatic) || (m.kind === 'field' && m.isStatic && m.decls.some((x) => x.init !== null && (info.fields.get(x.name) as FieldInfo).constant === undefined)))
      if (own) this.ownStaticInit.add(info)
    }
  }

  private declareHeader(ctx: ClassCtx): void {
    const info = ctx.info
    const d = info.decl as ClassDecl
    this.cls = ctx
    d.typeParams.forEach((p, i) => {
      if (p.bound) info.typeParams[i].bound = this.resolveType(p.bound)
    })
    if (d.superclass) {
      const t = this.resolveType(d.superclass)
      if (t.k !== 'class' || t.cls.form === 'interface') return this.err('no interface expected here', d.superclass.pos)
      if (t.cls.library && !t.cls.protocol) this.err(`extending ${t.cls.name} is not supported on this page. Keep one as a field instead.`, d.superclass.pos)
      info.superclass = t
    } else if (info.form === 'class') {
      info.superclass = this.objectT
    }
    info.interfaces = d.interfaces.map((node) => {
      const t = this.resolveType(node)
      if (t.k !== 'class' || t.cls.form !== 'interface') return this.err('interface expected here', node.pos)
      this.checkImplementable(t.cls, node.pos)
      return t
    })
  }

  /** A learner's class may implement its own interfaces and the library's small ones, not the collection types. */
  private checkImplementable(cls: ClassInfo, pos: Pos): void {
    if (!cls.library) return
    const ok = cls.js === '' && !['CharSequence', 'Collector', 'ListIterator'].includes(cls.name) && !isSubclass(cls, this.reg.need('Collection')) && !isSubclass(cls, this.reg.need('Map'))
    if (!ok) this.err(`implementing ${cls.name} is not supported on this page`, pos)
  }

  private declareMembers(ctx: ClassCtx): void {
    const info = ctx.info
    const d = info.decl as ClassDecl
    this.cls = ctx
    const addMethod = (m: MethodInfo, pos: Pos): void => {
      const list = info.methods.get(m.name)
      if (list) {
        const key = signatureKey(m)
        if (list.some((x) => signatureKey(x) === key)) this.err(`method ${m.name}(${m.params.map(typeToString).join(',')}) is already defined in class ${info.name}`, pos)
        list.push(m)
      } else {
        info.methods.set(m.name, [m])
      }
    }
    const paramTypes = (params: MethodDecl['params']): { types: Type[]; varargs: boolean } => {
      const types = params.map((p) => (p.varargs ? arrayOf(this.resolveType(p.type)) : this.resolveType(p.type)))
      return { types, varargs: params.length > 0 && params[params.length - 1].varargs }
    }
    if (info.isRecord) {
      for (const comp of d.components) {
        info.fields.set(comp.name, { name: comp.name, owner: info, type: this.resolveType(comp.type), isStatic: false, isFinal: true, isPrivate: true, js: null })
      }
    }
    for (const m of d.members) {
      if (m.kind === 'field') {
        for (const fd of m.decls) {
          if (info.fields.has(fd.name)) this.err(`variable ${fd.name} is already defined in class ${info.name}`, fd.pos)
          let type = this.resolveType(m.type)
          for (let i = 0; i < fd.dims; i++) type = arrayOf(type)
          info.fields.set(fd.name, { name: fd.name, owner: info, type, isStatic: m.isStatic, isFinal: m.isFinal, isPrivate: m.isPrivate, js: null })
        }
      } else if (m.kind === 'method') {
        const tvars = new Map<string, TVar>()
        const typeParams: TVar[] = m.typeParams.map((p) => {
          const v: TVar = { k: 'tvar', name: p.name, bound: null }
          tvars.set(p.name, v)
          return v
        })
        this.methodTvars.set(m, tvars)
        this.extraTvars.push(tvars)
        m.typeParams.forEach((p, i) => {
          if (p.bound) typeParams[i].bound = this.resolveType(p.bound)
        })
        const { types, varargs } = paramTypes(m.params)
        const ret = m.ret ? this.resolveType(m.ret) : VOID
        this.extraTvars.pop()
        const isAbstract = m.isAbstract || (info.form === 'interface' && m.body === null)
        if (m.body === null && !isAbstract) this.err('missing method body, or declare abstract', m.pos)
        if (m.body !== null && m.isAbstract) this.err('abstract methods cannot have a body', m.pos)
        addMethod({ name: m.name, owner: info, typeParams, params: types, varargs, ret, isStatic: m.isStatic, isAbstract, isPrivate: m.isPrivate, js: { kind: 'method', name: m.name }, decl: m }, m.pos)
      } else if (m.kind === 'ctor') {
        if (info.form === 'interface') this.err('interfaces cannot have constructors', m.pos)
        const { types, varargs } = paramTypes(m.params)
        info.ctors.push({ name: '<init>', owner: info, typeParams: [], params: types, varargs, ret: VOID, isStatic: false, isAbstract: false, isPrivate: false, js: { kind: 'method', name: `$i${info.ctors.length}` }, decl: m })
      }
    }
    const implicit = (params: Type[]): void => {
      info.ctors.push({ name: '<init>', owner: info, typeParams: [], params, varargs: false, ret: VOID, isStatic: false, isAbstract: false, isPrivate: false, js: { kind: 'method', name: `$i${info.ctors.length}` }, decl: null })
    }
    if (info.isRecord) {
      const comps = d.components.map((c) => (info.fields.get(c.name) as FieldInfo).type)
      const declared = info.ctors.some((c) => c.params.length === comps.length && c.params.every((p, i) => sameType(p, comps[i])))
      if (!declared) implicit(comps)
      d.components.forEach((comp, i) => {
        const has = (info.methods.get(comp.name) ?? []).some((x) => x.params.length === 0)
        if (!has) addMethod({ name: comp.name, owner: info, typeParams: [], params: [], varargs: false, ret: comps[i], isStatic: false, isAbstract: false, isPrivate: false, js: { kind: 'method', name: comp.name }, decl: null }, comp.pos)
      })
    } else if (info.form === 'class' && info.ctors.length === 0) {
      implicit([])
    }
  }

  /** The learner's classes with every superclass before its subclasses. */
  private ordered(): ClassInfo[] {
    const out: ClassInfo[] = []
    const seen = new Set<ClassInfo>()
    const visit = (c: ClassInfo): void => {
      if (seen.has(c) || c.library) return
      seen.add(c)
      if (c.superclass) visit(c.superclass.cls)
      for (const i of c.interfaces) visit(i.cls)
      out.push(c)
    }
    for (const c of this.named) visit(c)
    return out
  }

  /**
   * Gives every method its JavaScript name. A method that overrides one keeps that one's name, so calls
   * through the supertype reach it; overloads get the parameter types added, since JavaScript has none.
   */
  private assignNames(classes: ClassInfo[]): void {
    for (const info of classes) {
      const supers = hierarchy(classType(info, info.typeParams), this.reg).slice(1)
      for (const [name, list] of info.methods) {
        const inherited: MethodInfo[] = []
        for (const s of supers) if (!s.cls.library) inherited.push(...(s.cls.methods.get(name) ?? []))
        for (const m of list) {
          if (m.decl === null) continue
          let js: string | null = null
          for (const s of supers) {
            for (const sm of s.cls.methods.get(name) ?? []) {
              if (sm.params.length !== m.params.length || sm.isStatic !== m.isStatic) continue
              if (s.cls.library || signatureKey(sm) === signatureKey(m)) {
                js = jsNameOf(sm)
                break
              }
            }
            if (js !== null) break
          }
          if (js === null) {
            const key = signatureKey(m)
            const others = list.length - 1 + inherited.filter((x) => signatureKey(x) !== key).length
            js = others > 0 ? `${name}$${m.params.map(erasureCode).join('_')}` : name
            if (js === 'constructor' || (m.isStatic && STATIC_RESERVED.has(js))) js += '$'
          }
          m.js = { kind: 'method', name: js }
        }
      }
    }
  }

  private computeConstants(): void {
    // Twice, so a constant may be built from one declared further down.
    for (let round = 0; round < 2; round++) {
      for (const info of this.named) {
        const d = info.decl as ClassDecl
        this.cls = this.ctxOf.get(info) as ClassCtx
        for (const m of d.members) {
          if (m.kind !== 'field' || !m.isFinal) continue
          for (const fd of m.decls) {
            const field = info.fields.get(fd.name) as FieldInfo
            const init = fd.init
            if (field.constant !== undefined || init === null || !constShaped(init)) continue
            if (field.type.k !== 'prim' && !isString(field.type)) continue
            try {
              const value = this.enter(this.makeFn('init', field.isStatic, { isInit: true }), (): ConstValue | undefined => {
                const r = expr(this, init, field.type)
                if (r.constant === undefined) return undefined
                coerce(this, r, field.type, init.pos)
                if (field.type.k === 'prim' && r.type.k === 'prim') return castConst(r.constant, r.type, field.type)
                return typeof r.constant === 'string' ? r.constant : undefined
              })
              if (value !== undefined) field.constant = value
            } catch (e) {
              // Not a constant after all. The real compile of the initializer reports any error in it.
              if (!(e instanceof CompileError)) throw e
            }
          }
        }
      }
    }
  }

  /** A class that is not abstract must implement every abstract method it inherits. */
  private checkAbstract(info: ClassInfo): void {
    if (info.isAbstract || info.form !== 'class') return
    const all: { m: MethodInfo; map: Bindings }[] = []
    for (const t of hierarchy(classType(info, info.typeParams), this.reg)) {
      const map = bindingsOf(t)
      for (const list of t.cls.methods.values()) for (const m of list) all.push({ m, map })
    }
    for (const a of all) {
      if (!a.m.isAbstract || a.m.isStatic) continue
      const params = a.m.params.map((p) => subst(p, a.map))
      const done = all.some((b) => !b.m.isAbstract && b.m.name === a.m.name && b.m.params.length === params.length && b.m.params.every((p, i) => sameType(subst(p, b.map), params[i])))
      if (!done) {
        const pos = info.decl ? info.decl.pos : { line: 1, col: 1 }
        this.err(`${info.name === '' ? '<anonymous class>' : info.name} is not abstract and does not override abstract method ${a.m.name}(${a.m.params.map(typeToString).join(',')}) in ${a.m.owner.name}`, pos)
      }
    }
  }

  // ---- writing classes ----

  private javaName(info: ClassInfo): string {
    return info.outer ? `${this.javaName(info.outer)}$${info.name === '' ? info.js.slice(info.js.lastIndexOf('$') + 1) : info.name}` : info.name
  }

  private emitMethod(m: MethodInfo): string {
    const d = m.decl as MethodDecl
    const body = d.body
    if (body === null) return ''
    const label = `${m.name}(${m.params.map(typeToString).join(',')})`
    const fn = this.makeFn('method', m.isStatic, { ret: m.ret, label, tvars: this.methodTvars.get(d) ?? new Map() })
    this.ranges.push({ name: m.name, from: d.pos.line, to: body.end.line })
    return this.enter(fn, () => {
      const params = this.declareParams(d.params.map((p, i) => ({ name: p.name, type: m.params[i], pos: p.pos })))
      const text = statements(this, body.body)
      if (m.ret.k !== 'void' && !this.dead) this.err('missing return statement', body.end)
      this.checkCaptures(fn)
      const parts = [mark(d.pos.line, `${m.isStatic ? 'static ' : ''}${jsNameOf(m)}(${params.join(', ')}) {`)]
      if (fn.temps.length > 0) parts.push(`let ${fn.temps.join(', ')};`)
      if (text !== '') parts.push(text)
      parts.push('}')
      return parts.join('\n')
    })
  }

  private emitCtor(m: MethodInfo, fieldInit: string): string {
    const info = this.cls.info
    const d = m.decl as CtorDecl | null
    const name = jsNameOf(m)
    const superT = info.superclass ?? this.objectT
    const superCall = (args: Expr[], pos: Pos): string => {
      if (superT.cls === this.objectT.cls && args.length === 0) return ''
      const cands = superT.cls.ctors.map((x) => ({ m: x, map: bindingsOf(superT) }))
      const r = resolve(this, { name: superT.cls.name, what: 'constructor', owner: superT.cls.name, cands, args, expected: null, pos })
      return `super.${jsNameOf(r.m)}(${r.args.join(', ')});`
    }
    const declPos = (info.decl as ClassDecl).pos
    if (d === null) {
      if (info.isRecord) {
        const comps = (info.decl as ClassDecl).components.map((c) => c.name)
        const slot = (c: string): string => fieldSlot(info.fields.get(c) as FieldInfo)
        return `${name}(${comps.map((c) => `_${c}`).join(', ')}) { ${comps.map((c) => `this.$${slot(c)} = _${c};`).join(' ')} return this; }`
      }
      const pre = this.enter(this.makeFn('method', false, { isCtor: true, isInit: true, label: info.name }), () => superCall([], declPos))
      return `${name}() { ${pre} ${fieldInit} return this; }`
    }
    const label = `${info.name}(${m.params.map(typeToString).join(',')})`
    const fn = this.makeFn('method', false, { isCtor: true, isInit: true, label })
    this.ranges.push({ name: '<init>', from: d.pos.line, to: d.body.end.line })
    return this.enter(fn, () => {
      const params = this.declareParams(d.params.map((p, i) => ({ name: p.name, type: m.params[i], pos: p.pos })))
      const first = d.body.body[0]
      let rest = d.body.body
      let pre: string
      if (first !== undefined && first.kind === 'ctorCall') {
        rest = rest.slice(1)
        if (first.isSuper) {
          pre = `${superCall(first.args, first.pos)} ${fieldInit}`.trim()
        } else {
          // `this(...)`: the other constructor runs the field initializers.
          const cands = info.ctors.map((x) => ({ m: x, map: new Map() as Bindings }))
          const r = resolve(this, { name: info.name, what: 'constructor', owner: info.name, cands, args: first.args, expected: null, pos: first.pos })
          // Called on this class directly: a subclass has constructors under the same names.
          pre = `${info.js}.prototype.${jsNameOf(r.m)}.call(${['this', ...r.args].join(', ')});`
        }
        if (pre !== '') pre = mark(first.pos.line, pre)
      } else {
        pre = `${superCall([], d.pos)} ${fieldInit}`.trim()
      }
      const text = statements(this, rest)
      this.checkCaptures(fn)
      const parts = [mark(d.pos.line, `${name}(${params.join(', ')}) {`)]
      if (fn.temps.length > 0) parts.push(`let ${fn.temps.join(', ')};`)
      if (pre !== '') parts.push(pre)
      if (text !== '') parts.push(text)
      parts.push('return this;', '}')
      return parts.join('\n')
    })
  }

  /** The members Java writes for a record: accessors, equals, hashCode and toString. */
  private recordMembers(info: ClassInfo): string[] {
    const d = info.decl as ClassDecl
    const comps = d.components.map((c) => {
      const f = info.fields.get(c.name) as FieldInfo
      return { name: c.name, slot: fieldSlot(f), type: f.type }
    })
    const declared = (name: string, arity: number): boolean => (info.methods.get(name) ?? []).some((m) => m.decl !== null && m.params.length === arity)
    const out: string[] = []
    for (const c of comps) if (!declared(c.name, 0)) out.push(`${c.name}() { return this.$${c.slot}; }`)
    if (!declared('equals', 1)) {
      const tests = comps.map((c) => (c.type.k === 'prim' ? `this.$${c.slot} === _o.$${c.slot}` : `$eq(this.$${c.slot}, _o.$${c.slot})`))
      out.push(`equals(_o) { return ${[`_o instanceof ${info.js}`, ...tests].join(' && ')}; }`)
    }
    if (!declared('hashCode', 0)) {
      const hash = (c: { slot: string; type: Type }): string => {
        const v = `this.$${c.slot}`
        if (c.type.k !== 'prim') return `$hash(${v})`
        if (c.type.name === 'boolean') return `(${v} ? 1231 : 1237)`
        if (c.type.name === 'long') return `$lhash(${v})`
        return c.type.name === 'double' ? `$Double.hash(${v})` : v
      }
      out.push(`hashCode() { let h = 0; ${comps.map((c) => `h = (Math.imul(h, 31) + ${hash(c)}) | 0;`).join(' ')} return h; }`)
    }
    if (!declared('toString', 0)) {
      const pieces = [JSON.stringify(`${info.name}[`)]
      comps.forEach((c, i) => {
        pieces.push(JSON.stringify(`${i > 0 ? ', ' : ''}${c.name}=`), stringify(this, { js: `this.$${c.slot}`, type: c.type }, d.pos))
      })
      pieces.push('"]"')
      out.push(`toString() { return ${pieces.join(' + ')}; }`)
    }
    return out
  }

  private emitClass(ctx: ClassCtx, anonymousSuperCtor: string | null = null): string {
    const info = ctx.info
    const d = info.decl as ClassDecl
    const savedCls = this.cls
    this.cls = ctx
    try {
      const js = info.js
      const instFn = this.makeFn('init', false, { isInit: true, label: info.name })
      const statFn = this.makeFn('init', true, { isInit: true, label: info.name })
      const instInit: string[] = []
      const statInit: string[] = []
      for (const m of d.members) {
        if (m.kind === 'field') {
          for (const fd of m.decls) {
            const init = fd.init
            if (init === null) continue
            const field = info.fields.get(fd.name) as FieldInfo
            if (field.isStatic && field.constant !== undefined) continue
            const value = this.enter(field.isStatic ? statFn : instFn, () => {
              const r = init.kind === 'arrayInit' ? arrayInit(this, init, field.type) : expr(this, init, field.type)
              return coerce(this, r, field.type, init.pos)
            })
            const target = field.isStatic ? `${js}.$${fieldSlot(field)}` : `this.$${fieldSlot(field)}`
            ;(field.isStatic ? statInit : instInit).push(mark(fd.pos.line, `${target} = ${value};`))
            // The JVM names the code of initializers <init> and <clinit>, and a stack trace shows those names.
            this.ranges.push({ name: field.isStatic ? '<clinit>' : '<init>', from: fd.pos.line, to: init.pos.line })
          }
        } else if (m.kind === 'init') {
          const text = this.enter(m.isStatic ? statFn : instFn, () => block(this, m.body))
          if (text !== '') (m.isStatic ? statInit : instInit).push(text)
          this.ranges.push({ name: m.isStatic ? '<clinit>' : '<init>', from: m.body.pos.line, to: m.body.end.line })
        }
      }
      const fieldInit = instInit.length > 0 ? `this.$f${js}();` : ''

      const methods: string[] = []
      for (const m of d.members) {
        if (m.kind !== 'method') continue
        const found = (info.methods.get(m.name) ?? []).find((x) => x.decl === m)
        if (found) {
          const text = this.emitMethod(found)
          if (text !== '') methods.push(text)
        }
      }
      if (info.isRecord) methods.push(...this.recordMembers(info))

      const ctors: string[] = []
      if (anonymousSuperCtor !== null) {
        const up = anonymousSuperCtor === '' ? '' : `super.${anonymousSuperCtor}(...$a); `
        ctors.push(`$i0(...$a) { ${up}${fieldInit} return this; }`)
      } else if (info.form === 'class') {
        for (const m of info.ctors) ctors.push(this.emitCtor(m, fieldInit))
      }

      // The JavaScript constructor only gives every field its Java default. The Java constructors are the $iN methods.
      const superInfo = info.superclass ? info.superclass.cls : null
      const superIsInner = superInfo !== null && !superInfo.library && !superInfo.isStatic
      const params: string[] = []
      const body: string[] = [`super(${superIsInner ? (info.isStatic ? 'null' : '$outer') : ''});`]
      if (!info.isStatic) {
        params.push('$outer')
        body.push('this.$outer = $outer;')
      }
      for (const prop of ctx.captures.values()) {
        params.push(prop)
        body.push(`this.${prop} = ${prop};`)
      }
      for (const f of info.fields.values()) if (!f.isStatic) body.push(`this.$${fieldSlot(f)} = ${defaultJs(f.type)};`)

      const out: string[] = [mark(d.pos.line, `class ${js} extends ${superInfo ? superInfo.js : '$Object'} {`)]
      out.push(`constructor(${params.join(', ')}) { ${body.join(' ')} }`)
      if (instInit.length > 0) {
        out.push(`$f${js}() {${instFn.temps.length > 0 ? ` let ${instFn.temps.join(', ')};` : ''}`, ...instInit, '}')
      }
      out.push(...ctors, ...methods)
      if (this.needsInit(info)) {
        const lines = [`static $c() {`, `if (${js}.$s) return;`, `${js}.$s = true;`]
        if (superInfo && this.needsInit(superInfo)) lines.push(`${superInfo.js}.$c();`)
        if (statFn.temps.length > 0) lines.push(`let ${statFn.temps.join(', ')};`)
        out.push(...lines, ...statInit, '}')
      }
      out.push('}')
      const interfaces = hierarchy(classType(info, info.typeParams), this.reg).filter((t) => t.cls.form === 'interface').map((t) => t.cls.name)
      out.push(`${js}.$jn = ${JSON.stringify(this.javaName(info))}; ${js}.$ifs = ${JSON.stringify(interfaces)};`)
      for (const f of info.fields.values()) {
        if (f.isStatic) out.push(`${js}.$${fieldSlot(f)} = ${f.constant !== undefined ? constJs(f.constant) : defaultJs(f.type)};`)
      }
      return out.join('\n')
    } finally {
      this.cls = savedCls
    }
  }

  /** `new Type(args) { ... }`: a class written where it is used, which may read the method's variables. */
  anonymous(e: Node<'new'>, expected: Type | null): Res {
    const decl = e.body as ClassDecl
    if (e.type.kind !== 'named') return this.err('illegal start of expression', e.pos)
    const base = this.lookupClass(e.type.name, e.type.pos)
    let baseType: ClassType
    if (e.type.args) {
      baseType = this.resolveType(e.type) as ClassType
    } else if (e.type.diamond && base.typeParams.length > 0) {
      const seed: Bindings = new Map()
      const self = classType(base, base.typeParams)
      if (expected && expected.k === 'class') {
        const view = asSuper(self, expected.cls)
        if (view) infer(view, expected, new Set(base.typeParams), seed, this.reg)
      }
      baseType = classType(base, base.typeParams.map((p) => seed.get(p) ?? UNKNOWN))
    } else {
      baseType = classType(base)
    }
    const isInterface = base.form === 'interface'
    if (isInterface) this.checkImplementable(base, e.type.pos)
    else if (base.library && !base.protocol) this.err(`extending ${base.name} is not supported on this page`, e.type.pos)
    if (isInterface && e.args.length > 0) this.err('anonymous class implements interface; cannot have arguments', e.pos)

    // The arguments belong to the surrounding code, so they are compiled before the class body.
    let superCtor = ''
    let superArgs: string[] = []
    if (!isInterface) {
      const cands = base.ctors.map((m) => ({ m, map: bindingsOf(baseType) }))
      const r = resolve(this, { name: base.name, what: 'constructor', owner: base.name, cands, args: e.args, expected: null, pos: e.pos })
      superArgs = r.args
      superCtor = base === this.objectT.cls ? '' : jsNameOf(r.m)
    }
    const info: ClassInfo = {
      name: '',
      js: `${this.cls.info.js}$${this.newId()}`,
      form: 'class',
      typeParams: [],
      superclass: isInterface ? this.objectT : baseType,
      interfaces: isInterface ? [baseType] : [],
      fields: new Map(),
      methods: new Map(),
      ctors: [],
      library: false,
      isAbstract: false,
      protocol: true,
      outer: this.cls.info,
      isStatic: this.fn.isStatic,
      decl,
      isRecord: false,
    }
    const ctx: ClassCtx = { info, outer: this.cls, outerScope: this.scope, captures: new Map() }
    const savedCls = this.cls
    this.declareMembers(ctx)
    this.cls = savedCls
    this.assignNames([info])
    this.checkAbstract(info)
    this.anonymousText.push(this.emitClass(ctx, superCtor))
    // Each captured variable is copied into the new object when it is created.
    const args = [...ctx.captures.keys()].map((v) => this.localJs(v, e.pos))
    if (!info.isStatic) args.unshift('this')
    return { js: `new ${info.js}(${args.join(', ')}).$i0(${superArgs.join(', ')})`, type: baseType }
  }

  // ---- the whole file ----

  run(source: string): Compiled {
    const unit = parse(source)
    if (unit.classes.length === 0) this.err('class, interface, enum, or record expected', { line: 1, col: 1 })
    this.declareAll(unit.classes)
    const texts = this.ordered().map((info) => this.emitClass(this.ctxOf.get(info) as ClassCtx))
    const { lines, map } = unmark([...texts, ...this.anonymousText].join('\n'))
    const classes: CompiledClass[] = this.named.map((info) => {
      const methods: CompiledMethod[] = []
      for (const list of info.methods.values()) {
        for (const m of list) {
          methods.push({ name: m.name, js: jsNameOf(m), params: m.params.map(typeToString), returns: typeToString(m.ret), isStatic: m.isStatic })
        }
      }
      const noArg = info.isAbstract ? undefined : info.ctors.find((x) => x.params.length === 0)
      return { name: info.name, js: info.js, methods, noArgCtor: noArg ? jsNameOf(noArg) : null, needsInit: this.needsInit(info), isTopLevel: info.outer === null }
    })
    return { js: lines.join('\n'), lines: map, classes, ranges: this.ranges }
  }
}

/** Compiles Java source to JavaScript. Throws a CompileError with a line and column when the source is not valid. */
export function compile(source: string): Compiled {
  return new Compiler().run(source)
}
