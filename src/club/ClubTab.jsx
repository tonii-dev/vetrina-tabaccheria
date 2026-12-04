// Configuration tab "Polisportiva": settings of the six club screens.
import { setConfig } from '../lib/store.js'
import { SCENES } from '../lib/constants.js'
import { fmtLong } from '../lib/dates.js'
import { Card, Field, input } from '../ui.jsx'
import { FeedSection, ScoreIt } from '../custom/EditorExtra.jsx'
import { getFeed, useFeeds } from '../custom/feed.js'
import { sameTeam } from '../custom/helpers.js'
import { clubFeedUrl, clubView, crestOf, at } from './club.js'
import { Crest } from '../scenes/club.jsx'

const CLUB_IDS = ['partita', 'risultato', 'classifica', 'forma', 'giornata', 'calendario']

export default function ClubTab({ config }) {
  const club = config.club
  const url = clubFeedUrl(club)
  useFeeds([url])
  const data = getFeed(url)?.data
  const view = clubView(club, data)
  const up = (p) => setConfig((cf) => ({ club: { ...cf.club, ...p } }))
  // FeedSection edits a "Calcio a 5" screen: give it the club in that shape
  const screen = { template: 'calcio', team: data?.team || '', feed: club.feed, results: club.results, matches: [] }

  // matches of the last week without a result yet: the score can be typed at once
  const pending = view ? waitingForScore(view, Date.now()) : []
  const manual = (club.results || [])

  return (
    <div className="grid gap-6">
      <Card title="Polisportiva" desc="Sei schermate dedicate alla squadra, accanto a quelle del Lotto: prossima partita, ultimo risultato, classifica, forma, giornata del girone e calendario. Compaiono da sole quando hanno qualcosa da mostrare.">
        <div className="grid gap-5">
          <Field label="Frase di incitamento" hint="Sotto la prossima partita, in oro">
            <input className={input} value={club.kicker} onChange={(e) => up({ kicker: e.target.value })} placeholder="Forza Parmenidea!" />
          </Field>
          <FeedSection c={screen} up={up} />
        </div>
      </Card>

      {club.feed.on && view && (
        <Card title="Risultato appena giocato" desc="Il comunicato ufficiale esce di solito il giovedì. Per mostrare subito il risultato, scrivilo qui: verrà sostituito da quello ufficiale appena esce.">
          {pending.length === 0 && manual.length === 0 && <div className="text-[15px] text-black/55">Nessuna partita in attesa di risultato.</div>}
          <div className="grid gap-3">
            {pending.map((m) => (
              <div key={m.key} className="rounded-2xl bg-[#fff3d1] p-4 grid gap-2">
                <div className="text-[14px] text-black/60">{fmtLong(m.date)} · {m.round}ª giornata</div>
                <ScoreIt m={m} team={view.team} onSave={(r) => up({ results: [...manual, r] })} />
              </div>
            ))}
            {manual.map((r, i) => (
              <div key={i} className="flex items-center gap-3 rounded-2xl bg-black/[.03] px-4 py-3 text-[15px]">
                <span className="mr-auto">{fmtLong(r.date)} · <b>{r.home} {r.hg} – {r.ag} {r.away}</b> <span className="text-black/50">(in attesa del comunicato)</span></span>
                <button className="text-black/45 hover:text-[#c92620] px-2 min-h-[40px]" onClick={() => up({ results: manual.filter((_, k) => k !== i) })}>Togli</button>
              </div>
            ))}
          </div>
        </Card>
      )}

      {data && (
        <Card title="Stemmi del girone" desc="Presi dalla cartella squadre del sito (public/squadre). Chi non ha lo stemma compare con le iniziali.">
          <div className="grid gap-3 grid-cols-2 sm:grid-cols-3 lg:grid-cols-4">
            {data.standings.map((r) => (
              <div key={r.team} className={`flex items-center gap-3 rounded-2xl px-3 py-2 ${sameTeam(r.team, data.team) ? 'bg-[#fff3d1]' : 'bg-black/[.03]'}`}>
                <span className="rounded-full bg-[#17131c] p-1"><Crest name={r.team} size={48} still us={sameTeam(r.team, data.team)} /></span>
                <span className="text-[14px] leading-tight">{r.team}{!crestOf(r.team) && <span className="block text-[12px] text-[#c92620]">stemma mancante</span>}</span>
              </div>
            ))}
          </div>
        </Card>
      )}

      <Card title="Quando vanno in onda" desc="Ordine e durata si cambiano nella scheda Vetrina, come per le schermate del Lotto.">
        <ul className="grid gap-2 text-[15px]">
          {CLUB_IDS.map((id) => (
            <li key={id}><b>{SCENES[id].label.replace('Polisportiva · ', '')}</b> <span className="text-black/60">· {SCENES[id].hint}</span></li>
          ))}
        </ul>
      </Card>
    </div>
  )
}

/** Our matches already played (kick-off + 2 h) in the last 7 days, still without any result */
function waitingForScore(view, now) {
  const played = (m) => at(m).getTime() + 2 * 3600000 < now && now - at(m).getTime() < 7 * 86400000
  const pair = (m) => (m.home ? [view.team, m.opponent] : [m.opponent, view.team])
  const known = (m) => view.results.some((r) => sameTeam(r.home, pair(m)[0]) && sameTeam(r.away, pair(m)[1]))
  return view.allMatches.filter((m) => m.key && played(m) && !known(m))
}
