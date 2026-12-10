// Checks that every link in the production notes and every problem link still answers.
// Run it after editing notes or adding problems:
//
//   node scripts/check-links.mjs
//
// A site that refuses automated requests (403, 429) is listed separately: open those by hand.
import { readdirSync, readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const content = join(root, 'src', 'content')
const files = [join(content, 'production.ts'), ...readdirSync(join(content, 'problems')).map((f) => join(content, 'problems', f))]
const urls = new Set()
for (const file of files) {
  for (const m of readFileSync(file, 'utf8').matchAll(/url: '([^']+)'/g)) urls.add(m[1])
}

const AGENT = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120 Safari/537.36'

async function check(url) {
  try {
    const res = await fetch(url, { headers: { 'User-Agent': AGENT, Accept: 'text/html,*/*' }, redirect: 'follow', signal: AbortSignal.timeout(40_000) })
    return res.status
  } catch (e) {
    return e instanceof Error ? e.name : 'error'
  }
}

const list = [...urls]
const results = []
// A few at a time, to stay polite.
for (let i = 0; i < list.length; i += 6) {
  const batch = list.slice(i, i + 6)
  const statuses = await Promise.all(batch.map(check))
  batch.forEach((url, k) => results.push({ url, status: statuses[k] }))
}

const refused = results.filter((r) => r.status === 403 || r.status === 429)
const broken = results.filter((r) => r.status !== 200 && r.status !== 403 && r.status !== 429)
console.log(`${results.length} links: ${results.length - refused.length - broken.length} ok, ${refused.length} refused automated requests, ${broken.length} broken`)
for (const r of refused) console.log(`  refused ${r.status}  ${r.url}`)
for (const r of broken) console.log(`  BROKEN  ${r.status}  ${r.url}`)
process.exit(broken.length > 0 ? 1 : 0)
