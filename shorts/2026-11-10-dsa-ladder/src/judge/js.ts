// Builds the JavaScript program that runs a learner's function against test inputs.
// The program is one classic script: a few helper lines, the learner's code, then a driver.
// It runs inside a Web Worker made from a blob URL in the page, and inside a Node vm in the build checks.
import type { Problem } from '../content/types.ts'

export interface JsProgram {
  source: string
  /** Lines the judge puts above the learner's code. Error line numbers are shifted back by this. */
  lineOffset: number
  /** How many lines the learner's code has, to tell their lines from the judge's. */
  userLines: number
}

const PRELUDE = [
  'var __log = [], __cap = 0;',
  "function __fmt(v) { if (typeof v === 'string') return v; try { var s = JSON.stringify(v); return s === undefined ? String(v) : s; } catch (e) { return String(v); } }",
  "function __say() { if (__cap > 4000) return; var p = []; for (var i = 0; i < arguments.length; i++) p.push(__fmt(arguments[i])); var line = p.join(' '); __cap += line.length + 1; __log.push(line); }",
  'var console = { log: __say, info: __say, warn: __say, error: __say, debug: __say, table: __say };',
]

export function jsProgram(problem: Problem, code: string): JsProgram {
  const { name } = problem.signature
  const answer = problem.answer ?? { from: 'return' }
  const expr = answer.from === 'return' ? 'r' : answer.from === 'arg' ? `args[${answer.index}]` : `[r, args[${answer.index}]]`
  const lineOffset = PRELUDE.length
  const userLines = code.split('\n').length
  const driver = `
;(function () {
  var __f = null;
  try { __f = typeof ${name} === 'function' ? ${name} : null; } catch (e) { __f = null; }
  var FIRST = ${lineOffset + 1}, LAST = ${lineOffset + userLines};
  function __plain(v, depth) {
    if (v === undefined) return null;
    if (v === null || typeof v !== 'object' || depth > 8) return v;
    if (ArrayBuffer.isView(v)) return Array.prototype.slice.call(v);
    if (Array.isArray(v)) { var out = new Array(v.length); for (var i = 0; i < v.length; i++) out[i] = __plain(v[i], depth + 1); return out; }
    return v;
  }
  function __why(e) {
    var text = e && e.name ? e.name + ': ' + e.message : String(e);
    var stack = e && typeof e.stack === 'string' ? e.stack.split('\\n') : [];
    var shown = 0;
    for (var i = 0; i < stack.length && shown < 3; i++) {
      var m = /:(\\d+):\\d+\\)?\\s*$/.exec(stack[i]);
      if (!m) continue;
      var line = Number(m[1]);
      if (line < FIRST || line > LAST) continue;
      text += '\\n  at line ' + (line - FIRST + 1);
      shown++;
    }
    return text;
  }
  self.onmessage = function (ev) {
    var tests = ev.data.tests;
    if (!__f) {
      self.postMessage({ type: 'fatal', message: 'Keep the function named ${name}. The judge calls it by that name.' });
      return;
    }
    for (var i = 0; i < tests.length; i++) {
      self.postMessage({ type: 'start', i: i });
      __log = []; __cap = 0;
      var args = tests[i], res, t0 = performance.now();
      try {
        var r = __f.apply(null, args);
        var ms = performance.now() - t0;
        res = { type: 'done', i: i, ok: true, ms: ms, out: __plain(${expr}, 0), log: __log.join('\\n') };
      } catch (e) {
        res = { type: 'done', i: i, ok: false, ms: performance.now() - t0, error: __why(e), log: __log.join('\\n') };
      }
      try {
        self.postMessage(res);
      } catch (e) {
        self.postMessage({ type: 'done', i: i, ok: false, ms: res.ms, error: 'The function returned a value the judge cannot read. Return numbers, strings, booleans or arrays of them.', log: res.log });
      }
    }
    self.postMessage({ type: 'end' });
  };
  self.postMessage({ type: 'ready' });
})();
`
  return { source: PRELUDE.join('\n') + '\n' + code + '\n' + driver, lineOffset, userLines }
}

/** Messages the program posts while it runs. */
export type JsMessage =
  | { type: 'ready' }
  | { type: 'start'; i: number }
  | { type: 'done'; i: number; ok: boolean; ms: number; out?: unknown; error?: string; log: string }
  | { type: 'fatal'; message: string }
  | { type: 'end' }
