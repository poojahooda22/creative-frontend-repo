// Finding the fields and methods a type has, through its superclasses and interfaces.
import { bindingsOf, classType, erasureCode, subst, supertypes, type Bindings, type ClassInfo, type ClassType, type FieldInfo, type MethodInfo, type Registry, type Type } from './types.ts'

export interface Found<M> {
  member: M
  /** The type arguments of the class that declares the member, as seen from the type it was looked up on. */
  map: Bindings
}

/** A type with every supertype, most specific first. Every type ends in Object. */
export function hierarchy(t: ClassType, reg: Registry): ClassType[] {
  const out: ClassType[] = []
  const seen = new Set<ClassInfo>()
  const visit = (c: ClassType): void => {
    if (seen.has(c.cls)) return
    seen.add(c.cls)
    out.push(c)
    for (const s of supertypes(c)) visit(s)
  }
  visit(t)
  const object = reg.need('Object')
  if (!seen.has(object)) out.push(classType(object))
  return out
}

export function findField(t: ClassType, name: string, reg: Registry): Found<FieldInfo> | null {
  for (const c of hierarchy(t, reg)) {
    const f = c.cls.fields.get(name)
    if (f) return { member: f, map: bindingsOf(c) }
  }
  return null
}

/** Name plus erased parameter types: two methods with the same key override one another. */
export function signatureKey(m: MethodInfo): string {
  return `${m.name}(${m.params.map(erasureCode).join(',')})`
}

/** Every method called `name` that the type has. A method in a subclass hides the one it overrides. */
export function findMethods(t: ClassType, name: string, reg: Registry): Found<MethodInfo>[] {
  const out: Found<MethodInfo>[] = []
  const seen = new Set<string>()
  for (const c of hierarchy(t, reg)) {
    const list = c.cls.methods.get(name)
    if (!list) continue
    const map = bindingsOf(c)
    for (const m of list) {
      const key = signatureKey(m)
      if (seen.has(key)) continue
      seen.add(key)
      out.push({ member: m, map })
    }
  }
  return out
}

/** Every method the type has, by signature, with overridden ones removed. */
export function allMethods(t: ClassType, reg: Registry): Found<MethodInfo>[] {
  const out: Found<MethodInfo>[] = []
  const seen = new Set<string>()
  for (const c of hierarchy(t, reg)) {
    const map = bindingsOf(c)
    for (const list of c.cls.methods.values()) {
      for (const m of list) {
        const key = signatureKey(m)
        if (seen.has(key)) continue
        seen.add(key)
        out.push({ member: m, map })
      }
    }
  }
  return out
}

export interface Sam {
  method: MethodInfo
  params: Type[]
  ret: Type
}

/** The single abstract method of a functional interface, with the type's arguments filled in, or null. */
export function samOf(t: ClassType, reg: Registry): Sam | null {
  if (t.cls.form !== 'interface') return null
  let only: Found<MethodInfo> | null = null
  for (const f of allMethods(t, reg)) {
    if (!f.member.isAbstract || f.member.isStatic) continue
    if (only) return null
    only = f
  }
  if (!only) return null
  const { member, map } = only
  return { method: member, params: member.params.map((p) => subst(p, map)), ret: subst(member.ret, map) }
}

/** The JavaScript name a method is called by. A template method has none, so its Java name is used. */
export function jsNameOf(m: MethodInfo): string {
  return m.js.kind === 'method' ? m.js.name : m.name
}
