import QRCode from 'qrcode'
import { isoLocal } from '../lib/dates.js'

/* ---------------- QR ---------------- */
/** SVG path of a QR code (sync), so it works offline and renders crisp at any size */
export function qrPath(text) {
  if (!text) return null
  try {
    const q = QRCode.create(text, { errorCorrectionLevel: 'M' })
    const n = q.modules.size, d = q.modules.data
    let p = ''
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (d[y * n + x]) p += `M${x} ${y}h1v1h-1z`
    return { n, p }
  } catch { return null }
}

/* ---------------- links ---------------- */
export function normalizeUrl(u = '') {
  const s = u.trim()
  if (!s) return ''
  return /^https?:\/\//i.test(s) ? s : `https://${s}`
}
export function domainOf(u) {
  try { return new URL(normalizeUrl(u)).hostname.replace(/^www\./, '') } catch { return u }
}

/**
 * Turn an ordinary link into one that can be shown inside the display.
 * kind: youtube | instagram | facebook | web ; narrow = the embed has a fixed width (social widgets)
 */
export function toEmbed(raw) {
  const url = normalizeUrl(raw)
  if (!url) return null
  let u
  try { u = new URL(url) } catch { return { src: url, kind: 'web' } }
  const host = u.hostname.replace(/^www\.|^m\./, '')
  // YouTube
  let yt = null
  if (host === 'youtu.be') yt = u.pathname.slice(1)
  else if (host.endsWith('youtube.com')) yt = u.searchParams.get('v') || (u.pathname.match(/\/(shorts|embed|live)\/([\w-]+)/) || [])[2]
  if (yt) return { src: `https://www.youtube.com/embed/${yt}?autoplay=1&mute=1&controls=0&loop=1&playlist=${yt}&rel=0&modestbranding=1&playsinline=1`, kind: 'youtube' }
  // Instagram post or reel (profiles cannot be embedded)
  const ig = host === 'instagram.com' && u.pathname.match(/^\/(p|reel|tv)\/([\w-]+)/)
  if (ig) return { src: `https://www.instagram.com/${ig[1]}/${ig[2]}/embed/captioned/`, kind: 'instagram', narrow: true }
  if (host === 'instagram.com') return { src: url, kind: 'instagram-profile', narrow: true }
  // Facebook page -> official page widget with the latest posts
  if (host === 'facebook.com' && !u.pathname.startsWith('/plugins')) {
    const href = encodeURIComponent(`https://www.facebook.com${u.pathname}`)
    return { src: `https://www.facebook.com/plugins/page.php?href=${href}&tabs=timeline&width=500&height=1400&small_header=false&adapt_container_width=true&hide_cover=false&show_facepile=false`, kind: 'facebook', narrow: true }
  }
  return { src: url, kind: 'web' }
}

/* ---------------- calcio a 5 ---------------- */
export const sameTeam = (a = '', b = '') => {
  const n = (s) => s.toLowerCase().replace(/[^a-z0-9à-ù]/g, '')
  const x = n(a), y = n(b)
  return !!x && !!y && (x === y || x.includes(y) || y.includes(x))
}

/** "1. Polisportiva Rossi 24 10 8 0 2 45 20" -> {team, pt, g, v, n, p, gf, gs}. Order after the name: Pt G V N P GF GS */
export function parseStandings(text) {
  const rows = []
  for (const line of text.split(/\r?\n/)) {
    const clean = line.replace(/\|/g, ' ').replace(/\t/g, ' ').trim()
    if (!clean) continue
    const m = clean.match(/^\s*(?:\d{1,2}\s*[°º.)-]?\s+)?(.*?[A-Za-zÀ-ÿ'.].*?)\s+((?:-?\d+\s*){1,9})$/)
    if (!m) continue
    let name = m[1]
    const nums = m[2].trim().split(/\s+/).map(Number)
    // numbers that belong to the team name ("Futsal 2000"): too many columns, or points impossible for the games played
    while (nums.length > 7 || (nums.length >= 2 && (nums[0] > 150 || nums[0] > nums[1] * 3 + 3))) name += ` ${nums.shift()}`
    const [pt = 0, g = '', v = '', n = '', p = '', gf = '', gs = ''] = nums
    rows.push({ team: name.replace(/\s+/g, ' ').trim(), pt, g, v, n, p, gf, gs })
  }
  return rows
}

/** "Polisportiva 5 - 3 Real Bar" or "Polisportiva - Real Bar 5-3" -> {home, hg, ag, away} */
export function parseResults(text) {
  const out = []
  for (const raw of text.split(/\r?\n/)) {
    const line = raw.replace(/\|/g, ' ').replace(/\s+/g, ' ').trim()
    if (!line) continue
    let m = line.match(/^(.*?\D)\s(\d{1,2})\s*[-–:]\s*(\d{1,2})\s(\D.*)$/)
    if (m) { out.push({ date: '', home: m[1].trim(), hg: +m[2], ag: +m[3], away: m[4].trim() }); continue }
    m = line.match(/^(.*?)\s[-–]\s(.*?)\s(\d{1,2})\s*[-–:]\s*(\d{1,2})$/)
    if (m) out.push({ date: '', home: m[1].trim(), hg: +m[3], ag: +m[4], away: m[2].trim() })
  }
  return out
}

export function sortedStandings(rows) {
  return [...rows].filter((r) => r.team).sort((a, b) =>
    (+b.pt || 0) - (+a.pt || 0) || ((+b.gf || 0) - (+b.gs || 0)) - ((+a.gf || 0) - (+a.gs || 0)) || (+b.gf || 0) - (+a.gf || 0))
}

/** Next match not yet played (counts as played two hours after kick-off) */
export function nextMatch(matches, now = new Date()) {
  const list = (matches || []).filter((m) => m.date && m.opponent).map((m) => {
    const [h, mi] = (m.time || '21:00').split(':').map(Number)
    const [y, mo, d] = m.date.split('-').map(Number)
    return { ...m, at: new Date(y, mo - 1, d, h || 0, mi || 0) }
  }).filter((m) => m.at.getTime() + 2 * 3600000 > now.getTime())
  list.sort((a, b) => a.at - b.at)
  return list[0] || null
}
export function pastMatches(matches, now = new Date()) {
  return (matches || []).filter((m) => m.date && m.opponent && !nextMatchIsFuture(m, now))
}
function nextMatchIsFuture(m, now) {
  const [h, mi] = (m.time || '21:00').split(':').map(Number)
  const [y, mo, d] = m.date.split('-').map(Number)
  return new Date(y, mo - 1, d, h || 0, mi || 0).getTime() + 2 * 3600000 > now.getTime()
}

export function whenLabel(at, now = new Date()) {
  const days = Math.round((new Date(at.getFullYear(), at.getMonth(), at.getDate()) - new Date(now.getFullYear(), now.getMonth(), now.getDate())) / 86400000)
  if (days <= 0) return at <= now ? 'In corso' : 'Stasera'
  if (days === 1) return 'Domani'
  return `Tra ${days} giorni`
}

/** W / D / L from our team's point of view */
export function outcome(r, team) {
  const home = sameTeam(r.home, team), away = sameTeam(r.away, team)
  if (!home && !away) return null
  if (+r.hg === +r.ag) return 'N'
  return (home ? +r.hg > +r.ag : +r.ag > +r.hg) ? 'V' : 'P'
}

export const todayIso = () => isoLocal(new Date())
