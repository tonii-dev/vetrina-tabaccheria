// Reads the official comunicati of the LND Campania (calcio a 5) and writes the calendar, results and
// standings of one girone to a JSON file that the vetrina reads.
//
//   node scripts/calcio/lnd.mjs           only the comunicati not read yet
//   node scripts/calcio/lnd.mjs --full    read every comunicato of the season again
//
// Needs `pdftotext` (poppler-utils). Settings: scripts/calcio/config.json.
import { execFile } from 'node:child_process'
import { mkdtemp, readFile, writeFile, mkdir, rm } from 'node:fs/promises'
import { existsSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, dirname } from 'node:path'
import { promisify } from 'node:util'
import { fileURLToPath } from 'node:url'

const run = promisify(execFile)
const HERE = dirname(fileURLToPath(import.meta.url))
const ROOT = join(HERE, '..', '..')
const cfg = JSON.parse(await readFile(join(HERE, 'config.json'), 'utf8'))
const OUT = join(ROOT, cfg.output)
const CACHE = OUT.replace(/\.json$/, '.cache.json')
const FULL = process.argv.includes('--full')
const UA = 'vetrina-tabaccheria/1.0 (aggiornamento settimanale risultati)'

const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
const fail = (msg) => { console.error(`ERRORE: ${msg}`); process.exit(1) }

async function get(url, binary = false) {
  for (let i = 0; i < 3; i++) {
    const res = await fetch(url, { headers: { 'user-agent': UA } }).catch((e) => ({ ok: false, status: e.message }))
    if (res.ok) return binary ? Buffer.from(await res.arrayBuffer()) : res.text()
    if (i < 2) await sleep(4000)
    else throw new Error(`${url}: ${res.status}`)
  }
}

async function pdfText(url, mode) {
  const buf = await get(url, true)
  const dir = await mkdtemp(join(tmpdir(), 'lnd-'))
  try {
    const f = join(dir, 'cu.pdf')
    await writeFile(f, buf)
    const { stdout } = await run('pdftotext', [mode, '-enc', 'UTF-8', f, '-'], { maxBuffer: 64 * 1024 * 1024 })
    return stdout
  } finally { await rm(dir, { recursive: true, force: true }) }
}

/* ---------- team names ---------- */
// The comunicati cut names at 25 characters and space them differently: compare letters and digits only.
const key = (s) => s.toUpperCase().replace(/[^A-Z0-9]/g, '')
const sameName = (a, b) => { const x = key(a), y = key(b); return !!x && !!y && (x === y || (Math.min(x.length, y.length) >= 12 && (x.startsWith(y) || y.startsWith(x)))) }

const KEEP_UPPER = new Set(['ASD', 'SSD', 'APD', 'ASC', 'C5', 'FC', 'AC', 'US', 'SC', 'CP', 'CUS', 'ADV', 'SM'])
const SMALL = new Set(['AL', 'DI', 'DEL', 'DELLA', 'DE', 'LA', 'IL', 'E', 'A', 'IN'])
export function pretty(name) {
  return name.trim().split(/\s+/).map((w, i) => {
    if (KEEP_UPPER.has(w.replace(/\./g, ''))) return w
    if (/\d/.test(w) && /[A-Z]/.test(w) && w.length <= 3) return w // C5, 081
    if (i > 0 && SMALL.has(w)) return w.toLowerCase()
    return w.split('.').map((p) => (p ? p[0] + p.slice(1).toLowerCase() : p)).join('.')
  }).join(' ')
}

/* ---------- calendar ---------- */
const iso = (d) => { const [dd, mm, yy] = d.split('/'); return `${yy}-${mm}-${dd}` }

function parseCalendar(text) {
  const fixtures = []
  let round = null, dateA = null, dateR = null
  for (const raw of text.split(/\r?\n/)) {
    const line = raw.trim()
    if (!line) continue
    const r = line.match(/^(\d{1,2})\D{0,3}\s*GIORNATA/i)
    if (r) { round = +r[1]; dateA = dateR = null; continue }
    const d = line.match(/A\.\s*(\d\d\/\d\d\/\d{4})\s+R\.\s*(\d\d\/\d\d\/\d{4})/)
    if (d) { dateA = iso(d[1]); dateR = iso(d[2]); continue }
    if (!round || !dateA || /CAMPIONATO|GIRONE|PAGINA|RIPOSA/i.test(line)) continue
    const parts = line.split(/\s{2,}/)
    if (parts.length !== 2) continue
    const [home, away] = parts
    fixtures.push({ round, leg: 'A', date: dateA, home, away })
    fixtures.push({ round, leg: 'R', date: dateR, home: away, away: home })
  }
  const teams = [...new Set(fixtures.map((f) => f.home))]
  const perRound = fixtures.length / Math.max(1, new Set(fixtures.map((f) => `${f.round}${f.leg}`)).size)
  if (teams.length < 4 || perRound !== Math.floor(teams.length / 2)) {
    fail(`calendario non riconosciuto (${teams.length} squadre, ${fixtures.length} partite): il formato del PDF è cambiato?`)
  }
  return { fixtures, teams }
}

/* ---------- results in one comunicato ---------- */
// Rows look like "(1) CASELLE - EMILIO PEPE 11 - 3", under "GIRONE F - 3 Giornata - A",
// with footnotes "(1) - disputata il 15/11/2026". pdftotext -raw keeps each row with its score.
function parseResults(text) {
  const blocks = []
  let block = null
  for (const raw of text.split(/\r?\n/)) {
    const line = raw.trim()
    const h = line.match(/^GIRONE\s+([A-Z])\s*-\s*(\d+)\s*Giornata\s*-\s*([AR])\b/i)
    if (h) { block = { girone: h[1].toUpperCase(), round: +h[2], leg: h[3].toUpperCase(), rows: [] }; blocks.push(block); continue }
    if (!block) continue
    const fn = line.match(/^\((\d+)\)\s*-\s*disputata il (\d\d\/\d\d\/\d{4})/i)
    if (fn) { block.rows.filter((r) => r.note === fn[1]).forEach((r) => { r.date = iso(fn[2]) }); continue }
    const m = line.match(/^(?:\((\d+)\)\s*)?(.+?)\s+-\s+(.+?)\s+(\d{1,2})\s*-\s*(\d{1,2})(?:\s+[A-Z])?$/)
    if (m) block.rows.push({ note: m[1], home: m[2].trim(), away: m[3].trim(), hg: +m[4], ag: +m[5] })
  }
  return blocks
}

/* ---------- comunicati of the season ---------- */
async function listComunicati() {
  const pages = new Set()
  for (let p = 1; p <= 10; p++) {
    const url = p === 1 ? cfg.listPage : `${cfg.listPage.replace(/\/$/, '')}/page/${p}/`
    let html
    try { html = await get(url) } catch { break }
    const before = pages.size
    for (const m of html.matchAll(/href="(https:\/\/campania\.lnd\.it\/comunicato-ufficiale-n-[^"#]*c5[^"#]*)"/gi)) pages.add(m[1])
    if (pages.size === before) break
    await sleep(1000)
  }
  return [...pages]
}

async function pdfOf(page) {
  const html = await get(page)
  const m = html.match(/href="([^"]*C\.?U\.?-n\.?-(\d+)-C5[^"]*\.pdf)"/i)
  return m ? { url: m[1], n: +m[2] } : null
}

/* ---------- standings ---------- */
function standings(teams, fixtures, penalties = {}) {
  const row = () => ({ pt: 0, g: 0, v: 0, n: 0, p: 0, gf: 0, gs: 0 })
  const tab = new Map(teams.map((t) => [t, row()]))
  const played = fixtures.filter((f) => f.hg != null)
  const add = (t, gf, gs, both) => {
    const r = tab.get(t); r.g++
    if (both) { r.p++; return }
    r.gf += gf; r.gs += gs
    if (gf > gs) { r.v++; r.pt += 3 } else if (gf === gs) { r.n++; r.pt += 1 } else r.p++
  }
  for (const f of played) { const both = f.hg === 99 && f.ag === 99; add(f.home, f.hg, f.ag, both); add(f.away, f.ag, f.hg, both) }
  for (const [t, pen] of Object.entries(penalties)) { const k = teams.find((x) => sameName(x, t)); if (k) tab.get(k).pt -= pen }

  // ties: points, then the matches between the tied teams, then goal difference, goals scored
  const mini = (group) => {
    const m = new Map(group.map((t) => [t, { pt: 0, dr: 0 }]))
    for (const f of played) {
      if (!m.has(f.home) || !m.has(f.away) || (f.hg === 99 && f.ag === 99)) continue
      const h = m.get(f.home), a = m.get(f.away)
      h.dr += f.hg - f.ag; a.dr += f.ag - f.hg
      if (f.hg > f.ag) h.pt += 3; else if (f.hg < f.ag) a.pt += 3; else { h.pt++; a.pt++ }
    }
    return m
  }
  const byPts = new Map()
  for (const t of teams) { const p = tab.get(t).pt; byPts.set(p, [...(byPts.get(p) || []), t]) }
  const order = []
  for (const p of [...byPts.keys()].sort((a, b) => b - a)) {
    const group = byPts.get(p)
    const h2h = mini(group)
    group.sort((a, b) => {
      const A = tab.get(a), B = tab.get(b), ha = h2h.get(a), hb = h2h.get(b)
      return hb.pt - ha.pt || hb.dr - ha.dr || (B.gf - B.gs) - (A.gf - A.gs) || B.gf - A.gf || a.localeCompare(b)
    })
    order.push(...group)
  }
  return order.map((t) => ({ team: pretty(t), ...tab.get(t), ...(penalties[t] ? { pen: penalties[t] } : {}) }))
}

/* ---------- main ---------- */
const cal = parseCalendar(await pdfText(cfg.calendar, '-layout'))
const team = cal.teams.find((t) => sameName(t, cfg.team))
if (!team) fail(`«${cfg.team}» non è nel calendario`)
console.log(`Calendario: ${cal.teams.length} squadre, ${cal.fixtures.length} partite`)

const cache = !FULL && existsSync(CACHE) ? JSON.parse(await readFile(CACHE, 'utf8')) : { comunicati: {} }
const pages = await listComunicati()
if (!pages.length) fail('nessun comunicato trovato nella pagina della stagione: il sito è cambiato?')

for (const page of pages) {
  if (cache.comunicati[page]) continue
  await sleep(1000)
  const pdf = await pdfOf(page).catch(() => null)
  if (!pdf) { console.log(`  senza PDF: ${page}`); continue }
  await sleep(1000)
  const text = await pdfText(pdf.url, '-raw')
  const rows = []
  for (const b of parseResults(text)) {
    if (b.girone !== cfg.girone) continue
    for (const r of b.rows) {
      const f = cal.fixtures.find((x) => x.round === b.round && x.leg === b.leg && sameName(x.home, r.home) && sameName(x.away, r.away))
      if (f) rows.push({ round: f.round, leg: f.leg, home: f.home, away: f.away, hg: r.hg, ag: r.ag, ...(r.date ? { date: r.date } : {}) })
    }
  }
  cache.comunicati[page] = { n: pdf.n, pdf: pdf.url, rows }
  console.log(`  C.U. ${pdf.n}/C5: ${rows.length} risultati del girone ${cfg.girone}`)
}

// apply in comunicato order: a later comunicato corrects an earlier one
const fixtures = cal.fixtures.map((f) => ({ ...f }))
const read = Object.values(cache.comunicati).sort((a, b) => a.n - b.n)
for (const cu of read) {
  for (const r of cu.rows) {
    const f = fixtures.find((x) => x.round === r.round && x.leg === r.leg && x.home === r.home && x.away === r.away)
    if (f) Object.assign(f, { hg: r.hg, ag: r.ag, ...(r.date ? { date: r.date } : {}) })
  }
}
const last = read.at(-1)

const data = {
  version: 1,
  championship: cfg.championship,
  team: pretty(team),
  source: { calendar: cfg.calendar, lastComunicato: last ? { n: last.n, pdf: last.pdf } : null },
  fixtures: fixtures.map((f) => ({ round: f.round, leg: f.leg, date: f.date, home: pretty(f.home), away: pretty(f.away), ...(f.hg != null ? { hg: f.hg, ag: f.ag } : {}) })),
  standings: standings(cal.teams, fixtures, cfg.penalties),
}

// keep the old date when nothing changed, so the file (and the repository) changes only with new data
const old = existsSync(OUT) ? JSON.parse(await readFile(OUT, 'utf8')) : null
const { updatedAt: _u, ...oldData } = old || {}
const changed = JSON.stringify(oldData) !== JSON.stringify(data)
const out = { updatedAt: changed || !old ? new Date().toISOString() : old.updatedAt, ...data }
await mkdir(dirname(OUT), { recursive: true })
await writeFile(OUT, `${JSON.stringify(out, null, 1)}\n`)
await writeFile(CACHE, `${JSON.stringify(cache, null, 1)}\n`)
const played = fixtures.filter((f) => f.hg != null).length
console.log(`${changed ? 'Aggiornato' : 'Nessuna novità'}: ${played} partite giocate su ${fixtures.length}, ultimo C.U. ${last?.n ?? '-'}/C5`)
