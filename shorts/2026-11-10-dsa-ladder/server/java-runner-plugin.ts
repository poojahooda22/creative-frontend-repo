// Dev-server route that compiles and runs a learner's Java with the JDK on this machine.
// It exists only under `vite dev`: a built page has no such route and says so.
//
// The route runs arbitrary code, so it accepts requests only from this machine and only from
// the dev page itself: loopback socket, local Host, matching Origin, JSON body.
import type { IncomingMessage, ServerResponse } from 'node:http'
import type { Plugin } from 'vite'
import { z } from 'zod'
import { javaVersion, runJava, type JavaRun } from './java-exec.ts'

const jobSchema = z.object({
  solution: z.string().min(1).max(200_000),
  main: z.string().min(1).max(200_000),
  stdin: z.string().max(48_000_000),
  capsMs: z.array(z.number().int().min(100).max(60_000)).min(1).max(400),
})

const MAX_BODY_BYTES = 64 * 1024 * 1024
const LOOPBACK = new Set(['127.0.0.1', '::1', '::ffff:127.0.0.1'])
const LOCAL_NAMES = new Set(['localhost', '127.0.0.1', '[::1]'])

function hostName(host: string): string {
  return host.startsWith('[') ? host.slice(0, host.indexOf(']') + 1) : host.split(':')[0]
}

/** The reason to refuse a request, or null when it comes from this machine's own dev page. */
function refusal(req: IncomingMessage, needsOrigin: boolean): string | null {
  if (!LOOPBACK.has(req.socket.remoteAddress ?? '')) return 'The Java runner answers only on this machine.'
  const host = req.headers.host
  if (!host || !LOCAL_NAMES.has(hostName(host))) return 'The Java runner answers only on localhost.'
  const site = req.headers['sec-fetch-site']
  if (site !== undefined && site !== 'same-origin') return 'Cross-site requests are refused.'
  const origin = req.headers.origin
  if (origin === undefined) return needsOrigin ? 'The request has no Origin.' : null
  let parsed: URL
  try {
    parsed = new URL(origin)
  } catch {
    return 'The Origin is not a URL.'
  }
  return parsed.host === host ? null : 'Cross-site requests are refused.'
}

function send(res: ServerResponse, status: number, body: unknown): void {
  const text = JSON.stringify(body)
  res.statusCode = status
  res.setHeader('Content-Type', 'application/json; charset=utf-8')
  res.setHeader('Cache-Control', 'no-store')
  res.end(text)
}

function readBody(req: IncomingMessage): Promise<string> {
  return new Promise((resolve, reject) => {
    const chunks: Buffer[] = []
    let size = 0
    req.on('data', (chunk: Buffer) => {
      size += chunk.length
      if (size > MAX_BODY_BYTES) {
        reject(new Error('The request is too large.'))
        req.destroy()
        return
      }
      chunks.push(chunk)
    })
    req.on('end', () => resolve(Buffer.concat(chunks).toString('utf8')))
    req.on('error', reject)
  })
}

export function javaRunner(): Plugin {
  let version: Promise<string | null> | undefined
  // One job at a time, so a run's timing is not skewed by another run.
  let queue: Promise<unknown> = Promise.resolve()

  async function handle(req: IncomingMessage, res: ServerResponse): Promise<void> {
    if (req.url === '/__judge/health' && req.method === 'GET') {
      const why = refusal(req, false)
      if (why) return send(res, 403, { error: why })
      version ??= javaVersion()
      return send(res, 200, { jdk: await version })
    }
    if (req.method !== 'POST') return send(res, 405, { error: 'Use POST.' })
    const why = refusal(req, true)
    if (why) return send(res, 403, { error: why })
    if (!(req.headers['content-type'] ?? '').startsWith('application/json')) return send(res, 415, { error: 'Send JSON.' })
    let parsed: unknown
    try {
      parsed = JSON.parse(await readBody(req))
    } catch (e) {
      return send(res, 400, { error: e instanceof Error ? e.message : 'The request body is not JSON.' })
    }
    const job = jobSchema.safeParse(parsed)
    if (!job.success) return send(res, 400, { error: `The request is not a Java job: ${job.error.issues[0]?.message ?? 'invalid'}` })
    const run = queue.then(() => runJava(job.data))
    queue = run.catch(() => undefined)
    let result: JavaRun
    try {
      result = await run
    } catch (e) {
      const missing = e instanceof Error && 'code' in e && e.code === 'ENOENT'
      return send(res, 503, { error: missing ? 'No JDK was found on PATH. Install a JDK, then restart the dev server.' : `The Java runner failed: ${e instanceof Error ? e.message : String(e)}` })
    }
    send(res, 200, result)
  }

  return {
    name: 'dsa-ladder-java-runner',
    config(_config, env) {
      return { define: { __JAVA_RUNNER__: JSON.stringify(env.command === 'serve' && !env.isPreview) } }
    },
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        if (!req.url?.startsWith('/__judge/')) return next()
        handle(req, res).catch((e: unknown) => send(res, 500, { error: e instanceof Error ? e.message : String(e) }))
      })
    },
  }
}
