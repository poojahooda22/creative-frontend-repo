// The syntax tree the parser builds. Every node carries the line and column it started at.

export interface Pos {
  line: number
  col: number
}

export type PrimName = 'int' | 'long' | 'double' | 'boolean' | 'char' | 'byte' | 'short' | 'float'

export type TypeNode =
  | { kind: 'prim'; name: PrimName; pos: Pos }
  | { kind: 'named'; name: string; args: TypeArgNode[] | null; diamond: boolean; pos: Pos }
  | { kind: 'array'; elem: TypeNode; pos: Pos }
  | { kind: 'var'; pos: Pos }

export type TypeArgNode = TypeNode | { kind: 'wild'; bound: 'extends' | 'super' | null; type: TypeNode | null; pos: Pos }

export interface TypeParamNode {
  name: string
  bound: TypeNode | null
  pos: Pos
}

export interface ParamNode {
  name: string
  type: TypeNode
  varargs: boolean
  pos: Pos
}

export interface LambdaParam {
  name: string
  type: TypeNode | null
  pos: Pos
}

export type LiteralType = 'int' | 'long' | 'double' | 'char' | 'string' | 'boolean' | 'null'

export type Expr =
  | { kind: 'lit'; type: LiteralType; value: number | bigint | string | boolean | null; pos: Pos }
  | { kind: 'name'; name: string; pos: Pos }
  | { kind: 'field'; target: Expr; name: string; pos: Pos }
  | { kind: 'index'; target: Expr; index: Expr; pos: Pos }
  | { kind: 'call'; target: Expr | null; name: string; args: Expr[]; pos: Pos }
  | { kind: 'new'; type: TypeNode; args: Expr[]; body: ClassDecl | null; outer: Expr | null; pos: Pos }
  | { kind: 'newArray'; elem: TypeNode; dims: Expr[]; extraDims: number; init: Expr | null; pos: Pos }
  | { kind: 'arrayInit'; elems: Expr[]; pos: Pos }
  | { kind: 'unary'; op: '+' | '-' | '!' | '~'; operand: Expr; pos: Pos }
  | { kind: 'incdec'; op: '++' | '--'; prefix: boolean; operand: Expr; pos: Pos }
  | { kind: 'binary'; op: string; left: Expr; right: Expr; pos: Pos }
  | { kind: 'assign'; op: string; target: Expr; value: Expr; pos: Pos }
  | { kind: 'cond'; test: Expr; then: Expr; else: Expr; pos: Pos }
  | { kind: 'cast'; type: TypeNode; operand: Expr; pos: Pos }
  | { kind: 'instanceof'; operand: Expr; type: TypeNode; pos: Pos }
  | { kind: 'lambda'; params: LambdaParam[]; body: Expr | Block; pos: Pos }
  | { kind: 'methodRef'; target: Expr | null; typeTarget: TypeNode | null; name: string; pos: Pos }
  | { kind: 'this'; qualifier: string | null; pos: Pos }
  | { kind: 'super'; pos: Pos }
  | { kind: 'switchExpr'; subject: Expr; cases: SwitchCase[]; pos: Pos }

export interface Block {
  kind: 'block'
  body: Stmt[]
  pos: Pos
  /** Where the closing brace is. A missing return is reported there. */
  end: Pos
}

export interface LocalDecl {
  name: string
  /** Extra `[]` written after the name, as in `int a[]`. */
  dims: number
  init: Expr | null
  pos: Pos
}

export interface SwitchCase {
  /** Empty for `default`. */
  labels: Expr[]
  isDefault: boolean
  body: Stmt[]
  /** Arrow form with a bare expression, as in `case 1 -> x + 1;`. */
  arrowExpr: Expr | null
  pos: Pos
}

export interface CatchClause {
  types: TypeNode[]
  name: string
  body: Block
  pos: Pos
}

export type Stmt =
  | Block
  | { kind: 'local'; type: TypeNode; decls: LocalDecl[]; isFinal: boolean; pos: Pos }
  | { kind: 'expr'; expr: Expr; pos: Pos }
  | { kind: 'if'; test: Expr; then: Stmt; else: Stmt | null; pos: Pos }
  | { kind: 'while'; test: Expr; body: Stmt; pos: Pos }
  | { kind: 'do'; body: Stmt; test: Expr; pos: Pos }
  | { kind: 'for'; init: Stmt[]; test: Expr | null; update: Expr[]; body: Stmt; pos: Pos }
  | { kind: 'foreach'; varType: TypeNode; name: string; iter: Expr; body: Stmt; pos: Pos }
  | { kind: 'return'; value: Expr | null; pos: Pos }
  | { kind: 'break'; label: string | null; pos: Pos }
  | { kind: 'continue'; label: string | null; pos: Pos }
  | { kind: 'throw'; value: Expr; pos: Pos }
  | { kind: 'try'; body: Block; catches: CatchClause[]; finally: Block | null; pos: Pos }
  | { kind: 'switch'; subject: Expr; cases: SwitchCase[]; arrow: boolean; pos: Pos }
  | { kind: 'labeled'; label: string; body: Stmt; pos: Pos }
  | { kind: 'ctorCall'; isSuper: boolean; args: Expr[]; pos: Pos }
  | { kind: 'empty'; pos: Pos }

export interface FieldDecl {
  kind: 'field'
  type: TypeNode
  decls: LocalDecl[]
  isStatic: boolean
  isFinal: boolean
  isPrivate: boolean
  pos: Pos
}

export interface MethodDecl {
  kind: 'method'
  name: string
  typeParams: TypeParamNode[]
  /** null for void. */
  ret: TypeNode | null
  params: ParamNode[]
  body: Block | null
  isStatic: boolean
  isAbstract: boolean
  isPrivate: boolean
  pos: Pos
}

export interface CtorDecl {
  kind: 'ctor'
  params: ParamNode[]
  body: Block
  pos: Pos
}

export interface InitDecl {
  kind: 'init'
  isStatic: boolean
  body: Block
  pos: Pos
}

export type Member = FieldDecl | MethodDecl | CtorDecl | InitDecl | { kind: 'class'; decl: ClassDecl; pos: Pos }

export interface ClassDecl {
  form: 'class' | 'interface' | 'record'
  name: string
  typeParams: TypeParamNode[]
  superclass: TypeNode | null
  interfaces: TypeNode[]
  members: Member[]
  /** Record components, in order. */
  components: ParamNode[]
  isStatic: boolean
  isAbstract: boolean
  pos: Pos
  end: Pos
}

export interface CompilationUnit {
  classes: ClassDecl[]
}
