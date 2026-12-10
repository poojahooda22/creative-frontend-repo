// Records what the real JDK does with every program in tests/java-corpus, so the page's own Java
// compiler can be checked against it without a JDK at test time. Run it after adding or editing a program:
//
//   node scripts/record-java-corpus.mjs            every program
//   node scripts/record-java-corpus.mjs strings    only programs whose path contains "strings"
//
// Four folders, four kinds of program. Every file holds `public class Main` with a `main` method.
//   run/           compiles and prints.            NAME.out  = exactly what it printed
//   close/         compiles and prints numbers     NAME.out  = what it printed; the page may differ from it
//                  from Math.log, exp, sin and the like.       by one unit in the last place of a number
//   throw/         compiles, then throws.          NAME.json = { exception, message, line, out }
//   compile-fail/  javac refuses it.               NAME.json = { line, message, errors }
// A program that does not behave as its folder says is reported and its expected file is not written.
import { spawn } from 'node:child_process'
import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { mkdtemp, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const corpus = join(root, 'tests', 'java-corpus')
const filter = process.argv[2] ?? ''
const KINDS = ['run', 'close', 'throw', 'compile-fail']
const RUN_TIMEOUT_MS = 20_000

function collect(command, args, cwd, timeoutMs) {
  return new Promise((resolve, reject) => {
    const child = spawn(command, args, { cwd, windowsHide: true })
    const out = []
    const err = []
    let timedOut = false
    const timer = setTimeout(() => {
      timedOut = true
      // On Windows the JVM can be a child of a launcher, so the whole tree has to go.
      if (process.platform === 'win32' && child.pid !== undefined) spawn('taskkill', ['/pid', String(child.pid), '/T', '/F'], { windowsHide: true })
      else child.kill('SIGKILL')
    }, timeoutMs)
    child.stdout.on('data', (d) => out.push(d))
    child.stderr.on('data', (d) => err.push(d))
    child.on('error', (e) => {
      clearTimeout(timer)
      reject(e)
    })
    child.on('close', (code) => {
      clearTimeout(timer)
      resolve({ code, stdout: Buffer.concat(out).toString('utf8'), stderr: Buffer.concat(err).toString('utf8'), timedOut })
    })
  })
}

async function locateJdk() {
  const exe = process.platform === 'win32' ? '.exe' : ''
  const homes = []
  if (process.env.JAVA_HOME) homes.push(process.env.JAVA_HOME)
  const r = await collect('java', ['-XshowSettings:properties', '-version'], root, 15_000)
  const m = /java\.home = (.+)/.exec(r.stderr + r.stdout)
  if (m) homes.push(m[1].trim())
  for (const home of homes) {
    const tools = { java: join(home, 'bin', `java${exe}`), javac: join(home, 'bin', `javac${exe}`) }
    if (existsSync(tools.java) && existsSync(tools.javac)) return tools
  }
  throw new Error('No JDK found. Set JAVA_HOME or put java on PATH.')
}

const lf = (text) => text.replace(/\r\n/g, '\n')

async function record(tools, kind, name) {
  const source = readFileSync(join(corpus, kind, `${name}.java`), 'utf8')
  const dir = await mkdtemp(join(tmpdir(), 'java-corpus-'))
  try {
    await writeFile(join(dir, 'Main.java'), source, 'utf8')
    const javac = await collect(tools.javac, ['-J-Duser.language=en', '-encoding', 'UTF-8', '-proc:none', '-Xlint:none', '-nowarn', '-d', 'out', 'Main.java'], dir, 60_000)
    const compiled = javac.code === 0
    if (kind === 'compile-fail') {
      if (compiled) return 'javac accepted it, so it does not belong in compile-fail/'
      const text = lf(javac.stderr + javac.stdout)
      const errors = [...text.matchAll(/^Main\.java:(\d+): error: (.*)$/gm)]
      if (errors.length === 0) return `javac failed without a line number:\n${text}`
      writeFileSync(join(corpus, kind, `${name}.json`), JSON.stringify({ line: Number(errors[0][1]), message: errors[0][2], errors: errors.length }, null, 2) + '\n')
      return null
    }
    if (!compiled) return `javac refused it:\n${lf(javac.stderr + javac.stdout)}`
    const run = await collect(tools.java, ['-Duser.language=en', '-Dfile.encoding=UTF-8', '-Dstdout.encoding=UTF-8', '-Dstderr.encoding=UTF-8', '-cp', 'out', 'Main'], dir, RUN_TIMEOUT_MS)
    if (run.timedOut) return `still running after ${RUN_TIMEOUT_MS} ms`
    const stdout = lf(run.stdout)
    const stderr = lf(run.stderr)
    if (kind === 'run' || kind === 'close') {
      if (run.code !== 0 || stderr.trim() !== '') return `it exited with code ${run.code} and wrote to stderr, so it does not belong in ${kind}/:\n${stderr.slice(0, 600)}`
      writeFileSync(join(corpus, kind, `${name}.out`), stdout)
      return null
    }
    const head = /^Exception in thread "main" ([\w.$]+)(?:: ([^\n]*))?$/m.exec(stderr)
    if (run.code === 0 || !head) return `it did not end with an uncaught exception, so it does not belong in throw/:\n${stderr.slice(0, 600)}`
    const frame = /^\tat [\w.$<>]+\(Main\.java:(\d+)\)$/m.exec(stderr)
    const record = {
      exception: head[1].split(/[.$]/).pop(),
      message: head[2] ?? null,
      line: frame ? Number(frame[1]) : null,
      out: stdout,
    }
    writeFileSync(join(corpus, kind, `${name}.json`), JSON.stringify(record, null, 2) + '\n')
    return null
  } finally {
    await rm(dir, { recursive: true, force: true })
  }
}

const jobs = []
for (const kind of KINDS) {
  const dir = join(corpus, kind)
  if (!existsSync(dir)) continue
  for (const file of readdirSync(dir).filter((f) => f.endsWith('.java')).sort()) {
    const name = file.slice(0, -5)
    if (`${kind}/${name}`.includes(filter)) jobs.push({ kind, name })
  }
}

const tools = await locateJdk()
const problems = []
let done = 0
let next = 0
async function worker() {
  while (next < jobs.length) {
    const job = jobs[next++]
    let failure
    try {
      failure = await record(tools, job.kind, job.name)
    } catch (e) {
      failure = e instanceof Error ? e.message : String(e)
    }
    done++
    if (failure) problems.push(`${job.kind}/${job.name}: ${failure}`)
  }
}
await Promise.all(Array.from({ length: Math.min(4, jobs.length) }, worker))

console.log(`${done - problems.length} of ${jobs.length} programs recorded.`)
if (problems.length > 0) {
  console.log(`\n${problems.length} not recorded:\n`)
  for (const p of problems) console.log(p + '\n')
  process.exitCode = 1
}
