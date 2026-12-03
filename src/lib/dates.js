// Draws: Tuesday, Thursday, Friday, Saturday at 20:00. Bets close at 19:30.
export const DRAW_DAYS = [2, 4, 5, 6]
const GIORNI = ['domenica', 'lunedì', 'martedì', 'mercoledì', 'giovedì', 'venerdì', 'sabato']
const MESI = ['gennaio', 'febbraio', 'marzo', 'aprile', 'maggio', 'giugno', 'luglio', 'agosto', 'settembre', 'ottobre', 'novembre', 'dicembre']

export const parseIso = (iso) => { const [y, m, d] = iso.split('-').map(Number); return new Date(y, m - 1, d) }
export const isoLocal = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`

export function fmtLong(iso) {
  const d = typeof iso === 'string' ? parseIso(iso) : iso
  return `${GIORNI[d.getDay()]} ${d.getDate()} ${MESI[d.getMonth()]}`
}
export function fmtLongY(iso) {
  const d = typeof iso === 'string' ? parseIso(iso) : iso
  return `${fmtLong(d)} ${d.getFullYear()}`
}
export const fmtShort = (iso) => { const d = parseIso(iso); return `${d.getDate()} ${MESI[d.getMonth()].slice(0, 3)}` }

/** Next draw moment (Date at 20:00). `override` = 'YYYY-MM-DD' set in configuration for holiday changes. */
export function nextDraw(now = new Date(), override = '') {
  if (override) {
    const o = parseIso(override); o.setHours(20, 0, 0, 0)
    if (o > now) return o
  }
  for (let i = 0; i < 8; i++) {
    const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() + i, 20, 0, 0)
    if (DRAW_DAYS.includes(d.getDay()) && d > now) return d
  }
  return null
}

/** Most recent draw whose results should already be published (draw day, after 20:30) */
export function lastExpectedDraw(now = new Date()) {
  for (let i = 0; i < 8; i++) {
    const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() - i, 20, 30, 0)
    if (DRAW_DAYS.includes(d.getDay()) && d <= now) return isoLocal(d)
  }
  return null
}

export const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1)
export const euro = (v) => new Intl.NumberFormat('it-IT', { maximumFractionDigits: 0 }).format(v)
