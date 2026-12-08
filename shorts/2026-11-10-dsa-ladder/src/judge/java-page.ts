// Runs Java where there is no JDK: the page's own compiler turns the learner's Solution into JavaScript,
// and this file wraps it in the same kind of program the JavaScript judge runs in a worker.
// The program reports each test with the messages js.ts defines, so run-js.ts drives both languages.
import type { Problem, ValueType } from '../content/types.ts'
import { compile, CompileError, type Compiled } from '../javac/index.ts'
import collections from '../javac/runtime/collections.js?raw'
import core from '../javac/runtime/core.js?raw'
import { javaMethodHeader, javaType, type JavaDiagnostic } from './java.ts'
import type { JsProgram } from './js.ts'

/** The Java runtime as JavaScript text. */
export const JAVA_RUNTIME = `${core}\n${collections}\n`

// The whole program runs inside one function. The runtime's helpers are then local names, which the engine
// reaches directly, and nothing is added to the worker's global scope. The built-in objects the runtime
// leans on are copied to local names for the same reason: a lookup on the global object is slow in a Node vm.
const OPEN = [
  '(function () {',
  "'use strict';",
  'const { Math, String, Number, BigInt, Array, Object, Error, TypeError, RangeError, RegExp, Set, JSON, ArrayBuffer, Int32Array, Uint16Array, Float64Array, Int8Array, Int16Array, isFinite, parseInt, performance } = globalThis;',
  '',
].join('\n')
const CLOSE = '\n})();\n'
const HEAD = OPEN + JAVA_RUNTIME
/** How many lines come before the first line of compiled code. */
const HEAD_LINES = HEAD.split('\n').length - 1

export type PageBuild = { ok: true; program: JsProgram } | { ok: false; diagnostics: JavaDiagnostic[]; text: string }

/** JavaScript that turns one JSON argument into the Java value a parameter of this type holds. */
const READ: Record<ValueType, (v: string) => string> = {
  int: (v) => v,
  long: (v) => v,
  double: (v) => v,
  boolean: (v) => v,
  char: (v) => `${v}.charCodeAt(0)`,
  String: (v) => v,
  'int[]': (v) => `Int32Array.from(${v})`,
  'char[]': (v) => `$S.toCharArray(${v}.join(""))`,
  'String[]': (v) => `${v}.slice()`,
  'int[][]': (v) => `${v}.map(function (r) { return Int32Array.from(r); })`,
  'char[][]': (v) => `${v}.map(function (r) { return $S.toCharArray(r.join("")); })`,
  'List<Integer>': (v) => `$ArrayList.wrap(${v}.slice())`,
  'List<String>': (v) => `$ArrayList.wrap(${v}.slice())`,
  'List<List<Integer>>': (v) => `$ArrayList.wrap(${v}.map(function (r) { return $ArrayList.wrap(r.slice()); }))`,
  'List<List<String>>': (v) => `$ArrayList.wrap(${v}.map(function (r) { return $ArrayList.wrap(r.slice()); }))`,
}

/**
 * Helpers every driver needs: reading the Java line out of a JavaScript stack trace, describing an
 * exception the way the JDK judge does, and turning a Java value into plain JSON.
 */
function support(compiled: Compiled): string {
  const first = HEAD_LINES + 1
  return `
  var FIRST = ${first}, LINES = ${JSON.stringify(compiled.lines)}, RANGES = ${JSON.stringify(compiled.ranges.map((r) => [r.from, r.to, r.name]))};
  function __frames(e) {
    var out = [];
    var stack = e && typeof e.stack === 'string' ? e.stack.split('\\n') : [];
    var seen = 0;
    // True when the newest frame of all is in the learner's code and not in this page's runtime.
    out.entering = false;
    for (var i = 0; i < stack.length && out.length < 5; i++) {
      var m = /:(\\d+):\\d+\\)?\\s*$/.exec(stack[i]);
      if (!m) continue;
      seen++;
      var line = LINES[Number(m[1]) - FIRST];
      if (!line) continue;
      var name = '';
      for (var k = 0; k < RANGES.length; k++) if (line >= RANGES[k][0] && line <= RANGES[k][1]) name = RANGES[k][2];
      if (seen === 1) out.entering = true;
      out.push({ line: line, name: name });
    }
    return out;
  }
  function __simple(jn) { return jn.slice(Math.max(jn.lastIndexOf('.'), jn.lastIndexOf('$')) + 1); }
  function __explain(thrown) {
    var e = $wrap(thrown);
    var frames = __frames(e);
    // A browser notices a full stack as it enters the next call, and its newest frame is that method,
    // at its first line or first statement depending on the engine. The JVM names the line that made
    // the call, which is the next frame down.
    if (e instanceof $StackOverflowError && frames.entering && frames.length > 1) frames.shift();
    frames = frames.slice(0, 4);
    if (e instanceof $Throwable) return { exception: __simple(e.constructor.$jn), message: e.getMessage(), frames: frames, internal: false };
    return { exception: 'InternalError', message: e && e.message ? String(e.message) : String(e), frames: frames, internal: true };
  }
  function __describe(thrown) {
    var x = __explain(thrown);
    var text = x.internal ? 'The Java runtime of this page failed: ' + x.message : x.exception + (x.message === null ? '' : ': ' + x.message);
    for (var i = 0; i < x.frames.length; i++) text += '\\n  at ' + (x.frames[i].name ? x.frames[i].name + ', ' : '') + 'line ' + x.frames[i].line;
    return text;
  }
  function __plain(v) {
    if (v === null || v === undefined) return null;
    switch (typeof v) {
      case 'number': return isFinite(v) ? v : String(v);
      case 'bigint': return Number(v);
      case 'boolean': case 'string': return v;
    }
    if (v instanceof $Ch) return v.toString();
    if (v instanceof $Dbl) return __plain(v.v);
    var out, i;
    if (v instanceof Uint16Array) { out = new Array(v.length); for (i = 0; i < v.length; i++) out[i] = String.fromCharCode(v[i]); return out; }
    if (ArrayBuffer.isView(v)) return Array.prototype.slice.call(v);
    if (Array.isArray(v)) { out = new Array(v.length); for (i = 0; i < v.length; i++) out[i] = __plain(v[i]); return out; }
    if (v instanceof $AbstractCollection) return __plain(v.toArray());
    return $str(v);
  }`
}

function assemble(compiled: Compiled, driver: string): JsProgram {
  // userLines is 0 on purpose: a line of the generated JavaScript is not a line of the learner's Java.
  return { source: `${HEAD}${compiled.js}\n${driver}${CLOSE}`, lineOffset: HEAD_LINES, userLines: 0 }
}

function compileOrDiagnose(code: string): { compiled: Compiled } | { failure: Extract<PageBuild, { ok: false }> } {
  try {
    return { compiled: compile(code) }
  } catch (e) {
    if (!(e instanceof CompileError)) throw e
    return { failure: { ok: false, diagnostics: [{ line: e.line, message: e.message }], text: `Solution.java:${e.line}: error: ${e.message}` } }
  }
}

/** The program that runs a learner's Solution against test inputs, or the compile errors that stop it. */
export function javaPageProgram(problem: Problem, code: string): PageBuild {
  const built = compileOrDiagnose(code)
  if ('failure' in built) return built.failure
  const { compiled } = built
  const { name, params, returns } = problem.signature
  const outside = (message: string): PageBuild => ({ ok: false, diagnostics: [{ line: null, message }], text: message })
  const cls = compiled.classes.find((c) => c.isTopLevel && c.name === 'Solution')
  if (!cls) return outside('cannot find symbol\nsymbol: class Solution')
  const wanted = params.map((p) => javaType(p.type))
  const method = cls.methods.find((m) => m.name === name && m.params.length === wanted.length && m.params.every((t, i) => t === wanted[i]))
  if (!method || method.returns !== javaType(returns)) return outside(`cannot find symbol\nsymbol: method ${javaMethodHeader(problem)}\nlocation: class Solution`)
  if (!method.isStatic && cls.noArgCtor === null) return outside('constructor Solution in class Solution cannot be applied to given types;')

  const answer = problem.answer ?? { from: 'return' }
  const reads = params.map((p, i) => `var p${i} = ${READ[p.type](`args[${i}]`)};`).join(' ')
  const argList = params.map((_, i) => `p${i}`).join(', ')
  const target = method.isStatic ? cls.js : `new ${cls.js}().${cls.noArgCtor}()`
  const returned = returns === 'char' ? 'String.fromCharCode(r)' : '__plain(r)'
  const out = answer.from === 'return' ? returned : answer.from === 'arg' ? `__plain(p${answer.index})` : `[${returned}, __plain(p${answer.index})]`
  const driver = `
;(function () {${support(compiled)}
  self.onmessage = function (ev) {
    var tests = ev.data.tests;
    for (var i = 0; i < tests.length; i++) {
      self.postMessage({ type: 'start', i: i });
      $out.take();
      var args = tests[i], res, t0 = 0, timed = false;
      try {
        ${cls.needsInit ? `${cls.js}.$c();` : ''}
        ${reads}
        var sol = ${target};
        timed = true;
        t0 = performance.now();
        var r = sol.${method.js}(${argList});
        var ms = performance.now() - t0;
        res = { type: 'done', i: i, ok: true, ms: ms, out: ${out}, log: $out.take().trimEnd() };
      } catch (e) {
        res = { type: 'done', i: i, ok: false, ms: timed ? performance.now() - t0 : 0, error: __describe(e), log: $out.take().trimEnd() };
      }
      self.postMessage(res);
    }
    self.postMessage({ type: 'end' });
  };
  self.postMessage({ type: 'ready' });
})();
`
  return { ok: true, program: assemble(compiled, driver) }
}

export interface MainResult {
  out: string
  error: { exception: string; message: string | null; line: number | null; internal: boolean } | null
}

/**
 * A program that runs `Main.main` once and leaves a MainResult, as JSON, in the global `__result`.
 * The build checks use it to compare this compiler with the JDK on whole programs.
 */
export function javaMainProgram(code: string): PageBuild {
  const built = compileOrDiagnose(code)
  if ('failure' in built) return built.failure
  const { compiled } = built
  const cls = compiled.classes.find((c) => c.isTopLevel && c.methods.some((m) => m.name === 'main' && m.isStatic))
  if (!cls) return { ok: false, diagnostics: [{ line: null, message: 'no main method found' }], text: 'no main method found' }
  const main = cls.methods.find((m) => m.name === 'main' && m.isStatic) as Compiled['classes'][number]['methods'][number]
  const driver = `
;(function () {${support(compiled)}
  $out.limit = Infinity;
  var error = null;
  try {
    ${cls.needsInit ? `${cls.js}.$c();` : ''}
    ${cls.js}.${main.js}([]);
  } catch (e) {
    var x = __explain(e);
    error = { exception: x.exception, message: x.message, line: x.frames.length > 0 ? x.frames[0].line : null, internal: x.internal };
  }
  globalThis.__result = JSON.stringify({ out: $out.take(), error: error });
})();
`
  return { ok: true, program: assemble(compiled, driver) }
}
