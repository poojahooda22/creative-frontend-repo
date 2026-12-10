# Adding problems

A problem is one object of type `Problem` (see `types.ts`). `problems/core.ts` holds five finished ones that between them use every feature; copy their style and their level of care.

## Where things go

- One file per batch in `src/content/problems/`, exporting `problems: Problem[]`.
- Learning order lives in `order.ts`, pattern groups in `concepts.ts`, production notes in `production/`.
- When you are asked to fill one problem file, edit only that file. If a value type or generator is missing, say so instead of changing shared code.

## Check your work

From the short's folder:

```
LADDER_ONLY=lc11,lc167 pnpm exec vitest run tests/content.test.ts
npx tsc -p tsconfig.app.json --noEmit
```

The first command proves five things for the listed ids: the data is complete, the JavaScript reference passes every test, the Java reference passes every test on the real JDK and again through the page's own Java compiler, and the `slow` solution passes the correctness tests but fails an efficiency test. Fix the data or the solution, never the test. Type errors in another problem file are someone else's work in progress; leave them.

After adding problems or changing their links, rebuild the two generated files from the short's folder:

```
node scripts/build-platform-cases.mjs
node scripts/build-evidence.mjs
```

The first writes `platform-cases.ts`: every worked example the linked statements show, which Run and Submit execute after the problem's own. It ends with exit code 1 when an example needs a decision in `scripts/platform-cases.manual.json`. The second fills the "Asked at" data. Then run the whole suite once: `pnpm exec vitest run`.

A Java reference that the page's compiler refuses is a gap in the compiler (`src/javac/`), not a reason to rewrite the solution. Say so instead of working around it.

Several people may run checks at once, so a timing failure can be noise. Rerun once before you change anything, and keep reference solutions far below the limit.

## Rules

1. **Original wording.** Write the task in your own plain words. Do not copy a statement from LeetCode, GeeksforGeeks or HackerRank. The title is the platform's title.
2. **Plain ASCII only.** No curly quotes, no dashes other than `-`, no arrows, no special comparison signs. Write `<=`, `n^2`, `2^31 - 1`. No tabs.
3. **Plain sentences.** Short and direct. Say exactly what is returned.
4. **`statement`**: two to four short paragraphs, one array entry each. Put identifiers in backticks. State any "any order" or "in place" rule. If the judge reads something unusual, say so (see `lc443`).
5. **`examples`**: two or three small ones, with `explain` when the answer is not obvious. Run executes exactly these.
6. **`constraints`**: must cover the largest input your efficiency tests build.
7. **`signature`**: use the platform's Java method name and parameter names when its types are supported. Supported types: `int`, `long`, `double`, `boolean`, `char`, `String`, `int[]`, `char[]`, `String[]`, `int[][]`, `char[][]`, `List<Integer>`, `List<String>`, `List<List<Integer>>`, `List<List<String>>`, and `void` as a return. Use `long` where an answer can pass 2^31 - 1. A function that edits an argument in place returns `void` and sets `answer: { from: 'arg', index }`.
8. **Comparison**: `exact` by default. Use `anyOrder` or `anyOrderNested` when the platform accepts any order, `check` when several different answers are valid, and `view` when only part of an edited array counts.
9. **`tests`**: five to nine hidden tests. Each has a `note` naming the edge it covers: smallest input, duplicates, negatives, already sorted, values near the `int` limits, and so on. Write `expected` by hand; the build checks it against both reference solutions.
10. **`scale`**: one to three large inputs built with the generator `g`. Pick n so the target solution finishes far below the limit (1000 ms unless `limitMs` is set) in both languages, while the slower ladder step takes several times the limit. As a guide: O(n) against O(n^2), n = 100,000 to 200,000. O(n log n) against O(n^2), n = 100,000. O(n^2) against O(n^3), n = 2,000 to 3,000. Keep answers small (under about 200,000 numbers) and keep sums inside `int` unless the signature uses `long`.
11. **`slow`**: a correct JavaScript solution at the complexity of an earlier ladder step, the one the efficiency tests are meant to reject. Leave it out only when no meaningfully slower approach exists.
12. **`ladder`**: two to four steps, from the first approach that works to the best. The last step's `time` must start with `target.time`. `idea` names the technique in one or two sentences, without code.
13. **`hints`**: two or three questions or nudges, never the whole method.
14. **`why`**: two to four sentences on why the best approach is correct. Name the fact that stays true, not the steps.
15. **`solutions.java`**: `class Solution` with exactly the method header from the signature. `java.util.*` is imported for you. Use arrays, strings, `StringBuilder` and `ArrayList`, plus the one tool named in `needs` if any. Comment the two or three lines that carry the idea.
16. **`solutions.js`**: a function declaration with the same name. Plain JavaScript with no backticks and no `${`, because the code sits inside a `String.raw` template.
17. **`needs`**: set it when the best solution uses one tool beyond arrays, strings and ArrayList: `HashMap`, `HashSet`, `deque`, `stack` or `heap`.

## Things that bite

- Java `int` overflows silently. Use `long` for sums and products that can pass 2^31 - 1.
- Compare `Integer` objects with `.equals`, not `==`.
- JavaScript sorts numbers as text unless you pass a comparator.
- JavaScript division is not integer division. Use `Math.floor` or `Math.trunc`.
- A test's `args` must not rely on being reused: every run gets a fresh copy.

## Generator methods

`g.int(lo, hi)`, `g.ints(n, lo, hi)`, `g.sorted(n, lo, hi)`, `g.increasing(n, start, maxGap)`, `g.perm(n)`, `g.shuffle(array)`, `g.str(n, alphabet?)`, `g.matrix(rows, cols, lo, hi)`, `g.pick(array)`, `g.next()`. The seed is fixed per problem and test, so both languages get the same input on every run.
