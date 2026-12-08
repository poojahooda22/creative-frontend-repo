// Compiles and runs one Java job with the JDK on this machine. Node only.
// Used by the dev server's /__judge/java route and by the build checks.
import { spawn, type ChildProcess } from 'node:child_process'
import { existsSync } from 'node:fs'
import { mkdtemp, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

export interface JavaJob {
  /** Full text of Solution.java. */
  solution: string
  /** Full text of Main.java, the judge's driver. */
  main: string
  /** One line of JSON arguments per test. */
  stdin: string
  /** How long each test may run, in test order. The program is stopped when one goes over. */
  capsMs: number[]
}

export interface JavaRun {
  compiled: boolean
  /** What javac printed. Empty when compilation succeeded. */
  compilerOutput: string
  stdout: string
  stderr: string
  /** Index of the test that was running when the judge stopped the program, or -1. */
  stoppedAt: number
  stoppedAfterMs: number
}

const COMPILE_TIMEOUT_MS = 40_000
const STARTUP_TIMEOUT_MS = 15_000
const MAX_OUTPUT_BYTES = 96 * 1024 * 1024

interface Finished {
  code: number | null
  stdout: string
  stderr: string
  timedOut: boolean
}

/**
 * Stops a process and everything it started. On Windows the `java` found on PATH is often a small
 * launcher that starts the real JVM as a child, so ending the launcher alone leaves the JVM running.
 */
function killTree(child: ChildProcess): void {
  if (process.platform === 'win32' && child.pid !== undefined) {
    spawn('taskkill', ['/pid', String(child.pid), '/T', '/F'], { windowsHide: true }).on('error', () => child.kill())
  } else {
    child.kill('SIGKILL')
  }
}

function collect(command: string, args: string[], cwd: string, timeoutMs: number): Promise<Finished> {
  return new Promise((resolve, reject) => {
    const child = spawn(command, args, { cwd, windowsHide: true })
    const out: Buffer[] = []
    const err: Buffer[] = []
    let timedOut = false
    const timer = setTimeout(() => {
      timedOut = true
      killTree(child)
    }, timeoutMs)
    child.stdout.on('data', (d: Buffer) => out.push(d))
    child.stderr.on('data', (d: Buffer) => err.push(d))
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

interface Jdk {
  java: string
  javac: string
}

let located: Promise<Jdk> | undefined

/**
 * The JDK's own java and javac, found once. Running them directly, instead of a launcher on PATH,
 * starts faster and lets the judge stop a stuck program reliably.
 */
function jdk(): Promise<Jdk> {
  located ??= locate()
  return located
}

async function locate(): Promise<Jdk> {
  const exe = process.platform === 'win32' ? '.exe' : ''
  const homes: string[] = []
  if (process.env.JAVA_HOME) homes.push(process.env.JAVA_HOME)
  try {
    const r = await collect('java', ['-XshowSettings:properties', '-version'], process.cwd(), 15_000)
    const m = /java\.home = (.+)/.exec(r.stderr + r.stdout)
    if (m) homes.push(m[1].trim())
  } catch {
    // No `java` on PATH. JAVA_HOME may still work; if not, the plain names below fail loudly when used.
  }
  for (const home of homes) {
    const tools = { java: join(home, 'bin', `java${exe}`), javac: join(home, 'bin', `javac${exe}`) }
    if (existsSync(tools.java) && existsSync(tools.javac)) return tools
  }
  return { java: 'java', javac: 'javac' }
}

/** The JDK's version line, or null when no JDK is found. */
export async function javaVersion(): Promise<string | null> {
  try {
    const r = await collect((await jdk()).javac, ['-version'], process.cwd(), 15_000)
    const line = (r.stdout + r.stderr).trim().split(/\r?\n/)[0]
    return r.code === 0 && line ? line : null
  } catch {
    return null
  }
}

export async function runJava(job: JavaJob): Promise<JavaRun> {
  const dir = await mkdtemp(join(tmpdir(), 'dsa-ladder-'))
  try {
    await writeFile(join(dir, 'Solution.java'), job.solution, 'utf8')
    await writeFile(join(dir, 'Main.java'), job.main, 'utf8')
    const tools = await jdk()
    const javac = await collect(
      tools.javac,
      ['-J-Duser.language=en', '-encoding', 'UTF-8', '-nowarn', '-proc:none', '-Xlint:none', '-d', 'out', 'Solution.java', 'Main.java'],
      dir,
      COMPILE_TIMEOUT_MS,
    )
    if (javac.code !== 0) {
      const text = javac.timedOut ? 'The compiler did not finish in time.' : (javac.stderr + javac.stdout).trim()
      return { compiled: false, compilerOutput: text, stdout: '', stderr: '', stoppedAt: -1, stoppedAfterMs: 0 }
    }
    return await execute(tools.java, dir, job)
  } finally {
    await rm(dir, { recursive: true, force: true })
  }
}

function execute(java: string, dir: string, job: JavaJob): Promise<JavaRun> {
  return new Promise((resolve, reject) => {
    const child = spawn(java, ['-Xmx768m', '-XX:+UseSerialGC', '-Dfile.encoding=UTF-8', '-Duser.language=en', '-cp', 'out', 'Main'], {
      cwd: dir,
      windowsHide: true,
    })
    const out: Buffer[] = []
    const err: Buffer[] = []
    let bytes = 0
    let pending = ''
    let running = -1
    let stoppedAt = -1
    let stoppedAfterMs = 0
    let startedAt = Date.now()
    // Until the first test reports, this guards against a program that never starts.
    let timer: NodeJS.Timeout | undefined = setTimeout(() => stop(-1, STARTUP_TIMEOUT_MS), STARTUP_TIMEOUT_MS)

    function stop(index: number, afterMs: number): void {
      stoppedAt = index
      stoppedAfterMs = afterMs
      killTree(child)
    }

    function watch(text: string): void {
      pending += text
      let nl = pending.indexOf('\n')
      while (nl !== -1) {
        const line = pending.slice(0, nl)
        pending = pending.slice(nl + 1)
        if (line.startsWith('\u0001S ')) {
          running = Number(line.slice(3))
          startedAt = Date.now()
          clearTimeout(timer)
          const cap = job.capsMs[running] ?? 5000
          // The cap is on the learner's function. Reading a large input also takes time, so allow for it.
          const index = running
          timer = setTimeout(() => stop(index, Date.now() - startedAt), cap + 1500)
        } else if (line.startsWith('\u0001R ') || line.startsWith('\u0001Z')) {
          clearTimeout(timer)
          timer = undefined
        }
        nl = pending.indexOf('\n')
      }
    }

    child.stdout.on('data', (d: Buffer) => {
      bytes += d.length
      if (bytes > MAX_OUTPUT_BYTES) {
        stop(running, Date.now() - startedAt)
        return
      }
      out.push(d)
      watch(d.toString('utf8'))
    })
    child.stderr.on('data', (d: Buffer) => {
      if (err.length < 64) err.push(d)
    })
    child.on('error', (e) => {
      clearTimeout(timer)
      reject(e)
    })
    child.on('close', () => {
      clearTimeout(timer)
      resolve({
        compiled: true,
        compilerOutput: '',
        stdout: Buffer.concat(out).toString('utf8'),
        stderr: Buffer.concat(err).toString('utf8'),
        stoppedAt,
        stoppedAfterMs,
      })
    })
    child.stdin.on('error', () => {
      // The program can exit before it has read every line; the close handler reports what happened.
    })
    child.stdin.end(job.stdin, 'utf8')
  })
}
