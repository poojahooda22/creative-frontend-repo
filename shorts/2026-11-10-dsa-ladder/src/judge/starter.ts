// The code a learner starts from, generated from the problem's signature so both languages always match it.
import type { Lang, Problem, ValueType } from '../content/types.ts'
import { javaMethodHeader } from './java.ts'

const JS_TYPE: Record<ValueType | 'void', string> = {
  int: 'number',
  long: 'number',
  double: 'number',
  boolean: 'boolean',
  char: 'string',
  String: 'string',
  'int[]': 'number[]',
  'char[]': 'string[]',
  'String[]': 'string[]',
  'int[][]': 'number[][]',
  'char[][]': 'string[][]',
  'List<Integer>': 'number[]',
  'List<String>': 'string[]',
  'List<List<Integer>>': 'number[][]',
  'List<List<String>>': 'string[][]',
  void: 'void',
}

export function starterCode(problem: Problem, lang: Lang): string {
  const { name, params, returns } = problem.signature
  if (lang === 'java') {
    return `class Solution {\n    ${javaMethodHeader(problem)} {\n        \n    }\n}\n`
  }
  const answer = problem.answer ?? { from: 'return' }
  const doc = params.map((p) => ` * @param {${JS_TYPE[p.type]}} ${p.name}`)
  if (returns === 'void') {
    const edited = answer.from === 'return' ? '' : `, edit ${params[answer.index].name} in place`
    doc.push(` * @return {void} nothing${edited}`)
  } else {
    doc.push(` * @return {${JS_TYPE[returns]}}`)
  }
  return `/**\n${doc.join('\n')}\n */\nfunction ${name}(${params.map((p) => p.name).join(', ')}) {\n  \n}\n`
}
