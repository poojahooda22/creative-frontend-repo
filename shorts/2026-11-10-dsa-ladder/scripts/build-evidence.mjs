// Rebuilds src/content/evidence.ts from public data: how often each problem is reported at
// Google, Amazon and Microsoft. Run it after adding problems:
//
//   node scripts/build-evidence.mjs
//
// It reads only data (CSV and JSON) over HTTPS and writes one file. Nothing downloaded is executed.
import { readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const LEETCODE_REPO = 'liquidslr/leetcode-company-wise-problems'
const COMPANIES = ['Google', 'Amazon', 'Microsoft']

async function get(url, accept = 'application/json') {
  const res = await fetch(url, { headers: { 'User-Agent': 'Mozilla/5.0 (dsa-ladder evidence build)', Accept: accept } })
  if (!res.ok) throw new Error(`${res.status} ${res.statusText} for ${url}`)
  return res
}

function parseCsv(text) {
  const rows = []
  let row = []
  let cell = ''
  let quoted = false
  for (let i = 0; i < text.length; i++) {
    const ch = text[i]
    if (quoted) {
      if (ch === '"' && text[i + 1] === '"') {
        cell += '"'
        i++
      } else if (ch === '"') quoted = false
      else cell += ch
    } else if (ch === '"') quoted = true
    else if (ch === ',') {
      row.push(cell)
      cell = ''
    } else if (ch === '\n') {
      row.push(cell)
      rows.push(row)
      row = []
      cell = ''
    } else if (ch !== '\r') cell += ch
  }
  if (cell.length > 0 || row.length > 0) {
    row.push(cell)
    rows.push(row)
  }
  return rows
}

const slugOf = (url) => url.replace(/\/+$/, '').split('/').pop()

/** Every problem id with its links, read from the problem files' text. */
function readProblems() {
  const dir = join(root, 'src', 'content', 'problems')
  const found = []
  for (const file of readdirSync(dir).filter((f) => f.endsWith('.ts'))) {
    const text = readFileSync(join(dir, file), 'utf8')
    const ids = [...text.matchAll(/^\s{4}id: '([^']+)',$/gm)]
    ids.forEach((m, i) => {
      const body = text.slice(m.index, i + 1 < ids.length ? ids[i + 1].index : text.length)
      const links = [...body.slice(0, body.indexOf('statement:')).matchAll(/url: '([^']+)'/g)].map((l) => l[1])
      found.push({ id: m[1], links })
    })
  }
  return found
}

async function leetcode() {
  const table = new Map()
  for (const company of COMPANIES) {
    for (const [file, field] of [
      ['5. All.csv', 'all'],
      ['3. Six Months.csv', 'recent'],
    ]) {
      const path = `${company}/${file}`.split('/').map(encodeURIComponent).join('/')
      const res = await get(`https://api.github.com/repos/${LEETCODE_REPO}/contents/${path}`, 'application/vnd.github.raw')
      for (const cells of parseCsv(await res.text()).slice(1)) {
        if (cells.length < 6) continue
        const slug = slugOf(cells[4])
        const entry = table.get(slug) ?? { all: {}, recent: {} }
        entry[field][company.toLowerCase()] = Number(cells[2])
        table.set(slug, entry)
      }
    }
  }
  const commits = await (await get(`https://api.github.com/repos/${LEETCODE_REPO}/commits?path=Google&per_page=1`)).json()
  return { table, updated: commits[0].commit.author.date.slice(0, 10) }
}

async function geeksforgeeks() {
  const table = new Map()
  for (const category of ['Arrays', 'Strings']) {
    for (const difficulty of [0, 1, 2]) {
      for (let page = 1; page <= 12; page++) {
        const url = `https://practiceapi.geeksforgeeks.org/api/vr/problems/?pageMode=explore&page=${page}&category=${category}&difficulty=${difficulty}&company=Amazon,Microsoft,Google&sortBy=submissions`
        const body = await (await get(url)).json()
        for (const r of body.results ?? []) table.set(r.slug, { companies: r.tags.company_tags, submissions: r.all_submissions })
        if (!body.next) break
      }
    }
  }
  return table
}

async function hackerrank() {
  const table = new Map()
  for (const playlist of ['arrays', 'strings', 'sorting', 'search', 'greedy-algorithms']) {
    const body = await (await get(`https://www.hackerrank.com/rest/playlists/${playlist}/challenges?limit=30`)).json()
    // The playlist endpoint lists its challenges under `challenges`.
    for (const c of body.challenges ?? []) table.set(c.slug, { solved: c.solved_count, inKit: true })
  }
  return table
}

function asked(byCompany) {
  return { google: byCompany.google ?? null, amazon: byCompany.amazon ?? null, microsoft: byCompany.microsoft ?? null }
}

const problems = readProblems()
const [lc, gfg, hr] = await Promise.all([leetcode(), geeksforgeeks(), hackerrank()])
const today = new Date().toISOString().slice(0, 10)
const evidence = {}
const missing = []
for (const p of problems) {
  const entry = {}
  for (const url of p.links) {
    if (url.includes('leetcode.com')) {
      const row = lc.table.get(slugOf(url))
      if (row && Object.keys(row.all).length > 0) {
        entry.leetcode = asked(row.all)
        if (Object.keys(row.recent).length > 0) entry.leetcodeRecent = asked(row.recent)
      }
    } else if (url.includes('geeksforgeeks.org')) {
      const row = gfg.get(url.replace(/\/1\/?$/, '').split('/').pop())
      if (row) entry.gfg = { companies: row.companies.filter((c) => COMPANIES.includes(c)), submissions: row.submissions }
    } else if (url.includes('hackerrank.com')) {
      const row = hr.get(url.replace(/\/problem\/?$/, '').split('/').pop())
      if (row) entry.hackerrank = row
    }
  }
  if (Object.keys(entry).length === 0) missing.push(p.id)
  else evidence[p.id] = entry
}

const fmt = (iso) => new Date(`${iso}T00:00:00Z`).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' })
const sources = {
  leetcode: { label: `${LEETCODE_REPO} on GitHub`, url: `https://github.com/${LEETCODE_REPO}`, updated: `data updated ${fmt(lc.updated)}` },
  gfg: { label: 'the GeeksforGeeks practice listing', url: 'https://www.geeksforgeeks.org/explore', updated: `read ${fmt(today)}` },
  hackerrank: { label: 'the HackerRank Interview Preparation Kit', url: 'https://www.hackerrank.com/interview/interview-preparation-kit', updated: `read ${fmt(today)}` },
}

const header = readFileSync(join(root, 'src', 'content', 'evidence.ts'), 'utf8').split('export const evidenceSources')[0]
const out = `${header}export const evidenceSources = ${JSON.stringify(sources, null, 2)}\n\nexport const evidence: Record<string, Evidence> = ${JSON.stringify(evidence, null, 2)}\n`
writeFileSync(join(root, 'src', 'content', 'evidence.ts'), out)
console.log(`evidence for ${Object.keys(evidence).length} of ${problems.length} problems`)
if (missing.length > 0) console.log(`no data found for: ${missing.join(', ')}`)
