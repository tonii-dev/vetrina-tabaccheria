// Automatic data for the "Calcio a 5" screens: a JSON file written every day by a GitHub Action
// (scripts/calcio/lnd.mjs) from the official comunicati of the LND. The last copy is kept in
// localStorage, so the display keeps showing it without internet.
import { useEffect, useSyncExternalStore } from 'react'
import { sameTeam } from './helpers.js'

export const DEFAULT_FEED_URL = 'https://raw.githubusercontent.com/tonii-dev/vetrina-tabaccheria/main/data/calcio-girone-f.json'
const KEY = 'vetrina-calcio-feed:'
const EVERY = 30 * 60000 // check again after 30 minutes

const feeds = new Map() // url -> { data, fetchedAt, error, loading }
const subs = new Set()
let version = 0
const emit = () => { version++; subs.forEach((f) => f()) }

function cached(url) {
  if (!feeds.has(url)) {
    let saved = null
    try { saved = JSON.parse(localStorage.getItem(KEY + url) || 'null') } catch { /* ignore */ }
    feeds.set(url, { data: saved?.data || null, fetchedAt: saved?.fetchedAt || 0, error: null, loading: false })
  }
  return feeds.get(url)
}

const valid = (d) => d && d.version === 1 && Array.isArray(d.fixtures) && Array.isArray(d.standings) && d.team

export async function refreshFeed(url) {
  if (!url) return
  const f = cached(url)
  if (f.loading) return
  f.loading = true; emit()
  try {
    const res = await fetch(url, { cache: 'no-store' })
    if (!res.ok) throw new Error(`HTTP ${res.status}`)
    const data = await res.json()
    if (!valid(data)) throw new Error('file non valido')
    Object.assign(f, { data, fetchedAt: Date.now(), error: null })
    try { localStorage.setItem(KEY + url, JSON.stringify({ data, fetchedAt: f.fetchedAt })) } catch { /* full */ }
  } catch (e) {
    f.error = e.message || 'non raggiungibile'
  } finally {
    f.loading = false; emit()
  }
}

export const getFeed = (url) => (url ? cached(url) : null)

/** Re-render on any feed change, and keep the feeds of `urls` fresh. */
export function useFeeds(urls = []) {
  const key = urls.filter(Boolean).sort().join(' ')
  useEffect(() => {
    if (!key) return
    const list = key.split(' ')
    const tick = () => list.forEach((u) => { if (Date.now() - cached(u).fetchedAt > EVERY) refreshFeed(u) })
    tick()
    const t = setInterval(tick, 60000)
    return () => clearInterval(t)
  }, [key])
  return useSyncExternalStore((f) => { subs.add(f); return () => subs.delete(f) }, () => version)
}

export const feedUrl = (c) => (c?.template === 'calcio' && c.feed?.on ? c.feed.url || DEFAULT_FEED_URL : null)

const legKey = (f) => `${f.round}${f.leg}`

/**
 * The screen as the display shows it: calendar, results and standings from the automatic data,
 * with the corrections typed in the configuration (date, time, place of each match) and the
 * results typed by hand that the comunicati have not published yet.
 */
export function applyFeed(c, data = getFeed(feedUrl(c))?.data) {
  if (!feedUrl(c) || !valid(data)) return c
  const team = c.team || data.team
  const ours = data.fixtures.filter((f) => sameTeam(f.home, data.team) || sameTeam(f.away, data.team))
  const fix = c.feed.fix || {}

  const results = ours.filter((f) => f.hg != null).map((f) => ({ date: f.date, home: f.home, hg: f.hg, ag: f.ag, away: f.away }))
  const manual = (c.results || []).filter((r) => r.home && r.away && !results.some((x) => sameTeam(x.home, r.home) && sameTeam(x.away, r.away)))

  const matches = ours.filter((f) => f.hg == null && f.date).map((f) => {
    const home = sameTeam(f.home, data.team)
    const o = fix[legKey(f)] || {}
    return {
      key: legKey(f), round: f.round, leg: f.leg,
      date: o.date || f.date,
      calDate: f.date, // the date of the official calendar, before any correction
      time: o.time || c.feed.time || '',
      opponent: home ? f.away : f.home,
      home,
      place: o.place ?? (home ? c.feed.place || '' : ''),
    }
  })
  // a manual match on the same day replaces the one of the calendar
  const extra = (c.matches || []).filter((m) => m.date && m.opponent)
  const merged = [...matches.filter((m) => !extra.some((x) => x.date === m.date)), ...extra]
    .sort((a, b) => a.date.localeCompare(b.date))

  return {
    ...c,
    team,
    league: c.league || data.championship,
    matches: merged,
    results: [...results, ...manual].sort((a, b) => (a.date || '').localeCompare(b.date || '')),
    standings: data.standings,
    standingsOrdered: true, // already sorted with the head-to-head rule: do not re-sort
  }
}
