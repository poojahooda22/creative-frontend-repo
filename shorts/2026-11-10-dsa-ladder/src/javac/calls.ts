// Method calls, object creation, lambdas and method references: choosing the overload Java would choose,
// working out type arguments, and converting each argument to its parameter's type.
import type { Expr, LambdaParam, Pos, TypeNode } from './ast.ts'
import type { Compiler } from './compile.ts'
import { arrayLiteral, coerce, expr, exprOrClass, stringify, type Node } from './expr.ts'
import { STRINGIFY } from './library.ts'
import { findMethods, jsNameOf, samOf } from './members.ts'
import type { Res } from './scope.ts'
import {
  asSuper,
  bindingsOf,
  classType,
  convert,
  infer,
  sameType,
  subst,
  typeToString,
  UNKNOWN,
  VOID,
  type ArrayType,
  type Bindings,
  type ClassInfo,
  type ClassType,
  type MethodInfo,
  type TVar,
  type Type,
} from './types.ts'

export interface Cand {
  m: MethodInfo
  /** Type arguments of the class the method is called on. */
  map: Bindings
}

interface Request {
  name: string
  what: 'method' | 'constructor'
  owner: string
  cands: Cand[]
  args: Expr[]
  expected: Type | null
  pos: Pos
  /** A class's own type parameters, to be worked out for `new X<>()`. */
  open?: TVar[]
  seed?: Bindings
}

interface Resolved {
  m: MethodInfo
  args: string[]
  ret: Type
  bind: Bindings
}

const isDeferred = (e: Expr): boolean => e.kind === 'lambda' || e.kind === 'methodRef'

function hasOpen(t: Type, open: Set<TVar>, b: Bindings): boolean {
  switch (t.k) {
    case 'tvar':
      return open.has(t) && !b.has(t)
    case 'array':
      return hasOpen(t.elem, open, b)
    case 'wild':
      return t.type !== null && hasOpen(t.type, open, b)
    case 'class':
      return t.args.some((a) => hasOpen(a, open, b))
    default:
      return false
  }
}

const arityCache = new WeakMap<Expr, number[] | null>()

/**
 * How many parameters a functional interface may have for this method reference to fit it, or null when
 * any number may. It is what tells `thenComparing(Person::getName)` to take a Function and not a Comparator.
 */
function refArities(c: Compiler, e: Node<'methodRef'>): number[] | null {
  const cached = arityCache.get(e)
  if (cached !== undefined) return cached
  const found = new Set<number>()
  let any = false
  const add = (m: MethodInfo, extra: number): void => {
    if (m.varargs) any = true
    else found.add(m.params.length + extra)
  }
  if (e.typeTarget) {
    found.add(1)
  } else {
    const t = exprOrClass(c, e.target as Expr, null)
    if (t.classRef) {
      if (e.name === 'new') for (const m of t.classRef.cls.ctors) add(m, 0)
      // Called on a class, an instance method takes the object as an extra first parameter.
      else for (const f of findMethods(t.classRef, e.name, c.reg)) add(f.member, f.member.isStatic ? 0 : 1)
    } else if (t.pkg === undefined && (t.type.k === 'class' || t.type.k === 'tvar')) {
      for (const f of findMethods(c.classTypeOf(t.type, e.pos), e.name, c.reg)) add(f.member, 0)
    } else {
      any = true
    }
  }
  const result = any ? null : [...found]
  arityCache.set(e, result)
  return result
}

/** The class that a name such as `Comparator` or `Map.Entry` stands for, or null when it names something else. */
function namedClass(c: Compiler, e: Expr): ClassInfo | null {
  if (e.kind === 'name') {
    const ref = c.resolveName(e.name, e.pos)
    return ref !== null && ref.kind === 'class' ? ref.cls : null
  }
  if (e.kind === 'field') {
    const outer = namedClass(c, e.target)
    return outer ? (c.reg.get(`${outer.name}.${e.name}`) ?? null) : null
  }
  return null
}

/**
 * The class a static call returns, read from the declarations alone: every static method of that name
 * that takes that many arguments must return the same class. An argument such as
 * `Comparator.comparingInt(p -> p[0])` needs this. Its lambda can only be typed once the parameter it
 * goes to is known, and among several overloads the parameter is only known from the argument's class.
 */
function staticCallClass(c: Compiler, a: Expr): ClassInfo | null {
  if (a.kind !== 'call' || a.target === null) return null
  const cls = namedClass(c, a.target)
  if (!cls) return null
  const n = a.args.length
  const found = findMethods(classType(cls, cls.typeParams), a.name, c.reg)
    .map((f) => f.member)
    .filter((m) => m.isStatic && (m.varargs ? n >= m.params.length - 1 : n === m.params.length))
  if (found.length === 0) return null
  const ret = found[0].ret
  if (ret.k !== 'class') return null
  return found.every((m) => m.ret.k === 'class' && m.ret.cls === ret.cls) ? ret.cls : null
}

function fill(text: string, recv: string | null, args: string[]): string {
  return text.replace(/\$(\d|\*)/g, (_, k: string) => (k === '*' ? args.join(', ') : k === '0' ? (recv ?? 'null') : (args[Number(k) - 1] ?? 'undefined')))
}

/** Picks the method Java's overload rules pick, then compiles and converts every argument. */
export function resolve(c: Compiler, o: Request): Resolved {
  const n = o.args.length
  const viable = o.cands.filter(({ m }) => (m.varargs ? n >= m.params.length - 1 : n === m.params.length))
  // A library class here may lack a form of the method that Java has, so a miss says that it may be the page's gap.
  const gap = o.cands.some(({ m }) => m.owner.library)
    ? `\nThis page has only part of Java's library. If ${o.owner} takes these arguments in Java, that form is missing here.`
    : ''
  if (viable.length === 0) {
    if (o.cands.length === 1) c.err(`${o.what} ${o.name} in class ${o.owner} cannot be applied to given types;${gap}`, o.pos)
    c.err(`no suitable ${o.what} found for ${o.name}${gap}`, o.pos)
  }
  const extra = o.open ?? []
  const openOf = (m: MethodInfo): Set<TVar> => new Set([...m.typeParams, ...extra])
  /** The declared type of parameter `i`. In spread form a varargs parameter stands for one of its elements. */
  const formal = (cand: Cand, i: number, spread: boolean): Type => {
    const { m, map } = cand
    const last = m.params.length - 1
    if (spread && i >= last) return subst((m.params[last] as ArrayType).elem, map)
    return subst(m.params[Math.min(i, last)], map)
  }
  /** A type with every still-unknown type variable replaced, so it can be used as a target. */
  const closed = (t: Type, open: Set<TVar>, b: Bindings): Type => {
    const m: Bindings = new Map(b)
    for (const v of open) if (!m.has(v)) m.set(v, UNKNOWN)
    return subst(t, m)
  }

  // Compile the arguments that can be typed on their own. Lambdas wait until the method is known.
  const single = viable.length === 1 ? viable[0] : null
  const early: Bindings = new Map(o.seed ?? [])
  const res: (Res | null)[] = o.args.map((a, i) => {
    if (isDeferred(a)) return null
    let target: Type | null = null
    if (single) {
      const { m } = single
      const open = openOf(m)
      const inVarargs = m.varargs && i >= m.params.length - 1
      // One argument in the varargs position may be the array itself or one element, so no target is assumed.
      const f = inVarargs ? (n === m.params.length ? null : formal(single, i, true)) : formal(single, i, false)
      if (f && f !== STRINGIFY) target = closed(f, open, early)
      const r = expr(c, a, target)
      if (f && f !== STRINGIFY) infer(f, r.type, open, early, c.reg)
      return r
    }
    const types = viable.map((cand) => (cand.m.varargs && i >= cand.m.params.length - 1 ? null : formal(cand, i, false)))
    const allOpen = new Set(viable.flatMap((v) => [...openOf(v.m)]))
    const first = types[0]
    if (first && first !== STRINGIFY && types.every((t) => t !== null && t !== STRINGIFY && sameType(t, first))) {
      target = closed(first, allOpen, early)
    } else {
      // The overloads take different types here. A static call says which class it returns before it is
      // compiled, and that class picks the parameter it can go to: `new PriorityQueue<>(Comparator.comparingInt(...))`.
      const returned = staticCallClass(c, a)
      if (returned) {
        const self = classType(returned, returned.typeParams)
        const fits = types.filter((t): t is Type => {
          if (t === null || t === STRINGIFY) return false
          const f = c.norm(t)
          return f.k === 'class' && asSuper(self, f.cls) !== null
        })
        if (fits.length > 0 && fits.every((t) => sameType(t, fits[0]))) target = closed(fits[0], allOpen, early)
      }
    }
    return expr(c, a, target)
  })

  const fitsFunctional = (a: Expr, f: Type): boolean => {
    const t = c.norm(f)
    if (t.k !== 'class') return false
    const sam = samOf(t, c.reg)
    if (!sam) return false
    if (a.kind === 'lambda') return a.params.length === sam.params.length
    if (a.kind !== 'methodRef') return true
    const arities = refArities(c, a)
    return arities === null || arities.includes(sam.params.length)
  }

  // 1 = fits by widening alone, 2 = needs boxing or unboxing, 3 = uses a catch-all parameter, 4 = varargs form.
  const levelOf = (cand: Cand, spread: boolean): number => {
    const { m } = cand
    if (spread ? !m.varargs : n !== m.params.length) return 0
    let level = spread ? 4 : 1
    const open = openOf(m)
    for (let i = 0; i < n; i++) {
      const f0 = formal(cand, i, spread)
      if (f0 === STRINGIFY) {
        level = Math.max(level, 3)
        continue
      }
      const a = o.args[i]
      if (isDeferred(a)) {
        if (!fitsFunctional(a, closed(f0, open, new Map()))) return 0
        continue
      }
      const f = closed(f0, open, new Map())
      const t = (res[i] as Res).type
      if (convert(t, f, 'strict', c.reg)) continue
      if (!convert(t, f, 'loose', c.reg)) return 0
      level = Math.max(level, 2)
    }
    return level
  }

  interface Entry {
    cand: Cand
    spread: boolean
    level: number
  }
  const entries: Entry[] = []
  for (const cand of viable) {
    for (const spread of [false, true]) {
      const level = levelOf(cand, spread)
      if (level > 0) {
        entries.push({ cand, spread, level })
        break
      }
    }
  }
  if (entries.length === 0) {
    if (single) {
      // With one candidate javac names the first argument that does not fit.
      const spread = single.m.varargs && n !== single.m.params.length
      const open = openOf(single.m)
      for (let i = 0; i < n; i++) {
        const r = res[i]
        const f0 = formal(single, i, spread)
        if (!r || f0 === STRINGIFY) continue
        const f = closed(f0, open, new Map())
        if (!convert(r.type, f, 'loose', c.reg)) coerce(c, r, c.norm(f), o.args[i].pos)
      }
      c.err(`${o.what} ${o.name} in class ${o.owner} cannot be applied to given types;${gap}`, o.pos)
    }
    const given = res.map((r) => (r ? typeToString(r.type) : 'lambda')).join(',')
    c.err(`no suitable ${o.what} found for ${o.name}(${given})${gap}`, o.pos)
  }
  const best = Math.min(...entries.map((x) => x.level))
  const top = entries.filter((x) => x.level === best)
  const moreSpecific = (x: Entry, y: Entry): boolean => {
    for (let i = 0; i < n; i++) {
      const fx = formal(x.cand, i, x.spread)
      const fy = formal(y.cand, i, y.spread)
      if (fy === STRINGIFY) continue
      if (fx === STRINGIFY) return false
      if (isDeferred(o.args[i])) continue
      const cx = closed(fx, openOf(x.cand.m), new Map())
      const cy = closed(fy, openOf(y.cand.m), new Map())
      if (!convert(cx, cy, 'loose', c.reg)) return false
    }
    return true
  }
  const chosen = top.find((x) => top.every((y) => y === x || moreSpecific(x, y))) ?? top[0]
  const { cand, spread } = chosen
  const { m, map } = cand
  const open = openOf(m)

  // Type variables: first from the arguments, then from the type the result must have, then from lambdas.
  const b: Bindings = new Map(o.seed ?? [])
  o.args.forEach((_, i) => {
    const r = res[i]
    const f = formal(cand, i, spread)
    if (r && f !== STRINGIFY) infer(f, r.type, open, b, c.reg)
  })
  if (o.expected && m.ret.k !== 'void' && o.expected.k !== 'prim') {
    const still = new Set([...open].filter((v) => !b.has(v)))
    if (still.size > 0) infer(subst(m.ret, map), o.expected, still, b, c.reg)
  }
  const argRes: Res[] = o.args.map((a, i) => {
    const r = res[i]
    if (r) return r
    const f = c.norm(subst(formal(cand, i, spread), b))
    if (f.k !== 'class') return c.err('lambda expression not expected here', a.pos)
    return a.kind === 'lambda' ? lambdaFor(c, a, f, open, b) : methodRefFor(c, a as Node<'methodRef'>, f, open, b)
  })
  for (const v of open) if (!b.has(v)) b.set(v, UNKNOWN)

  const full: Bindings = new Map([...map, ...b])
  const argJs = (i: number, p: Type): string => (p === STRINGIFY ? stringify(c, argRes[i], o.args[i].pos) : coerce(c, argRes[i], c.norm(p), o.args[i].pos))
  const args: string[] = []
  const last = m.params.length - 1
  const fixed = spread ? last : n
  for (let i = 0; i < fixed; i++) args.push(argJs(i, subst(m.params[i], full)))
  if (spread) {
    const elem = c.norm(subst((m.params[last] as ArrayType).elem, full))
    const items: string[] = []
    for (let i = last; i < n; i++) items.push(argJs(i, elem))
    args.push(arrayLiteral(elem, items))
  }
  const ret = m.ret.k === 'void' ? VOID : c.norm(subst(m.ret, full))
  return { m, args, ret, bind: b }
}

export function emitCall(c: Compiler, m: MethodInfo, recv: string | null, args: string[]): string {
  if (m.js.kind === 'template') return fill(m.js.text, recv, args)
  const list = args.join(', ')
  if (m.isStatic) return c.withInit(m.owner, `${m.owner.js}.${m.js.name}(${list})`)
  return `${recv}.${m.js.name}(${list})`
}

export function call(c: Compiler, e: Node<'call'>, expected: Type | null): Res {
  let cands: Cand[]
  let recv: string | null = null
  let viaSuper = false
  let onClass = false
  let owner: string
  /** The class the method is looked for in, for the message when it is not there. */
  let within: ClassInfo | null = null
  const wrap = (t: ClassType): Cand[] => findMethods(t, e.name, c.reg).map((f) => ({ m: f.member, map: f.map }))
  if (e.target === null) {
    const found = c.unqualifiedMethods(e.name)
    if (!found) return c.unknown('method', e.name, c.cls.info, e.pos)
    cands = found.cands
    recv = found.recv
    owner = found.owner
  } else if (e.target.kind === 'super') {
    const sup = c.superType(e.pos)
    cands = wrap(sup)
    viaSuper = true
    recv = 'this'
    owner = sup.cls.name
    within = sup.cls
  } else {
    const t = exprOrClass(c, e.target, null)
    if (t.pkg !== undefined) return c.err('cannot find symbol', e.target.pos)
    if (t.classRef) {
      onClass = true
      cands = wrap(t.classRef)
      owner = t.classRef.cls.name
      within = t.classRef.cls
    } else {
      const type = t.type
      if (type.k === 'prim' || type.k === 'void') return c.err(`${typeToString(type)} cannot be dereferenced`, e.pos)
      if (type.k === 'array') {
        if (e.name === 'clone' && e.args.length === 0) return { js: `${t.js}.slice()`, type }
        if (e.name === 'length' || e.name === 'size') {
          c.err(`cannot find symbol\n  symbol:   method ${e.name}()\n  location: an array\nAn array's length is not a method. Write it without brackets: ${e.target.kind === 'name' ? e.target.name : 'a'}.length`, e.pos)
        }
        cands = wrap(c.objectT)
        owner = 'Object'
      } else {
        const ct = c.classTypeOf(type, e.pos)
        cands = wrap(ct)
        owner = ct.cls.name
        within = ct.cls
      }
      recv = t.js
    }
  }
  if (cands.length === 0) return c.unknown('method', e.name, within, e.pos)
  const r = resolve(c, { name: e.name, what: 'method', owner, cands, args: e.args, expected, pos: e.pos })
  const m = r.m
  c.checkPrivate(m.owner, m.isPrivate, `${e.name}(${m.params.map(typeToString).join(',')})`, e.pos)
  if (!m.isStatic && (onClass || recv === null)) {
    c.err(`non-static method ${e.name}(${m.params.map(typeToString).join(',')}) cannot be referenced from a static context`, e.pos)
  }
  const js = viaSuper ? `super.${jsNameOf(m)}(${r.args.join(', ')})` : emitCall(c, m, recv, r.args)
  return { js, type: r.ret }
}

export function creation(c: Compiler, e: Node<'new'>, expected: Type | null): Res {
  if (e.body) return c.anonymous(e, expected)
  if (e.type.kind !== 'named') return c.err('illegal start of expression', e.pos)
  const cls = c.lookupClass(e.type.name, e.type.pos)
  if (cls.isAbstract) c.err(`${cls.name} is abstract; cannot be instantiated`, e.pos)
  let self: ClassType
  let open: TVar[] = []
  const seed: Bindings = new Map()
  if (e.type.args) {
    self = c.resolveType(e.type) as ClassType
  } else if (e.type.diamond && cls.typeParams.length > 0) {
    self = classType(cls, cls.typeParams)
    open = cls.typeParams
    if (expected && expected.k === 'class') {
      const view = asSuper(self, expected.cls)
      if (view) infer(view, expected, new Set(open), seed, c.reg)
    }
  } else {
    self = classType(cls)
  }
  if (cls.ctors.length === 0) c.err(`${cls.name} cannot be created with new`, e.pos)
  const map: Bindings = open.length > 0 ? new Map() : bindingsOf(self)
  const cands = cls.ctors.map((m) => ({ m, map }))
  const r = resolve(c, { name: cls.name, what: 'constructor', owner: cls.name, cands, args: e.args, expected: null, pos: e.pos, open, seed })
  const type = open.length > 0 ? classType(cls, cls.typeParams.map((p) => r.bind.get(p) ?? UNKNOWN)) : self
  c.checkPrivate(cls, r.m.isPrivate, `${cls.name}(${r.m.params.map(typeToString).join(',')})`, e.pos)
  if (r.m.js.kind === 'template') return { js: fill(r.m.js.text, null, r.args), type }
  const outer = cls.library || cls.isStatic ? '' : e.outer ? expr(c, e.outer).js : c.enclosingInstance(cls, e.pos)
  return { js: c.withInit(cls, `new ${cls.js}(${outer}).${r.m.js.name}(${r.args.join(', ')})`), type }
}

// ---- lambdas and method references ----

export function lambda(c: Compiler, e: Node<'lambda'>, expected: Type | null): Res {
  const t = expected ? c.norm(expected) : null
  if (!t || t.k !== 'class') return c.err('lambda expression not expected here', e.pos)
  return lambdaFor(c, e, t, new Set(), new Map())
}

/**
 * Compiles a lambda for a functional interface. `open` holds type variables of an enclosing generic call
 * that are still unknown; the lambda's own parameter types or its result can settle them.
 */
export function lambdaFor(c: Compiler, e: Node<'lambda'>, target: ClassType, open: Set<TVar>, b: Bindings): Res {
  const sam = samOf(target, c.reg)
  if (!sam) return c.err(`incompatible types: ${typeToString(target)} is not a functional interface`, e.pos)
  if (sam.params.length !== e.params.length) c.err('incompatible types: incompatible parameter types in lambda expression', e.pos)
  const paramTypes = e.params.map((p, i) => {
    const formal = sam.params[i]
    if (p.type) {
      const t = c.resolveType(p.type)
      infer(formal, t, open, b, c.reg)
      return t
    }
    const t = c.norm(subst(formal, b))
    if (hasOpen(t, open, b) || t.k === 'unknown') {
      c.err(`cannot infer the type of the lambda parameter ${p.name}. Write its type, as in (int[] a, int[] b) -> ...`, p.pos)
    }
    return t
  })
  const retNow = sam.ret.k === 'void' ? VOID : c.norm(subst(sam.ret, b))
  const known = retNow.k === 'void' || !hasOpen(retNow, open, b)
  const body = c.lambdaBody(e, paramTypes, known ? retNow : null)
  if (!known && body.type && body.type.k !== 'void') infer(sam.ret, body.type, open, b, c.reg)
  return { js: `{ ${jsNameOf(sam.method)}: ${body.js} }`, type: subst(target, b) }
}

export function methodRef(c: Compiler, e: Node<'methodRef'>, expected: Type | null): Res {
  const t = expected ? c.norm(expected) : null
  if (!t || t.k !== 'class') return c.err('method reference not expected here', e.pos)
  return methodRefFor(c, e, t, new Set(), new Map())
}

/** A method reference is compiled as the lambda it stands for. */
export function methodRefFor(c: Compiler, e: Node<'methodRef'>, target: ClassType, open: Set<TVar>, b: Bindings): Res {
  const sam = samOf(target, c.reg)
  if (!sam) return c.err(`incompatible types: ${typeToString(target)} is not a functional interface`, e.pos)
  const n = sam.params.length
  const id = c.newId()
  const params: LambdaParam[] = sam.params.map((_, i) => ({ name: `$m${id}_${i}`, type: null, pos: e.pos }))
  const names: Expr[] = params.map((p) => ({ kind: 'name', name: p.name, pos: e.pos }))
  const arityFits = (m: MethodInfo, k: number): boolean => (m.varargs ? k >= m.params.length - 1 : k === m.params.length)
  let body: Expr
  if (e.typeTarget) {
    // int[]::new
    let elem: TypeNode = e.typeTarget
    let depth = 0
    while (elem.kind === 'array') {
      elem = elem.elem
      depth++
    }
    if (n !== 1 || depth === 0) return c.err('invalid method reference', e.pos)
    body = { kind: 'newArray', elem, dims: [names[0]], extraDims: depth - 1, init: null, pos: e.pos }
  } else {
    const on = e.target as Expr
    const t = exprOrClass(c, on, null)
    if (t.pkg !== undefined) return c.err('cannot find symbol', e.pos)
    if (t.classRef) {
      const cls = t.classRef.cls
      if (e.name === 'new') {
        body = { kind: 'new', type: { kind: 'named', name: cls.name, args: null, diamond: cls.typeParams.length > 0, pos: e.pos }, args: names, body: null, outer: null, pos: e.pos }
      } else {
        const methods = findMethods(t.classRef, e.name, c.reg)
        const statics = methods.filter((f) => f.member.isStatic && arityFits(f.member, n))
        const onObject = n >= 1 ? methods.filter((f) => !f.member.isStatic && arityFits(f.member, n - 1)) : []
        // A reference to one exact method fixes the parameter types by itself, which is how
        // `Comparator.comparing(Person::getAge)` knows it compares Persons.
        const settle = (found: (typeof methods)[number], shift: number): void => {
          found.member.params.forEach((p, i) => {
            if (i + shift < n) infer(sam.params[i + shift], subst(p, found.map), open, b, c.reg)
          })
        }
        if (statics.length > 0) {
          if (statics.length === 1) settle(statics[0], 0)
          body = { kind: 'call', target: on, name: e.name, args: names, pos: e.pos }
        } else if (onObject.length > 0) {
          // `String::length`: the first argument is the object the method is called on.
          infer(sam.params[0], t.classRef, open, b, c.reg)
          if (onObject.length === 1) settle(onObject[0], 1)
          body = { kind: 'call', target: names[0], name: e.name, args: names.slice(1), pos: e.pos }
        } else {
          return c.err('invalid method reference', e.pos)
        }
      }
    } else {
      body = { kind: 'call', target: on, name: e.name, args: names, pos: e.pos }
    }
  }
  return lambdaFor(c, { kind: 'lambda', params, body, pos: e.pos }, target, open, b)
}
