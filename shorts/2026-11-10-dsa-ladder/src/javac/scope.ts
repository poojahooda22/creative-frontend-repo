// The bookkeeping the compiler carries while it walks a method: variables in scope, the function
// and class being compiled, where break and continue lead, and what an expression turned into.
import type { Pos } from './ast.ts'
import type { ClassInfo, ClassType, ConstValue, FieldInfo, TVar, Type } from './types.ts'

export interface LocalVar {
  name: string
  type: Type
  /** The JavaScript identifier. */
  js: string
  isFinal: boolean
  /** How many times it is assigned, counting an initializer. More than one means it is not effectively final. */
  writes: number
  /** Where a lambda or inner class first read it, and which of the two it was. */
  captured: { pos: Pos; by: 'lambda' | 'class' } | null
  fn: FnCtx
  constant?: ConstValue
}

export class Scope {
  vars = new Map<string, LocalVar>()
  parent: Scope | null
  fn: FnCtx

  constructor(parent: Scope | null, fn: FnCtx) {
    this.parent = parent
    this.fn = fn
  }
}

/** One JavaScript function being written: a method, a constructor, an initializer or a lambda. */
export interface FnCtx {
  kind: 'method' | 'lambda' | 'init'
  cls: ClassCtx
  /** True when there is no `this`. */
  isStatic: boolean
  /** True in a constructor or initializer, where final fields may be set and `return;` returns the object. */
  isInit: boolean
  isCtor: boolean
  /** The declared return type. null inside a lambda whose return type is still being worked out. */
  ret: Type | null
  /** Types of the values a lambda returned, collected while `ret` is null. */
  returned: Type[]
  /** Temporaries this function must declare. */
  temps: string[]
  /** The function this lambda was written in. */
  parent: FnCtx | null
  /** Shown in "already defined in method ..." messages. */
  label: string
  /** Variables declared anywhere in this function, for the effectively-final check at the end. */
  declared: LocalVar[]
  /** Type parameters of a generic method. */
  tvars: Map<string, TVar>
}

/** One class being written. */
export interface ClassCtx {
  info: ClassInfo
  /** The class this one is written inside. */
  outer: ClassCtx | null
  /** For an anonymous class: the scope it was created in, whose variables it may capture. */
  outerScope: Scope | null
  /** Captured variables, each stored on the instance under this property name. */
  captures: Map<LocalVar, string>
}

/** What is definitely assigned at a point in the code. null means the point cannot be reached, so everything is. */
export type Da = Set<LocalVar> | null

export function copyDa(a: Da): Da {
  return a === null ? null : new Set(a)
}

/** What is definitely assigned after two paths join. */
export function meetDa(a: Da, b: Da): Da {
  if (a === null) return copyDa(b)
  if (b === null) return new Set(a)
  const out = new Set<LocalVar>()
  for (const v of a) if (b.has(v)) out.add(v)
  return out
}

export interface Target {
  kind: 'loop' | 'switch' | 'label'
  labels: string[]
  hasBreak: boolean
  hasContinue: boolean
  /** What is definitely assigned at the breaks seen so far. `undefined` until the first break. */
  breakDa: Da | undefined
}

/** What an expression compiled to. */
export interface Res {
  js: string
  type: Type
  /** Set when the expression is a compile-time constant. */
  constant?: ConstValue
  /** True when `js` is a name or literal that is safe and cheap to write twice. */
  simple?: boolean
  /** True when the value is certainly a JavaScript string, never null. */
  str?: boolean
  /** Set when the expression names a class, as in `Integer` before `.MAX_VALUE`, and is not a value. */
  classRef?: ClassType
  /** Set when the expression is the start of a package name, as in `java.util`. */
  pkg?: string
  /** For boolean expressions: what is definitely assigned when it is true, and when it is false. */
  daT?: Da
  daF?: Da
}

/** Something that can be assigned to: how to read it and how to write it. */
export interface Place {
  type: Type
  /** The variable, when the place is a local. */
  local: LocalVar | null
  /** The field, when the place is one. */
  field: FieldInfo | null
  /** Steps that must run first: saving a receiver, or an array and its index, in temporaries. */
  setup: string[]
  /** For an array element: the bounds check, which runs before the element is read or written. */
  check: string | null
  read: string
  write: (value: string) => string
  /** For an array element whose array and index are plain names: the store with its check written inline. */
  inline: ((value: string) => string) | null
}

/** What a simple name refers to. */
export type NameRef =
  | { kind: 'local'; v: LocalVar; js: string }
  | { kind: 'field'; field: FieldInfo; map: Map<TVar, Type>; recv: string | null }
  | { kind: 'class'; cls: ClassInfo }
