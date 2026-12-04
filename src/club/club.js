// The Polisportiva (the shop's futsal team): everything the club screens show, computed from the
// automatic LND data (custom/feed.js) plus what is typed in the "Polisportiva" tab.
import { useMemo } from 'react'
import { applyFeed, feedUrl, getFeed, useFeeds } from '../custom/feed.js'
import { nextMatch, sameTeam } from '../custom/helpers.js'
import { isoLocal } from '../lib/dates.js'

/* ---------- crests: public/squadre/<file>.png ---------- */
const CRESTS = [
  ['PARMENIDEA', 'parmenidea'],
  ['ATLETICO CASTEL S', 'atletico_castel_san_lorenzo'],
  ['ATLETICO SAN GREGORIO', 'atletico_san_gregorio'],
  ['AULETTA', 'auletta'],
  ['CASALBUONO', 'casalbuono'],
  ['CASELLE', 'caselle'],
  ['CORLETO MONFORTE', 'corleto_monforte'],
  ['EMILIO PEPE', 'emilio_pepe'],
  ['PERTOSANA', 'pertosana'],
  ['PORTO INFRESCHI', 'porto_infreschi'],
  ['ROMAGNANO AL MONTE', 'romagnano_al_monte'],
  ['SANRUFESE', 'san_rufese'],
]
const key = (s = '') => s.toUpperCase().replace(/[^A-Z0-9]/g, '')
export function crestOf(name) {
  const k = key(name)
  const hit = CRESTS.find(([n]) => k.includes(key(n)))
  return hit ? `${import.meta.env.BASE_URL}squadre/${hit[1]}.png` : null
}

/* ---------- helpers ---------- */
export const dayStart = (d) => new Date(d.getFullYear(), d.getMonth(), d.getDate())
export const parseIso = (s) => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d) }
export const daysBetween = (a, b) => Math.round((dayStart(b) - dayStart(a)) / 86400000)
export const at = (m) => {
  const [h, mi] = (m.time || '21:00').split(':').map(Number)
  const d = parseIso(m.date); d.setHours(h || 0, mi || 0, 0, 0); return d
}

/** V / N / P from the team's point of view */
export function outcomeFor(r, team) {
  const home = sameTeam(r.home, team)
  if (+r.hg === +r.ag) return 'N'
  return (home ? +r.hg > +r.ag : +r.ag > +r.hg) ? 'V' : 'P'
}

/** Pseudo custom screen, so the club reuses the same merge rules as the "Calcio a 5" template */
const asScreen = (club) => ({ template: 'calcio', team: '', league: '', matches: [], results: club?.results || [], feed: club?.feed || {} })
export const clubFeedUrl = (club) => feedUrl(asScreen(club))

/**
 * Everything the six club screens need, or null when there are no data (club off, never downloaded).
 */
export function clubView(club, data, now = new Date()) {
  if (!club?.feed?.on || !data) return null
  const screen = asScreen(club)
  const c = applyFeed(screen, data)
  if (c === screen || !c.standings) return null
  const team = data.team
  const today = isoLocal(now)

  const results = c.results.map((r) => ({ ...r, manual: !data.fixtures.some((f) => f.hg != null && sameTeam(f.home, r.home) && sameTeam(f.away, r.away)), outcome: outcomeFor(r, team) }))
  const upcoming = c.matches.filter((m) => m.key).filter((m) => at(m).getTime() + 2 * 3600000 > now.getTime())
  const next = nextMatch(c.matches, now)
  const last = results.at(-1) || null

  // round by round, for "la giornata del girone"
  const rounds = new Map()
  for (const f of data.fixtures) {
    const k = `${f.round}${f.leg}`
    if (!rounds.has(k)) rounds.set(k, { key: k, round: f.round, leg: f.leg, date: f.date, games: [] })
    const r = rounds.get(k)
    r.games.push(f)
    if (f.date < r.date) r.date = f.date
  }
  const list = [...rounds.values()].sort((a, b) => a.date.localeCompare(b.date))
  const lastRound = [...list].reverse().find((r) => r.games.some((g) => g.hg != null)) || null
  const nextRound = list.find((r) => r.games.every((g) => g.hg == null) && r.date >= (lastRound?.date || '')) || null
  // our match in a round, with the corrected date/time/place
  const ourGame = (r) => r && c.matches.find((m) => m.key === r.key)

  // numbers for "forma e numeri"
  const played = results.filter((r) => !r.manual)
  const all = results
  const sum = (f) => all.reduce((s, r) => s + f(r), 0)
  const gf = sum((r) => (sameTeam(r.home, team) ? +r.hg : +r.ag))
  const gs = sum((r) => (sameTeam(r.home, team) ? +r.ag : +r.hg))
  const rec = (rs) => ({ v: rs.filter((r) => r.outcome === 'V').length, n: rs.filter((r) => r.outcome === 'N').length, p: rs.filter((r) => r.outcome === 'P').length })
  let streak = { kind: null, n: 0 }
  for (const r of [...all].reverse()) {
    if (!streak.kind) streak = { kind: r.outcome, n: 1 }
    else if (r.outcome === streak.kind) streak.n++
    else break
  }
  const table = data.standings
  const pos = table.findIndex((r) => sameTeam(r.team, team)) + 1
  const rankBy = (f, desc = true) => [...table].sort((a, b) => (desc ? f(b) - f(a) : f(a) - f(b))).findIndex((r) => sameTeam(r.team, team)) + 1

  return {
    team,
    championship: data.championship,
    kicker: club.kicker || '',
    lastComunicato: data.source?.lastComunicato?.n || null,
    today,
    next, upcoming, last, results: all, allMatches: c.matches,
    standings: table,
    pos,
    row: table[pos - 1] || null,
    lastRound, nextRound, ourGame,
    stats: {
      games: all.length, gf, gs, pts: rec(all).v * 3 + rec(all).n,
      ...rec(all),
      home: rec(all.filter((r) => sameTeam(r.home, team))),
      away: rec(all.filter((r) => sameTeam(r.away, team))),
      streak,
      attack: rankBy((r) => r.gf), defense: rankBy((r) => r.gs, false),
      official: played.length,
    },
  }
}

/* ---------- when each screen is on air ---------- */
export const CLUB_RULES = {
  // the week before the match; twice per round on match day (see doubleOnMatchDay)
  partita: (v, now) => !!v.next && daysBetween(now, at(v.next)) <= 7,
  // the latest result (typed by hand at once, or from the comunicato) until the next match, 14 days at most
  risultato: (v, now) => !!v.last && daysBetween(parseIso(v.last.date), now) <= 14 &&
    !v.allMatches.some((m) => m.date > v.last.date && at(m) <= now), // a newer match is played: wait for its score
  classifica: (v) => v.standings.some((r) => r.g > 0),
  // these two take turns, one hour each, when both have something to show
  forma: (v, now) => v.results.length >= 3 && (v.upcoming.length < 2 || now.getHours() % 2 === 0),
  calendario: (v, now) => v.upcoming.length >= 2 && (v.results.length < 3 || now.getHours() % 2 === 1),
  // the latest round with results, until the next round is played (14 days at most)
  giornata: (v, now) => !!v.lastRound && daysBetween(parseIso(v.lastRound.date), now) <= 14 &&
    (!v.nextRound || daysBetween(now, parseIso(v.nextRound.date)) >= 0),
}
export const isMatchDay = (v, now) => !!v?.next && daysBetween(now, at(v.next)) === 0

/** Club data for the display, kept fresh; re-renders when the data change. */
export function useClub(club, now) {
  const url = clubFeedUrl(club)
  const version = useFeeds([url])
  const minute = `${now.getHours()}:${now.getMinutes()}`
  return useMemo(() => clubView(club, getFeed(url)?.data, now),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [club, url, version, minute])
}
