// Rebuilds src/content/platform-cases.ts: the worked examples that each linked platform shows in its
// own statement, converted to this page's `args` and `expected`. Run it after adding problems or links:
//
//   node scripts/build-platform-cases.mjs                 rebuild the file and print the report
//   node scripts/build-platform-cases.mjs --refresh       download every statement again first
//   node scripts/build-platform-cases.mjs --show lc443    print what the statements of some ids hold; write nothing
//
// Where the statements come from:
//   LeetCode       the public mirror github.com/doocs/leetcode (README_EN.md). leetcode.com refuses
//                  automated reads, so it is never requested. The mirror names a problem's folder
//                  after its number and title. A problem whose title here differs from the mirror's
//                  has its folder looked up through the GitHub API, which allows 60 unsigned calls
//                  an hour: a run that fails with "403 rate limit exceeded" works an hour later.
//   GeeksforGeeks  the practice API, one problem by slug.
//   HackerRank     the REST endpoint that serves one challenge.
//
// It reads only text over HTTPS. Nothing downloaded is executed, and no statement is written into the
// repository: downloads are cached under the system temp folder, and only example inputs and outputs
// reach the generated file. Requests carry a generic client name and nothing about who runs this.
//
// scripts/platform-cases.manual.json holds what cannot be converted mechanically, keyed by problem id:
//   cases    values written by hand for one example: `expected`, `args`, or both. Whatever is left out
//            is still converted from the statement. `why` says what stopped the conversion.
//   leftOut  examples that must not run here, each with the reason in `why`.
// Every entry names its `site` and `n`, the example's number on that site. HackerRank shows stdin text
// and prose, so all of its examples are listed by hand, numbered in the order the statement shows
// them, and `from` says which part of the statement each one is. Hand-written arguments must appear in
// the downloaded statement. An example with no decision ends the run with exit code 1.
//
// This script never runs a solution. tests/content.test.ts runs every case in the generated file
// through both reference solutions.
import { createHash } from 'node:crypto'
import { existsSync, mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const OUT_FILE = join(root, 'src', 'content', 'platform-cases.ts')
const MANUAL_FILE = join(root, 'scripts', 'platform-cases.manual.json')
const CACHE_DIR = join(tmpdir(), 'platform-statements-cache')
const LEETCODE_MIRROR = 'doocs/leetcode'
const USER_AGENT = 'Mozilla/5.0 (compatible; statement-examples-build)'

// ---------------------------------------------------------------------------------------------
// Command line

function readFlags(argv) {
  const flags = { refresh: false, show: null }
  for (let i = 0; i < argv.length; i++) {
    if (argv[i] === '--refresh') flags.refresh = true
    else if (argv[i] === '--show' && argv[i + 1] && !argv[i + 1].startsWith('--')) flags.show = argv[++i].split(',').map((s) => s.trim())
    else throw new Error(`Unknown or incomplete option "${argv[i]}". Options: --refresh, --show <id,id>`)
  }
  return flags
}

const flags = readFlags(process.argv.slice(2))

// ---------------------------------------------------------------------------------------------
// Downloads

async function get(url, accept) {
  const res = await fetch(url, { headers: { 'User-Agent': USER_AGENT, Accept: accept }, signal: AbortSignal.timeout(30_000) })
  if (!res.ok) throw Object.assign(new Error(`${res.status} ${res.statusText} for ${url}`), { status: res.status })
  return res.text()
}

/** What this run has asked for so far, by URL. A folder listing serves many problems and is fetched once. */
const downloads = new Map()

/**
 * The text at a URL: from the temp-folder cache when it is there, from the network otherwise.
 * One URL is downloaded at most once in a run, with --refresh too, and a failure is not tried again.
 */
function cached(url, accept) {
  if (!downloads.has(url)) downloads.set(url, load(url, accept))
  return downloads.get(url)
}

/** Where this run's text came from. The report says so, because a cache that is never refreshed hides a statement that changed. */
const sources = { downloaded: 0, cached: 0, oldest: Date.now() }

async function load(url, accept) {
  const file = join(CACHE_DIR, `${createHash('sha256').update(url).digest('hex').slice(0, 32)}.txt`)
  if (!flags.refresh && existsSync(file)) {
    sources.cached++
    sources.oldest = Math.min(sources.oldest, statSync(file).mtimeMs)
    return readFileSync(file, 'utf8')
  }
  const text = await get(url, accept)
  sources.downloaded++
  mkdirSync(CACHE_DIR, { recursive: true })
  writeFileSync(file, text)
  return text
}

const slugOf = (url) => url.replace(/\/+$/, '').split('/').pop()

// ---------------------------------------------------------------------------------------------
// Problems, read from the problem files' text

function readProblems() {
  const dir = join(root, 'src', 'content', 'problems')
  const found = []
  for (const file of readdirSync(dir)
    .filter((f) => f.endsWith('.ts'))
    .sort()) {
    const text = readFileSync(join(dir, file), 'utf8')
    const ids = [...text.matchAll(/^\s{4}id: '([^']+)',$/gm)]
    ids.forEach((m, i) => {
      const id = m[1]
      const body = text.slice(m.index, i + 1 < ids.length ? ids[i + 1].index : text.length)
      const head = body.slice(0, body.indexOf('statement:'))
      const title = /^\s{4}title: (?:'((?:[^'\\]|\\.)*)'|"((?:[^"\\]|\\.)*)"),$/m.exec(head)
      if (!title) throw new Error(`${id}: no title found in ${file}`)
      const links = [...head.matchAll(/site: '([^']+)',\s*url: '([^']+)'/g)].map((l) => ({ site: l[1], url: l[2] }))
      const sig = /^\s{4}signature: \{\s*name: '([^']+)',\s*params: \[([\s\S]*?)\],\s*returns: '([^']+)',?\s*\},$/m.exec(body)
      if (!sig) throw new Error(`${id}: no signature found in ${file}`)
      const params = [...sig[2].matchAll(/\{ name: '([^']+)', type: '([^']+)' \}/g)].map((p) => ({ name: p[1], type: p[2] }))
      const answer = /^\s{4}answer: \{ from: '(\w+)'(?:, index: (\d+))? \},$/m.exec(body)
      found.push({
        id,
        title: (title[1] ?? title[2]).replace(/\\(.)/g, '$1'),
        links,
        params,
        returns: sig[3],
        answer: answer ? { from: answer[1], index: Number(answer[2] ?? 0) } : { from: 'return' },
        hasView: /^\s{4}view: /m.test(body),
      })
    })
  }
  return found
}

// ---------------------------------------------------------------------------------------------
// Statements

const ENTITIES = { nbsp: ' ', lt: '<', gt: '>', amp: '&', quot: '"', apos: "'", ldquo: '"', rdquo: '"', lsquo: "'", rsquo: "'", minus: '-' }

function decodeEntities(text) {
  return text.replace(/&(#x[0-9a-f]+|#\d+|[a-z0-9]+);/gi, (whole, code) => {
    if (code[0] !== '#') return ENTITIES[code.toLowerCase()] ?? whole
    const point = code[1].toLowerCase() === 'x' ? parseInt(code.slice(2), 16) : parseInt(code.slice(1), 10)
    return point === 160 ? ' ' : String.fromCodePoint(point)
  })
}

/** Marks the end of a paragraph or block, so text after it is never read as part of a value. */
const BREAK = String.fromCharCode(0)

/** The typographic double quotes U+201C and U+201D. Around a value they mean the same as straight ones. */
const CURLY_QUOTES = new RegExp(`[${String.fromCharCode(0x201c, 0x201d)}]`, 'g')

function htmlToText(html) {
  const text = html
    .replace(/<(style|script|svg)\b[\s\S]*?<\/\1>/gi, '')
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<\/(p|pre|div|li|ul|ol|h\d|table|tr)>/gi, BREAK)
    // A raised or lowered figure stays marked, so 2 to the power 31 is never read as the number 231.
    .replace(/<sup\b[^>]*>/gi, '^')
    .replace(/<sub\b[^>]*>/gi, '_')
    .replace(/<[^>]+>/g, '')
  return decodeEntities(text).replace(/\r/g, '').replace(CURLY_QUOTES, '"')
}

const plain = (text) => text.replaceAll(BREAK, '\n')

const LABEL = /\b(?:Example\s+(\d+)\s*:|(Input|Output|Explanation|Explaination|Note)\s*:)/g

/** A value's text: from `from` to the next label or the end of its block, whichever comes first. */
function valueText(text, from, nextLabelAt) {
  let end = nextLabelAt ?? text.length
  let start = from
  // The value may sit in the paragraph after its label.
  while (start < end && (text[start] === BREAK || /\s/.test(text[start]))) start++
  const stop = text.indexOf(BREAK, start)
  if (stop !== -1 && stop < end) end = stop
  return text.slice(start, end).trim()
}

/**
 * The examples in a statement's HTML: each `Input:` with the `Output:` that follows it, as raw text.
 * `n` is the number in the "Example N:" heading above it, or its place in the statement when the
 * site does not number its examples.
 */
function examplesIn(html) {
  const text = htmlToText(html)
  const labels = [...text.matchAll(LABEL)].map((m) => ({ name: m[2] ?? 'Example', number: m[1] ? Number(m[1]) : null, at: m.index, end: m.index + m[0].length }))
  const examples = []
  let heading = null
  labels.forEach((label, i) => {
    if (label.name === 'Example') {
      // A heading that reached the next heading without an input is still an example the statement shows.
      if (heading !== null) examples.push({ n: heading, input: null, output: null })
      heading = label.number
      return
    }
    if (label.name !== 'Input') return
    const n = heading ?? (examples.length > 0 ? examples[examples.length - 1].n + 1 : 1)
    heading = null
    const next = labels[i + 1]
    if (next?.name === 'Output') examples.push({ n, input: plain(text.slice(label.end, next.at)).trim(), output: valueText(text, next.end, labels[i + 2]?.at) })
    else examples.push({ n, input: valueText(text, label.end, next?.at), output: null })
  })
  if (heading !== null) examples.push({ n: heading, input: null, output: null })
  examples.forEach((e, i) => {
    if (i > 0 && e.n <= examples[i - 1].n) throw new Error(`the statement's examples are numbered out of order (${examples.map((x) => x.n).join(', ')})`)
  })
  return { examples, text: plain(text) }
}

async function leetcodeStatement(problem, url) {
  const number = /^lc(\d+)$/.exec(problem.id)?.[1]
  if (!number) throw new Error(`cannot tell the LeetCode number from the id "${problem.id}"`)
  const low = Math.floor(Number(number) / 100) * 100
  const range = `${String(low).padStart(4, '0')}-${String(low + 99).padStart(4, '0')}`
  const prefix = `${number.padStart(4, '0')}.`
  const readmeIn = (folder) => `https://raw.githubusercontent.com/${LEETCODE_MIRROR}/main/${['solution', range, folder, 'README_EN.md'].map(encodeURIComponent).join('/')}`
  // The mirror names a problem's folder after its number and title, so the address is known as long
  // as our title is the platform's. Only when that misses is the folder looked up, with one API call.
  let readme
  try {
    readme = await cached(readmeIn(prefix + problem.title), 'text/plain')
  } catch (e) {
    if (e?.status !== 404) throw e
    const listing = JSON.parse(await cached(`https://api.github.com/repos/${LEETCODE_MIRROR}/contents/solution/${range}`, 'application/vnd.github+json'))
    if (!Array.isArray(listing)) throw new Error(`the mirror did not list its folder solution/${range}`)
    const folder = listing.find((entry) => entry.type === 'dir' && entry.name.startsWith(prefix))
    if (!folder) throw new Error(`the mirror has no folder for problem ${number}`)
    readme = await cached(readmeIn(folder.name), 'text/plain')
  }
  const title = /^# \[[^\]]*\]\(https:\/\/leetcode\.com\/problems\/([^)/]+)\/?\)/m.exec(readme)
  if (!title || title[1] !== slugOf(url)) throw new Error(`the mirror's problem ${number} is "${title?.[1] ?? 'unknown'}", not "${slugOf(url)}"`)
  const from = readme.indexOf('<!-- description:start -->')
  const to = readme.indexOf('<!-- description:end -->')
  if (from === -1 || to === -1) throw new Error(`the mirror's page for problem ${number} has no description block`)
  return { byHand: false, ...examplesIn(readme.slice(from, to)) }
}

async function geeksforgeeksStatement(_problem, url) {
  const slug = slugOf(url.replace(/\/1\/?$/, ''))
  const body = JSON.parse(await cached(`https://practiceapi.geeksforgeeks.org/api/vr/problems/${slug}/`, 'application/json'))
  const html = body?.results?.problem_question
  if (typeof html !== 'string') throw new Error(`the practice API returned no statement for "${slug}"`)
  return { byHand: false, ...examplesIn(html) }
}

async function hackerrankStatement(_problem, url) {
  const slug = slugOf(url.replace(/\/problem\/?$/, ''))
  const model = JSON.parse(await cached(`https://www.hackerrank.com/rest/contests/master/challenges/${slug}`, 'application/json'))?.model
  if (typeof model?.body_html !== 'string' || typeof model?.problem_statement !== 'string') throw new Error(`HackerRank returned no statement for "${slug}"`)
  // The page text has the samples; the statement's source text has the numbers of its worked examples,
  // which the page draws as pictures.
  const samples = [...model.body_html.matchAll(/class=['"]challenge_sample_input['"]/g)].length
  return { byHand: true, examples: [], samples, text: `${model.problem_statement}\n${plain(htmlToText(model.body_html))}` }
}

const LOADERS = { LeetCode: leetcodeStatement, GeeksforGeeks: geeksforgeeksStatement, HackerRank: hackerrankStatement }

// ---------------------------------------------------------------------------------------------
// Values: from the text a statement shows to the JSON shapes the judge uses

/** Reads one value written the way statements write them: numbers, "strings", true, false and [lists]. */
function parseValue(text) {
  let pos = 0
  const skip = () => {
    while (pos < text.length && /\s/.test(text[pos])) pos++
  }
  const value = () => {
    skip()
    if (text[pos] === '[') {
      pos++
      const items = []
      skip()
      if (text[pos] === ']') {
        pos++
        return items
      }
      for (;;) {
        items.push(value())
        skip()
        const c = text[pos++]
        if (c === ']') return items
        if (c !== ',') throw new Error('a list is not closed')
      }
    }
    if (text[pos] === '"') {
      let end = pos + 1
      while (end < text.length && text[end] !== '"') end += text[end] === '\\' ? 2 : 1
      if (end >= text.length) throw new Error('a string is not closed')
      const literal = text.slice(pos, end + 1)
      pos = end + 1
      return JSON.parse(literal)
    }
    const word = /^(?:-?\d+(?:\.\d+)?|true|false)(?![\w.])/.exec(text.slice(pos))
    if (!word) throw new Error('not a number, a quoted string, true, false or a list')
    pos += word[0].length
    return word[0] === 'true' ? true : word[0] === 'false' ? false : Number(word[0])
  }
  const result = value()
  skip()
  if (pos !== text.length) throw new Error('there is more text after the value')
  return result
}

const ITEM_TYPE = {
  'int[]': 'int',
  'char[]': 'char',
  'String[]': 'String',
  'int[][]': 'int[]',
  'char[][]': 'char[]',
  'List<Integer>': 'int',
  'List<String>': 'String',
  'List<List<Integer>>': 'int[]',
  'List<List<String>>': 'String[]',
}

/** Checks that a parsed value has the shape of a type and returns it. A Java char is a one-character string; lists are arrays. */
function fit(value, type) {
  if (type in ITEM_TYPE) {
    if (!Array.isArray(value)) throw new Error(`${type} needs a list`)
    return value.map((item) => fit(item, ITEM_TYPE[type]))
  }
  const ok =
    type === 'int'
      ? Number.isInteger(value) && value >= -2147483648 && value <= 2147483647
      : type === 'long'
        ? Number.isSafeInteger(value)
        : type === 'double'
          ? typeof value === 'number' && Number.isFinite(value)
          : type === 'boolean'
            ? typeof value === 'boolean'
            : type === 'char'
              ? typeof value === 'string' && value.length === 1
              : type === 'String'
                ? typeof value === 'string'
                : null
  if (ok === null) throw new Error(`unknown type ${type}`)
  if (!ok) throw new Error(`${JSON.stringify(value)} is not ${type === 'int' ? 'an' : 'a'} ${type}`)
  return value
}

/** GeeksforGeeks writes some strings without quotes. One bare word where a string belongs is taken as it stands. */
const isBareString = (text, type) => type === 'String' && /^[^\s"'[\],]+$/.test(text)

function readAs(text, type) {
  if (isBareString(text, type)) return text
  return fit(parseValue(text), type)
}

/** Splits `nums = [2,7], target = 9` into named pieces. Commas and line breaks inside lists and strings do not split. */
function splitPairs(text) {
  const pieces = []
  let depth = 0
  let quoted = false
  let start = 0
  for (let i = 0; i <= text.length; i++) {
    const c = text[i]
    if (i === text.length || (!quoted && depth === 0 && (c === ',' || c === '\n'))) {
      const piece = text.slice(start, i).trim()
      if (piece) pieces.push(piece)
      start = i + 1
    } else if (quoted) {
      if (c === '\\') i++
      else if (c === '"') quoted = false
    } else if (c === '"') quoted = true
    else if (c === '[') depth++
    else if (c === ']') depth--
  }
  return pieces.map((piece) => {
    const named = /^([A-Za-z_]\w*)(?:\[\])*\s*=\s*([\s\S]+)$/.exec(piece)
    return named ? { name: named[1], text: named[2] } : { name: null, text: piece }
  })
}

/**
 * The arguments of one example. A value goes to the parameter with its name; values whose names are
 * not ours fill the parameters that are left, in the order the statement gives them.
 */
function convertArgs(problem, input) {
  if (input === null) throw new Error('the example has no "Input:" line')
  const pairs = splitPairs(input)
  const { params } = problem
  if (pairs.length !== params.length) throw new Error(`the input has ${pairs.length} value${pairs.length === 1 ? '' : 's'} and the function takes ${params.length}`)
  const slots = params.map(() => null)
  const unnamed = []
  for (const pair of pairs) {
    let at = params.findIndex((p, i) => slots[i] === null && p.name === pair.name)
    if (at === -1 && pair.name !== null) at = params.findIndex((p, i) => slots[i] === null && p.name.toLowerCase() === pair.name.toLowerCase())
    if (at === -1) unnamed.push(pair)
    else slots[at] = pair
  }
  const renamed = []
  for (const pair of unnamed) {
    const at = slots.indexOf(null)
    slots[at] = pair
    if (pair.name !== null) renamed.push(`${pair.name} -> ${params[at].name}`)
  }
  const args = slots.map((pair, i) => {
    try {
      return readAs(pair.text, params[i].type)
    } catch (e) {
      throw new Error(`${params[i].name}: ${e.message}`)
    }
  })
  return { args, renamed, unquoted: slots.some((pair, i) => isBareString(pair.text, params[i].type)) }
}

/**
 * The type of the value a problem compares: what the function returns, or the argument it edits in place.
 * Null when the problem compares a view of its answer, which has no type written in the problem file.
 */
function expectedType(problem) {
  if (problem.hasView || problem.answer.from === 'both') return null
  return problem.answer.from === 'arg' ? problem.params[problem.answer.index].type : problem.returns
}

/** The expected value of one example, in the form the problem compares. */
function convertExpected(problem, output) {
  if (output === null) throw new Error('the example has no "Output:" line')
  const type = expectedType(problem)
  if (type === null) throw new Error('the problem compares a view of the answer, which only a person can read off the statement')
  try {
    return { expected: readAs(output, type), unquoted: isBareString(output, type) }
  } catch (e) {
    throw new Error(`the output: ${e.message}`)
  }
}

const escapeRegExp = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

/** True when the numbers and words of a hand-written value stand in the statement in the same order, with only punctuation between them. */
function appearsIn(text, value) {
  const tokens = [value]
    .flat(Infinity)
    .map(String)
    .filter((t) => t !== '')
  if (tokens.length === 0) return true
  return new RegExp(`(?<![\\w.-])${tokens.map(escapeRegExp).join('[\\s,"\'\\[\\]]+')}(?![\\w.])`).test(text)
}

// ---------------------------------------------------------------------------------------------
// The manual file

function readManual(problems) {
  const manual = JSON.parse(readFileSync(MANUAL_FILE, 'utf8'))
  const byId = new Map(problems.map((p) => [p.id, p]))
  for (const [id, entry] of Object.entries(manual)) {
    const problem = byId.get(id)
    if (!problem) throw new Error(`manual file: there is no problem "${id}"`)
    const unknown = Object.keys(entry).filter((k) => k !== 'cases' && k !== 'leftOut')
    if (unknown.length > 0) throw new Error(`manual file, ${id}: unknown field "${unknown[0]}"`)
    const seen = new Set()
    for (const [list, items] of [
      ['cases', entry.cases ?? []],
      ['leftOut', entry.leftOut ?? []],
    ]) {
      if (!Array.isArray(items)) throw new Error(`manual file, ${id}: "${list}" must be a list`)
      const fields = list === 'cases' ? ['site', 'n', 'from', 'args', 'expected', 'why'] : ['site', 'n', 'from', 'why']
      for (const item of items) {
        const where = `manual file, ${id}, ${list}, ${item.site} example ${item.n}`
        const extra = Object.keys(item).find((k) => !fields.includes(k))
        if (extra) throw new Error(`${where}: unknown field "${extra}"`)
        if (!problem.links.some((l) => l.site === item.site)) throw new Error(`${where}: the problem has no ${item.site} link`)
        if (!Number.isInteger(item.n) || item.n < 1) throw new Error(`${where}: "n" must be the example's number, starting at 1`)
        if (typeof item.why !== 'string' || item.why.trim() === '') throw new Error(`${where}: "why" is missing`)
        if ('from' in item && (typeof item.from !== 'string' || item.from.trim() === '')) throw new Error(`${where}: "from" must say which part of the statement this is`)
        if (seen.has(`${item.site} ${item.n}`)) throw new Error(`${where}: listed twice`)
        seen.add(`${item.site} ${item.n}`)
        if (list !== 'cases') continue
        if (!('args' in item) && !('expected' in item)) throw new Error(`${where}: give "args", "expected" or both`)
        try {
          if ('args' in item) {
            if (!Array.isArray(item.args) || item.args.length !== problem.params.length) throw new Error(`"args" must hold ${problem.params.length} value${problem.params.length === 1 ? '' : 's'}`)
            item.args.forEach((arg, i) => fit(arg, problem.params[i].type))
          }
          const type = expectedType(problem)
          if ('expected' in item && type !== null) fit(item.expected, type)
        } catch (e) {
          throw new Error(`${where}: ${e.message}`)
        }
      }
    }
  }
  return manual
}

// ---------------------------------------------------------------------------------------------
// One linked statement: its examples, decided one by one

function decide(problem, site, statement, manual) {
  const cases = (manual[problem.id]?.cases ?? []).filter((c) => c.site === site)
  const leftOut = (manual[problem.id]?.leftOut ?? []).filter((c) => c.site === site)
  const byHand = new Map(cases.map((c) => [c.n, c]))
  const skipped = new Map(leftOut.map((c) => [c.n, c]))
  const result = { found: 0, included: [], left: [], undecided: [], renamed: new Set(), hand: [], unquoted: [] }

  // A site whose examples are stdin text and prose: the manual file is the list of them.
  let examples = statement.examples
  if (statement.byHand) {
    const numbers = [...byHand.keys(), ...skipped.keys()].sort((a, b) => a - b)
    numbers.forEach((n, i) => {
      if (n !== i + 1) throw new Error(`manual file, ${problem.id}: the ${site} examples must be numbered 1, 2, 3 and so on in the order the statement shows them; ${i + 1} is missing`)
    })
    for (const c of [...cases, ...leftOut]) {
      if (!('from' in c)) throw new Error(`manual file, ${problem.id}, ${site} example ${c.n}: this site does not number its examples, so "from" must say which part of the statement this is`)
    }
    for (const c of cases) {
      if (!('args' in c) || !('expected' in c)) throw new Error(`manual file, ${problem.id}, ${site} example ${c.n}: this site needs both "args" and "expected"`)
    }
    examples = numbers.map((n) => ({ n, input: null, output: null }))
    if (examples.length === 0) result.undecided.push({ n: 0, reasons: [`the statement has ${statement.samples} sample${statement.samples === 1 ? '' : 's'} and the manual file lists none of its examples`] })
  } else {
    const known = new Set(examples.map((e) => e.n))
    for (const n of [...byHand.keys(), ...skipped.keys()]) {
      if (!known.has(n)) throw new Error(`manual file, ${problem.id}: the ${site} statement has no example ${n} (it has ${[...known].join(', ') || 'none'})`)
    }
  }
  result.found = examples.length

  for (const example of examples) {
    const skip = skipped.get(example.n)
    if (skip) {
      result.left.push({ n: example.n, why: skip.why })
      continue
    }
    const hand = byHand.get(example.n)
    const reasons = []
    let args
    let expected
    let unquoted = false
    if (hand && 'args' in hand) {
      args = hand.args
      hand.args.forEach((arg, i) => {
        if (!appearsIn(statement.text, arg)) throw new Error(`manual file, ${problem.id}, ${site} example ${example.n}: the value written for ${problem.params[i].name} is not in the downloaded statement`)
      })
    } else {
      try {
        const converted = convertArgs(problem, example.input)
        args = converted.args
        unquoted = converted.unquoted
        for (const r of converted.renamed) result.renamed.add(r)
      } catch (e) {
        reasons.push(e.message)
      }
    }
    if (hand && 'expected' in hand) expected = hand.expected
    else {
      try {
        const converted = convertExpected(problem, example.output)
        expected = converted.expected
        unquoted ||= converted.unquoted
      } catch (e) {
        reasons.push(e.message)
      }
    }
    if (reasons.length > 0) result.undecided.push({ n: example.n, reasons, input: example.input, output: example.output })
    else {
      result.included.push({ site, n: example.n, args, expected })
      if (hand) result.hand.push(example.n)
      if (unquoted) result.unquoted.push(example.n)
    }
  }
  return result
}

// ---------------------------------------------------------------------------------------------
// Output

function tsString(s) {
  const body = JSON.stringify(s)
    .slice(1, -1)
    .replace(/\\"/g, '"')
    .replace(/'/g, "\\'")
    .replace(/[^\x20-\x7e]/g, (c) => `\\u${c.charCodeAt(0).toString(16).padStart(4, '0')}`)
  return `'${body}'`
}

function tsValue(v) {
  if (Array.isArray(v)) return `[${v.map(tsValue).join(', ')}]`
  return typeof v === 'string' ? tsString(v) : String(v)
}

function render(casesById) {
  const lines = [
    '// The worked examples that each linked platform shows in its own statement, in the shapes this page uses.',
    '// Generated by scripts/build-platform-cases.mjs from those statements and scripts/platform-cases.manual.json;',
    '// do not edit by hand. Inputs and outputs only. Run and Submit execute these after a problem\'s own examples.',
    "import type { PlatformCase } from './types.ts'",
    '',
    'export const platformCases: Record<string, PlatformCase[]> = {',
  ]
  for (const [id, cases] of casesById) {
    lines.push(`  ${/^[A-Za-z_$][\w$]*$/.test(id) ? id : tsString(id)}: [`)
    for (const c of cases) lines.push(`    { site: ${tsString(c.site)}, n: ${c.n}, args: ${tsValue(c.args)}, expected: ${tsValue(c.expected)} },`)
    lines.push('  ],')
  }
  lines.push('}', '')
  return lines.join('\n')
}

function table(rows) {
  const widths = rows[0].map((_, col) => Math.max(...rows.map((r) => String(r[col]).length)))
  return rows.map((r) => r.map((cell, col) => (col === r.length - 1 ? String(cell) : String(cell).padEnd(widths[col]))).join(' | ').trimEnd()).join('\n')
}

// ---------------------------------------------------------------------------------------------
// Main

const problems = readProblems()
const manual = readManual(problems)
const selected = flags.show ? problems.filter((p) => flags.show.includes(p.id)) : problems
if (flags.show && selected.length !== flags.show.length) throw new Error(`--show: no problem named ${flags.show.filter((id) => !problems.some((p) => p.id === id)).join(', ')}`)

const rows = [['problem id', 'site', 'found', 'included', 'note']]
const casesById = new Map()
const unreadable = []
const leftOut = []
const undecided = []
const totals = new Map()

for (const problem of selected) {
  const all = []
  for (const link of problem.links) {
    const total = totals.get(link.site) ?? { statements: 0, read: 0, found: 0, included: 0 }
    totals.set(link.site, total)
    total.statements++
    let statement
    try {
      if (!(link.site in LOADERS)) throw new Error(`this script has no reader for the site "${link.site}"`)
      statement = await LOADERS[link.site](problem, link.url)
    } catch (e) {
      const message = e instanceof Error ? e.message : String(e)
      unreadable.push(`${problem.id} ${link.site}: ${message}`)
      rows.push([problem.id, link.site, '-', '-', `COULD NOT READ: ${message}`])
      continue
    }
    const result = decide(problem, link.site, statement, manual)
    total.read++
    total.found += result.found
    total.included += result.included.length
    all.push(...result.included)
    for (const l of result.left) leftOut.push(`${problem.id} ${link.site} example ${l.n}: ${l.why}`)
    for (const u of result.undecided) undecided.push({ id: problem.id, site: link.site, ...u })
    const notes = []
    if (statement.byHand) notes.push(`${statement.samples} stdin sample${statement.samples === 1 ? '' : 's'} plus worked examples in prose; all listed by hand`)
    else if (result.hand.length > 0) notes.push(`by hand: ${result.hand.join(', ')}`)
    if (result.renamed.size > 0) notes.push(`names differ: ${[...result.renamed].join(', ')}`)
    if (result.unquoted.length > 0) notes.push(`a string without quotes, read as written: ${result.unquoted.join(', ')}`)
    if (result.left.length > 0) notes.push(`left out: ${result.left.map((l) => l.n).join(', ')}`)
    if (result.undecided.length > 0) notes.push(`UNDECIDED: ${result.undecided.map((u) => u.n).join(', ')}`)
    rows.push([problem.id, link.site, result.found, result.included.length, notes.join('; ')])

    if (flags.show) {
      console.log(`\n=== ${problem.id} ${link.site}: (${problem.params.map((p) => `${p.type} ${p.name}`).join(', ')}) -> ${problem.returns}`)
      if (statement.byHand) console.log(statement.text.replace(/\n\s*\n+/g, '\n'))
      for (const e of statement.examples) console.log(`  ${e.n} input   ${JSON.stringify(e.input)}\n    output  ${JSON.stringify(e.output)}`)
      for (const c of result.included) console.log(`  ${c.n} becomes ${JSON.stringify(c.args)} -> ${JSON.stringify(c.expected)}`)
    }
  }
  if (all.length > 0) casesById.set(problem.id, all)
}

console.log(`\n${table(rows)}\n`)
for (const [site, t] of totals) console.log(`${site}: ${t.read} of ${t.statements} statements read, ${t.found} examples found, ${t.included} cases included`)
const none = selected.filter((p) => !casesById.has(p.id)).map((p) => p.id)
console.log(`Problems with a platform case: ${casesById.size} of ${selected.length}${none.length > 0 ? `. None for: ${none.join(', ')}` : ''}`)
const cacheDays = Math.floor((Date.now() - sources.oldest) / 86_400_000)
const cacheAge = cacheDays === 0 ? 'less than a day old' : `the oldest is ${cacheDays} day${cacheDays === 1 ? '' : 's'} old`
console.log(`Downloaded now: ${sources.downloaded}. Read from the cache in the temp folder: ${sources.cached}${sources.cached > 0 ? ` (${cacheAge}; --refresh downloads everything again)` : ''}`)

if (leftOut.length > 0) console.log(`\nLeft out on purpose (${leftOut.length}):\n${leftOut.map((l) => `  ${l}`).join('\n')}`)
if (undecided.length > 0) {
  console.log(`\nNeed a decision in scripts/platform-cases.manual.json, a case or a leftOut entry (${undecided.length}):`)
  for (const u of undecided) {
    console.log(`  ${u.id} ${u.site}${u.n > 0 ? ` example ${u.n}` : ''}: ${u.reasons.join('; ')}`)
    if (u.input !== undefined) console.log(`    input   ${JSON.stringify(u.input)}\n    output  ${JSON.stringify(u.output)}`)
  }
  process.exitCode = 1
}
if (unreadable.length > 0) {
  console.log(`\nCould not read (${unreadable.length}):\n${unreadable.map((u) => `  ${u}`).join('\n')}`)
  process.exitCode = 1
}

if (flags.show) console.log('\n--show: nothing was written.')
else if (unreadable.length > 0) console.log('\nNothing was written, so a statement that could not be read never removes its cases. Run again when the site answers.')
else {
  writeFileSync(OUT_FILE, render(casesById))
  console.log(`\nsrc/content/platform-cases.ts written: ${[...casesById.values()].reduce((sum, c) => sum + c.length, 0)} cases for ${casesById.size} problems.`)
}
