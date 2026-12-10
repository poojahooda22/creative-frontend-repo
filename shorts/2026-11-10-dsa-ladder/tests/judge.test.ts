// Proves the judge itself: that it reports wrong answers, crashes, compile errors and stuck code
// for what they are. Without these, a green problem check would prove nothing.
import { describe, expect, test } from 'vitest'
import { problemById, problems } from '../src/content/index.ts'
import type { Problem } from '../src/content/types.ts'
import { parseJavacOutput } from '../src/judge/java.ts'
import type { RawCase } from '../src/judge/protocol.ts'
import { starterCode } from '../src/judge/starter.ts'
import { compareAnswers, preview } from '../src/judge/values.ts'
import { judgeCase, planCases, STUCK_MS, summarize } from '../src/judge/verdict.ts'
import { runJavaInPage, type PageOutcome } from './support/java-page.ts'
import { runJavaOnJdk, runJsInVm } from './support/run.ts'

function need(id: string): Problem {
  const p = problemById.get(id)
  if (!p) throw new Error(`missing problem ${id}`)
  return p
}

const threeSum = need('lc15')
const sortColors = need('lc75')
const longest = need('lc3')
const compress = need('lc443')

describe('comparing answers', () => {
  test('exact needs the same order', () => {
    expect(compareAnswers('exact', [1, 2], [1, 2])).toBe(true)
    expect(compareAnswers('exact', [2, 1], [1, 2])).toBe(false)
    expect(compareAnswers('exact', -0, 0)).toBe(true)
    expect(compareAnswers('exact', '1', 1)).toBe(false)
  })
  test('anyOrder ignores the outer order only', () => {
    expect(compareAnswers('anyOrder', [3, 1, 2], [1, 2, 3])).toBe(true)
    expect(compareAnswers('anyOrder', [1, 1, 2], [1, 2, 2])).toBe(false)
    expect(compareAnswers('anyOrder', [[2, 1]], [[1, 2]])).toBe(false)
  })
  test('anyOrderNested ignores both orders', () => {
    expect(compareAnswers('anyOrderNested', [[2, 1], [0]], [[0], [1, 2]])).toBe(true)
    expect(compareAnswers('anyOrderNested', [[1, 2]], [[1, 2], [1, 2]])).toBe(false)
    expect(compareAnswers('anyOrderNested', 7, [[1]])).toBe(false)
  })
  test('approx allows a small error', () => {
    expect(compareAnswers('approx', 2.500001, 2.5)).toBe(true)
    expect(compareAnswers('approx', 2.6, 2.5)).toBe(false)
  })
  test('preview shortens long values', () => {
    const text = preview(Array.from({ length: 1000 }, (_, i) => i))
    expect(text).toContain('(1000 items)')
    expect(text.length).toBeLessThan(200)
  })
})

describe('planning a run', () => {
  const own = longest.examples.map((_, i) => `Example ${i + 1}`)
  const withPlatform: Problem = {
    ...longest,
    platform: [
      { site: 'LeetCode', n: 2, args: ['zz'], expected: 1 },
      { site: 'HackerRank', n: 5, args: ['qrs'], expected: 3 },
    ],
  }

  test('platform examples run right after the own examples, on Run and on Submit', () => {
    for (const mode of ['run', 'submit'] as const) {
      const plan = planCases(withPlatform, mode)
      expect(plan.slice(0, own.length).map((c) => c.label)).toEqual(own)
      expect(plan.slice(own.length, own.length + 2)).toEqual([
        { kind: 'example', label: 'LeetCode example 2', args: ['zz'], expected: 1, capMs: STUCK_MS },
        { kind: 'example', label: 'HackerRank example 5', args: ['qrs'], expected: 3, capMs: STUCK_MS },
      ])
    }
    expect(planCases(withPlatform, 'run').length).toBe(own.length + 2)
    expect(planCases(withPlatform, 'submit')[own.length + 2].kind).toBe('test')
  })

  test('a problem without platform examples plans only its own', () => {
    const bare: Problem = { ...longest, platform: undefined }
    expect(planCases(bare, 'run').map((c) => c.label)).toEqual(own)
    expect(planCases(bare, 'submit').length).toBe(own.length + longest.tests.length + longest.scale.length)
  })
})

describe('starter code', () => {
  test('Java keeps the method header', () => {
    expect(starterCode(threeSum, 'java')).toContain('public List<List<Integer>> threeSum(int[] nums) {')
  })
  test('JavaScript names the function and says what an in-place function edits', () => {
    const code = starterCode(sortColors, 'js')
    expect(code).toContain('function sortColors(nums) {')
    expect(code).toContain('edit nums in place')
  })
})

describe('JavaScript judge', () => {
  test('a wrong answer is wrong, with the answer shown', () => {
    const plan = planCases(longest, 'run')
    const raw = runJsInVm(
      longest,
      'function lengthOfLongestSubstring(s) { return s.length; }',
      plan.map((c) => c.args),
    )
    const results = plan.map((c, i) => judgeCase(longest, c, raw[i], c.expected))
    expect(results[0].status).toBe('wrong')
    expect(results[0].actual).toBe(8)
    expect(summarize(results).verdict).toBe('wrong')
  })

  test('a crash reports the line in the learner code', () => {
    const code = 'function lengthOfLongestSubstring(s) {\n  const x = null;\n  return x.length;\n}'
    const [raw] = runJsInVm(longest, code, [['abc']])
    expect(raw.ok).toBe(false)
    expect(raw.error).toContain('TypeError')
    expect(raw.error).toContain('at line 3')
  })

  test('a renamed function is reported, not run', () => {
    expect(() => runJsInVm(longest, 'function other(s) { return 0; }', [['abc']])).toThrow(/lengthOfLongestSubstring/)
  })

  test('printed text is captured per test', () => {
    const code = 'function lengthOfLongestSubstring(s) { console.log("seen", s, [1, 2]); return 0; }'
    const raw = runJsInVm(longest, code, [['ab'], ['cd']])
    expect(raw[0].log).toBe('seen ab [1,2]')
    expect(raw[1].log).toBe('seen cd [1,2]')
  })

  test('code that never returns is stopped and later tests are skipped', () => {
    const code = 'function lengthOfLongestSubstring(s) { while (true) {} }'
    const raw = runJsInVm(longest, code, [['a'], ['b']], 300)
    expect(raw[0].state).toBe('timeout')
    expect(raw[1].state).toBe('skipped')
  })

  test('an in-place problem reads the edited argument, and returning a new array does not count', () => {
    const [edited] = runJsInVm(sortColors, 'function sortColors(nums) { nums.sort(); }', [[[2, 0, 1]]])
    expect(edited.out).toEqual([0, 1, 2])
    const [copied] = runJsInVm(sortColors, 'function sortColors(nums) { return [...nums].sort(); }', [[[2, 0, 1]]])
    expect(copied.out).toEqual([2, 0, 1])
  })

  test('a returned length that does not fit the array is wrong, not a crash of the judge', () => {
    const plan = planCases(compress, 'run')
    const raw = runJsInVm(
      compress,
      'function compress(chars) { return 99; }',
      plan.map((c) => c.args),
    )
    const r = judgeCase(compress, plan[0], raw[0], plan[0].expected)
    expect(r.status).toBe('wrong')
    expect(r.message).toContain('shape')
  })

  test('correct but slow is its own verdict', () => {
    const plan = planCases(sortColors, 'submit')
    const fast = plan.map((c) => ({ state: 'done' as const, ok: true, out: [...(c.args[0] as number[])].sort(), ms: 1, log: '' }))
    const expected = plan.map((c, i) => (c.kind === 'scale' ? fast[i].out : c.expected))
    const slowRaw = fast.map((r, i) => (plan[i].kind === 'scale' ? { ...r, ms: 5000 } : r))
    const results = plan.map((c, i) => judgeCase(sortColors, c, slowRaw[i], expected[i]))
    expect(summarize(results).verdict).toBe('correct')
    const ok = plan.map((c, i) => judgeCase(sortColors, c, fast[i], expected[i]))
    expect(summarize(ok).verdict).toBe('accepted')
  })
})

describe('Java judge', () => {
  test('a compile error points at the learner line', async () => {
    const code = 'class Solution {\n    public int lengthOfLongestSubstring(String s) {\n        int x = "no";\n        return x;\n    }\n}\n'
    const outcome = await runJavaOnJdk(longest, code, [['abc']], [3000])
    expect(outcome.compiled).toBe(false)
    const diagnostics = parseJavacOutput(outcome.compilerOutput)
    expect(diagnostics[0].line).toBe(3)
    expect(diagnostics[0].message).toContain('incompatible types')
  })

  test('a renamed method is a compile error outside the learner code', async () => {
    const code = 'class Solution {\n    public int other(String s) {\n        return 0;\n    }\n}\n'
    const outcome = await runJavaOnJdk(longest, code, [['abc']], [3000])
    expect(outcome.compiled).toBe(false)
    const diagnostics = parseJavacOutput(outcome.compilerOutput)
    expect(diagnostics.some((d) => d.line === null && d.message.includes('cannot find symbol'))).toBe(true)
  })

  test('an exception reports its type and the learner line, and printed text is captured', async () => {
    const code =
      'class Solution {\n    public int lengthOfLongestSubstring(String s) {\n        System.out.println("len " + s.length());\n        int[] a = new int[1];\n        return a[s.length()];\n    }\n}\n'
    const outcome = await runJavaOnJdk(longest, code, [[''], ['abc']], [3000, 3000])
    expect(outcome.compiled).toBe(true)
    expect(outcome.cases[0].ok).toBe(true)
    expect(outcome.cases[0].out).toBe(0)
    expect(outcome.cases[0].log.trim()).toBe('len 0')
    expect(outcome.cases[1].ok).toBe(false)
    expect(outcome.cases[1].error).toContain('ArrayIndexOutOfBoundsException')
    expect(outcome.cases[1].error).toContain('line 5')
  })

  test('code that never returns is stopped at that test', async () => {
    const code = 'class Solution {\n    public int lengthOfLongestSubstring(String s) {\n        while (s.length() == 1) { }\n        return 0;\n    }\n}\n'
    const outcome = await runJavaOnJdk(longest, code, [['ab'], ['a'], ['abc']], [500, 500, 500])
    expect(outcome.cases[0].state).toBe('done')
    expect(outcome.cases[1].state).toBe('timeout')
    expect(outcome.cases[2].state).toBe('skipped')
  }, 30_000)

  test('a wrong answer in any order mode is still wrong', async () => {
    const code = 'class Solution {\n    public List<List<Integer>> threeSum(int[] nums) {\n        return new ArrayList<>();\n    }\n}\n'
    const plan = planCases(threeSum, 'run')
    const outcome = await runJavaOnJdk(
      threeSum,
      code,
      plan.map((c) => c.args),
      plan.map((c) => c.capMs),
    )
    const results = plan.map((c, i) => judgeCase(threeSum, c, outcome.cases[i], c.expected))
    expect(results[0].status).toBe('wrong')
    expect(results[1].status).toBe('pass')
  })

  test('characters and strings survive the round trip', async () => {
    const code = 'class Solution {\n    public int compress(char[] chars) {\n        chars[0] = \'"\';\n        return 1;\n    }\n}\n'
    const outcome = await runJavaOnJdk(compress, code, [[['a', '\\', ' ']]], [3000])
    expect(outcome.cases[0].out).toEqual([1, ['"', '\\', ' ']])
  })
})

/** The cases of a run that compiled. A refusal fails the test with the compiler's own words. */
function compiledCases(outcome: PageOutcome): RawCase[] {
  if (!outcome.compiled) throw new Error(`the page's compiler refused it:\n${outcome.text}`)
  return outcome.cases
}

/** What the page's compiler said when it refused the code. A program that compiled fails the test. */
function refusal(outcome: PageOutcome): Extract<PageOutcome, { compiled: false }> {
  if (outcome.compiled) throw new Error("the page's compiler accepted it")
  return outcome
}

const java = (...lines: string[]): string => `${lines.join('\n')}\n`

// The same checks as the block above, for the Java the published page runs: no JDK, the page's own compiler.
describe("Java judge, the page's own compiler", () => {
  test('a compile error points at the learner line', () => {
    const code = java('class Solution {', '    public int lengthOfLongestSubstring(String s) {', '        int x = "no";', '        return x;', '    }', '}')
    const refused = refusal(runJavaInPage(longest, code, [['abc']]))
    expect(refused.diagnostics[0].line).toBe(3)
    expect(refused.diagnostics[0].message).toContain('incompatible types')
    expect(refused.text).toContain('Solution.java:3: error:')
  })

  test('a renamed method is a compile error outside the learner code', () => {
    const code = java('class Solution {', '    public int other(String s) {', '        return 0;', '    }', '}')
    const refused = refusal(runJavaInPage(longest, code, [['abc']]))
    expect(refused.diagnostics[0].line).toBeNull()
    expect(refused.diagnostics[0].message).toContain('cannot find symbol')
    expect(refused.diagnostics[0].message).toContain('lengthOfLongestSubstring(String s)')
  })

  test('the right name with other parameter types is refused, not called', () => {
    const code = java('class Solution {', '    public int lengthOfLongestSubstring(char[] s) {', '        return 0;', '    }', '}')
    const refused = refusal(runJavaInPage(longest, code, [['abc']]))
    expect(refused.diagnostics[0].line).toBeNull()
    expect(refused.diagnostics[0].message).toContain('cannot find symbol')
  })

  test('a missing Solution class is named', () => {
    const code = java('class Answer {', '    public int lengthOfLongestSubstring(String s) {', '        return 0;', '    }', '}')
    expect(refusal(runJavaInPage(longest, code, [['abc']])).diagnostics[0].message).toContain('class Solution')
  })

  test('an exception reports its type and the learner line, and printed text is captured', () => {
    const code = java(
      'class Solution {',
      '    public int lengthOfLongestSubstring(String s) {',
      '        System.out.println("len " + s.length());',
      '        int[] a = new int[1];',
      '        return a[s.length()];',
      '    }',
      '}',
    )
    const cases = compiledCases(runJavaInPage(longest, code, [[''], ['abc']]))
    expect(cases[0].ok).toBe(true)
    expect(cases[0].out).toBe(0)
    expect(cases[0].log).toBe('len 0')
    expect(cases[1].ok).toBe(false)
    expect(cases[1].error).toContain('ArrayIndexOutOfBoundsException: Index 3 out of bounds for length 1')
    expect(cases[1].error).toContain('at lengthOfLongestSubstring, line 5')
    expect(cases[1].log).toBe('len 3')
  })

  test('an exception thrown in a helper lists the calls that led to it', () => {
    const code = java(
      'class Solution {',
      '    private int pick(int[] a, int i) {',
      '        return a[i];',
      '    }',
      '    public int lengthOfLongestSubstring(String s) {',
      '        int[] a = new int[2];',
      '        return pick(a, s.length());',
      '    }',
      '}',
    )
    const cases = compiledCases(runJavaInPage(longest, code, [['abc']]))
    expect(cases[0].error).toContain('at pick, line 3')
    expect(cases[0].error).toContain('at lengthOfLongestSubstring, line 7')
  })

  test('a null reference is a NullPointerException at the learner line', () => {
    const code = java('class Solution {', '    public int lengthOfLongestSubstring(String s) {', '        String t = null;', '        return t.length();', '    }', '}')
    const cases = compiledCases(runJavaInPage(longest, code, [['abc']]))
    expect(cases[0].ok).toBe(false)
    expect(cases[0].error).toContain('NullPointerException')
    expect(cases[0].error).toContain('line 4')
  })

  test('endless recursion is a StackOverflowError, and the next test still runs', () => {
    const code = java(
      'class Solution {',
      '    private int down(int n) {',
      '        return n == 0 ? down(n) + 1 : 0;',
      '    }',
      '    public int lengthOfLongestSubstring(String s) {',
      '        return down(s.length()) + s.length();',
      '    }',
      '}',
    )
    const cases = compiledCases(runJavaInPage(longest, code, [[''], ['ab']]))
    expect(cases[0].ok).toBe(false)
    expect(cases[0].error).toContain('StackOverflowError')
    expect(cases[1].ok).toBe(true)
    expect(cases[1].out).toBe(2)
  })

  test('code that never returns is stopped at that test', () => {
    const code = java('class Solution {', '    public int lengthOfLongestSubstring(String s) {', '        while (s.length() == 1) { }', '        return 0;', '    }', '}')
    const cases = compiledCases(runJavaInPage(longest, code, [['ab'], ['a'], ['abc']], 500))
    expect(cases[0].state).toBe('done')
    expect(cases[1].state).toBe('timeout')
    expect(cases[2].state).toBe('skipped')
  })

  test('a wrong answer in any order mode is still wrong', () => {
    const code = java('class Solution {', '    public List<List<Integer>> threeSum(int[] nums) {', '        return new ArrayList<>();', '    }', '}')
    const plan = planCases(threeSum, 'run')
    const cases = compiledCases(
      runJavaInPage(
        threeSum,
        code,
        plan.map((c) => c.args),
      ),
    )
    const results = plan.map((c, i) => judgeCase(threeSum, c, cases[i], c.expected))
    expect(results[0].status).toBe('wrong')
    expect(results[1].status).toBe('pass')
  })

  test('characters and strings survive the round trip', () => {
    const code = java('class Solution {', '    public int compress(char[] chars) {', "        chars[0] = '\"';", '        return 1;', '    }', '}')
    const cases = compiledCases(runJavaInPage(compress, code, [[['a', '\\', ' ']]]))
    expect(cases[0].out).toEqual([1, ['"', '\\', ' ']])
  })

  test('an in-place problem reads the edited argument, and sorting a copy does not count', () => {
    const edited = java('class Solution {', '    public void sortColors(int[] nums) {', '        Arrays.sort(nums);', '    }', '}')
    expect(compiledCases(runJavaInPage(sortColors, edited, [[[2, 0, 1]]]))[0].out).toEqual([0, 1, 2])
    const copied = java('class Solution {', '    public void sortColors(int[] nums) {', '        int[] copy = nums.clone();', '        Arrays.sort(copy);', '    }', '}')
    expect(compiledCases(runJavaInPage(sortColors, copied, [[[2, 0, 1]]]))[0].out).toEqual([2, 0, 1])
  })

  test('a returned list of lists arrives as plain values', () => {
    const code = java(
      'class Solution {',
      '    public List<List<Integer>> threeSum(int[] nums) {',
      '        List<List<Integer>> out = new ArrayList<>();',
      '        out.add(Arrays.asList(nums[0], nums[1]));',
      '        out.add(new LinkedList<>(List.of(7)));',
      '        return out;',
      '    }',
      '}',
    )
    expect(compiledCases(runJavaInPage(threeSum, code, [[[4, -5, 6]]]))[0].out).toEqual([[4, -5], [7]])
  })

  test('a test that prints without end keeps only the start of the text', () => {
    const code = java(
      'class Solution {',
      '    public int lengthOfLongestSubstring(String s) {',
      '        for (int i = 0; i < 100000; i++) System.out.println("row " + i);',
      '        return 0;',
      '    }',
      '}',
    )
    const cases = compiledCases(runJavaInPage(longest, code, [['a']]))
    expect(cases[0].ok).toBe(true)
    expect(cases[0].log.startsWith('row 0\nrow 1\n')).toBe(true)
    expect(cases[0].log).toContain('(output cut)')
    expect(cases[0].log.length).toBeLessThan(4100)
  })

  test('a slip carried over from another language gets one line of help after the compiler\'s own words', () => {
    const said = (...body: string[]): string => {
      const code = java('class Solution {', '    public int lengthOfLongestSubstring(String s) {', ...body.map((l) => `        ${l}`), '    }', '}')
      return refusal(runJavaInPage(longest, code, [])).diagnostics[0].message
    }
    const help = (message: string): string => message.split('\n').slice(-1)[0]
    // The first line stays javac's, word for word.
    expect(said('return [];').split('\n')[0]).toBe('illegal start of expression')
    expect(help(said('return [];'))).toContain('new int[0]')
    expect(said('Interger x = 1;', 'return x;').split('\n')[0]).toBe('cannot find symbol')
    expect(help(said('Interger x = 1;', 'return x;'))).toBe('Did you mean Integer?')
    expect(help(said('Map<String, Integer> m = new HashMap<>();', 'return m.has(s) ? 1 : 0;'))).toBe('A Java Map asks with containsKey(key).')
    expect(help(said('List<Integer> list = new ArrayList<>();', 'list.push(1);', 'return 0;'))).toBe('A Java List adds at the end with add(value).')
    expect(help(said('return s.lenght();'))).toBe('Did you mean length?')
    expect(help(said('return s.length;'))).toBe('length is a method here. Write it with brackets: length()')
    expect(help(said('int[] a = new int[2];', 'return a.length();'))).toContain('a.length')
    expect(help(said('int total = 0;', 'return totl;'))).toBe('Did you mean total?')
    // Nothing close: no guess is offered, and a one-letter name is never guessed at.
    expect(said('return zzzqqq;').split('\n').length).toBe(3)
    expect(said('int i = 0;', 'return j;').split('\n').length).toBe(3)
    // A real Java method this page lacks is called the page's gap, not the learner's mistake.
    expect(help(said('return s.codePointCount(0, 1);'))).toContain("only part of Java's library")
  })

  test('endless recursion is reported at the line that makes the call, as the JVM reports it', () => {
    const code = java(
      'class Solution {',
      '    private int down(int n) {',
      '        int next = n + 1;',
      '        return down(next) + 1;',
      '    }',
      '    public int lengthOfLongestSubstring(String s) {',
      '        return down(0);',
      '    }',
      '}',
    )
    const cases = compiledCases(runJavaInPage(longest, code, [['a']]))
    expect(cases[0].error).toContain('StackOverflowError\n  at down, line 4')
  })

  // The starter is an empty method, as on LeetCode. javac accepts it only when the method returns nothing.
  test('the untouched starter is refused for its missing return and nothing else, for every problem', () => {
    const odd = problems.flatMap((p) => {
      const outcome = runJavaInPage(p, starterCode(p, 'java'), [])
      if (p.signature.returns === 'void') return outcome.compiled ? [] : [`${p.id}: ${outcome.text}`]
      if (outcome.compiled) return [`${p.id}: compiled with no return statement`]
      const first = outcome.diagnostics[0]
      return first.line === 4 && first.message === 'missing return statement' ? [] : [`${p.id}: ${outcome.text}`]
    })
    expect(odd).toEqual([])
  })
})
