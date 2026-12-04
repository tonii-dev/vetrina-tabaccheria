// The six Polisportiva screens. Same stage, type and motion as the Lotto screens; data from ctx.club
// (club/club.js). Each one is shown only when CLUB_RULES says it has something to say.
import { useEffect, useState } from 'react'
import { motion } from 'framer-motion'
import { CountUp, SceneTitle, fade } from '../components.jsx'
import { fmtLong, cap } from '../lib/dates.js'
import { sameTeam } from '../custom/helpers.js'
import { crestOf, at, daysBetween, parseIso, outcomeFor } from '../club/club.js'

const GOLD = '#e6c36a'
const RED = '#ff6a5b'
const ease = [0.2, 0.8, 0.2, 1]
const OUT = {
  V: { label: 'Vittoria', color: GOLD, ink: '#1a1405' },
  N: { label: 'Pareggio', color: '#d9d3e3', ink: '#17131c' },
  P: { label: 'Sconfitta', color: RED, ink: '#1a0605' },
}

/** "Parmenidea Ascea 2026" -> "Parmenidea Ascea" for the big titles */
const short = (n = '') => n.replace(/\s+(19|20)\d\d$/, '')
const legName = (l) => (l === 'R' ? 'ritorno' : 'andata')
const weekday = (d) => d.toLocaleDateString('it-IT', { weekday: 'long' })
const month = (d) => d.toLocaleDateString('it-IT', { month: 'long' })

function useNow(ms) {
  const [now, setNow] = useState(() => new Date())
  useEffect(() => { const t = setInterval(() => setNow(new Date()), ms); return () => clearInterval(t) }, [ms])
  return now
}

/** Team crest on a light medallion (the crests are made for white backgrounds) */
export function Crest({ name, size = 120, us = false, delay = 0, still = false }) {
  const src = crestOf(name)
  const initials = (name || '?').replace(/^S\.C\.\s*/, '').split(/\s+/).filter((w) => /^[A-Za-z]/.test(w)).slice(0, 2).map((w) => w[0]).join('').toUpperCase()
  const style = {
    width: size, height: size,
    background: 'radial-gradient(circle at 35% 28%, #ffffff 0%, #f1ece2 55%, #d8d0c0 100%)',
    boxShadow: `${us ? `0 0 0 ${Math.max(2, size * 0.035)}px ${GOLD}, ` : ''}0 ${size * 0.1}px ${size * 0.28}px rgba(0,0,0,.5)`,
  }
  const inner = src
    ? <img src={src} alt="" draggable={false} style={{ width: size * 0.74, height: size * 0.74, objectFit: 'contain' }} />
    : <span className="font-cond font-black" style={{ fontSize: size * 0.34, color: '#17131c' }}>{initials}</span>
  if (still) return <span className="grid place-items-center rounded-full shrink-0" style={style}>{inner}</span>
  return (
    <motion.span className="grid place-items-center rounded-full shrink-0" style={style}
      initial={{ scale: 0.5, opacity: 0, rotate: -25 }} animate={{ scale: 1, opacity: 1, rotate: 0 }}
      transition={{ type: 'spring', stiffness: 180, damping: 16, delay }}>
      {inner}
    </motion.span>
  )
}

/** One side of a match: crest and name. Module level, so the per-second redraw of the display
 *  does not restart its animation. */
function Side({ name, team, size, text, delay }) {
  const us = sameTeam(name, team)
  return (
    <div className="flex flex-col items-center gap-6 min-w-0">
      <Crest name={name} size={size} us={us} delay={delay} />
      <motion.div {...fade(delay + 0.2)} className={`font-cond font-black leading-[0.95] text-center [text-wrap:balance] ${us ? '' : 'text-white/80'}`} style={{ fontSize: text }}>{short(name)}</motion.div>
    </div>
  )
}

function ScoreNum({ value, win, delay }) {
  return (
    <motion.span initial={{ y: 60, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ duration: 0.8, ease, delay }}
      className={`tnum ${win ? 'gold-text' : 'text-white/75'}`}><CountUp value={value} duration={1.4} /></motion.span>
  )
}

const Kicker = (v, extra) => [`Polisportiva · ${v.championship}`, extra].filter(Boolean).join(' · ')

/* ---------------- 1. Prossima partita ---------------- */
export function PartitaScene({ ctx }) {
  const v = ctx.club
  const now = useNow(1000)
  const m = v.next
  const kick = at(m)
  const d = daysBetween(now, kick)
  const live = now >= kick && now - kick < 2 * 3600000
  const title = live ? 'In campo adesso!' : d <= 0 ? 'Oggi si gioca!' : d === 1 ? 'Domani si gioca' : `${cap(weekday(kick))} si gioca`
  const home = m.home ? v.team : m.opponent
  const away = m.home ? m.opponent : v.team
  const left = Math.max(0, kick - now)
  const parts = [[Math.floor(left / 86400000), 'giorni'], [Math.floor(left / 3600000) % 24, 'ore'], [Math.floor(left / 60000) % 60, 'minuti']]
  const shown = m.time ? parts : parts.slice(0, 1)

  return (
    <div className="h-full flex flex-col">
      <SceneTitle kicker={Kicker(v, m.round ? `${m.round}ª giornata di ${legName(m.leg)}` : '')} title={<>{title}{live && <span className="inline-block w-6 h-6 rounded-full bg-[#ff4a3d] ml-5 align-middle animate-pulse" />}</>} />
      <div className="flex-1 min-h-0 grid grid-cols-[minmax(0,1fr)_260px_minmax(0,1fr)] items-center">
        <Side name={home} team={v.team} size={290} text={58} delay={0.2} />
        <motion.div initial={{ scale: 2.4, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ duration: 0.9, ease, delay: 0.6 }}
          className="font-cond font-black text-[190px] leading-none text-center gold-text -mt-16">VS</motion.div>
        <Side name={away} team={v.team} size={290} text={58} delay={0.35} />
      </div>
      <div className="grid grid-cols-[minmax(0,1fr)_auto] gap-10 items-end">
        <motion.div {...fade(0.9)} className="min-w-0">
          <div className="font-cond font-extrabold text-[50px] leading-none">{cap(fmtLong(m.date))}{m.time ? ` · ore ${m.time}` : ''}</div>
          <div className="text-[30px] text-white/75 mt-3 truncate">{m.home ? 'In casa' : 'In trasferta'}{m.place ? ` · ${m.place}` : ''}</div>
          {v.kicker && <div className="text-[34px] font-semibold mt-3" style={{ color: GOLD }}>{v.kicker}</div>}
        </motion.div>
        {!live && left > 0 && (
          <motion.div {...fade(1.1)} className="flex gap-4">
            {shown.map(([n, l]) => (
              <div key={l} className="glass rounded-[26px] w-[170px] py-4 text-center">
                <div className="font-cond font-black text-[96px] leading-none tnum">{String(n).padStart(2, '0')}</div>
                <div className="text-[22px] text-white/60 mt-1">{l}</div>
              </div>
            ))}
          </motion.div>
        )}
      </div>
    </div>
  )
}

/* ---------------- 2. Ultimo risultato ---------------- */
export function RisultatoScene({ ctx }) {
  const v = ctx.club
  const r = v.last
  const o = OUT[r.outcome]
  const title = r.outcome === 'V' ? 'Vittoria!' : r.outcome === 'N' ? 'Pareggio' : 'Risultato finale'
  const hw = +r.hg > +r.ag, aw = +r.ag > +r.hg

  return (
    <div className="h-full flex flex-col">
      <SceneTitle kicker={Kicker(v, `Ultimo risultato · ${fmtLong(r.date)}`)} title={title}
        right={<span className="rounded-full px-7 py-3 text-[30px] font-bold" style={{ background: o.color, color: o.ink }}>{o.label}</span>} />
      <div className="flex-1 min-h-0 grid grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)_minmax(0,1fr)] items-center">
        <Side name={r.home} team={v.team} size={250} text={52} delay={0.15} />
        <div className="relative flex items-center justify-center font-cond font-black text-[260px] leading-none -mt-10">
          <div className="absolute inset-x-10 inset-y-6 rounded-full blur-[90px] opacity-35" style={{ background: o.color }} />
          <span className="relative flex items-center gap-8">
            <ScoreNum value={+r.hg} win={hw} delay={0.5} />
            <span className="text-white/40 text-[160px]">–</span>
            <ScoreNum value={+r.ag} win={aw} delay={0.65} />
          </span>
        </div>
        <Side name={r.away} team={v.team} size={250} text={52} delay={0.3} />
      </div>
      <motion.div {...fade(1)} className="flex items-center justify-between gap-8 text-[28px]">
        <span className="text-white/65">{r.manual ? 'In attesa del comunicato ufficiale' : `Risultato ufficiale${v.lastComunicato ? ` · Comunicato n. ${v.lastComunicato}/C5 LND Campania` : ''}`}</span>
        {v.pos > 0 && <span className="glass rounded-full px-7 py-3">In classifica: <b className="font-semibold" style={{ color: GOLD }}>{v.pos}° posto</b> con {v.row.pt} punti</span>}
      </motion.div>
    </div>
  )
}

/* ---------------- 3. Classifica ---------------- */
export function ClassificaScene({ ctx }) {
  const v = ctx.club
  const table = v.standings
  const rowH = Math.min(54, Math.floor(640 / Math.max(table.length, 1)))
  const leader = table[0], second = table[1]
  const gap = v.pos === 1 ? (second ? v.row.pt - second.pt : 0) : leader.pt - v.row.pt
  const cols = 'grid-cols-[52px_minmax(0,1fr)_78px_repeat(6,58px)]'

  return (
    <div className="h-full flex flex-col">
      <SceneTitle kicker={Kicker(v)} title="Classifica" />
      <div className="flex-1 min-h-0 grid grid-cols-[minmax(0,1fr)_440px] gap-12">
        <div className="flex flex-col min-h-0">
          <motion.div {...fade(0.1)} className={`grid ${cols} gap-2 px-4 pb-2 text-[20px] text-white/50 tnum`}>
            <span /><span>Squadra</span>{['PT', 'G', 'V', 'N', 'P', 'GF', 'DR'].map((h) => <span key={h} className="text-right">{h}</span>)}
          </motion.div>
          <div className="flex flex-col gap-[3px]">
            {table.map((r, i) => {
              const us = sameTeam(r.team, v.team)
              return (
                <motion.div key={r.team} initial={{ opacity: 0, x: 50 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.6, ease, delay: 0.2 + i * 0.06 }}
                  className={`grid ${cols} gap-2 items-center rounded-2xl px-4 tnum`}
                  style={{ height: rowH, fontSize: rowH * 0.5, background: us ? `${GOLD}2a` : i % 2 ? 'transparent' : 'rgba(255,255,255,.035)', boxShadow: us ? `inset 0 0 0 2px ${GOLD}` : 'none' }}>
                  <span className="text-white/55 text-right pr-1">{i + 1}</span>
                  <span className="flex items-center gap-3 min-w-0">
                    <Crest name={r.team} size={rowH * 0.78} still />
                    <span className={`truncate ${us ? 'font-bold' : ''}`}>{r.team}</span>
                  </span>
                  <span className="font-cond font-black text-right" style={{ fontSize: rowH * 0.66, color: us ? GOLD : undefined }}>{r.pt}</span>
                  {[r.g, r.v, r.n, r.p, r.gf, r.gf - r.gs].map((x, k) => (
                    <span key={k} className="text-right text-white/80">{k === 5 && x > 0 ? `+${x}` : x}</span>
                  ))}
                </motion.div>
              )
            })}
          </div>
        </div>
        <motion.div {...fade(0.5)} className="glass rounded-[32px] p-8 flex flex-col items-center text-center">
          <Crest name={v.team} size={170} us delay={0.6} />
          <div className="text-[28px] text-white/70 mt-6">{short(v.team)}</div>
          <div className="font-cond font-black text-[200px] leading-[0.9] gold-text tnum"><CountUp value={v.pos} duration={1.2} />°</div>
          <div className="text-[30px] mt-1">con <b>{v.row.pt}</b> punti</div>
          <div className="mt-auto text-[27px] text-white/80 [text-wrap:balance]">
            {v.pos === 1
              ? (gap > 0 ? <>In vetta, <b style={{ color: GOLD }}>+{gap}</b> sulla seconda</> : <>In vetta, a pari punti con la seconda</>)
              : (gap > 0 ? <>A <b style={{ color: GOLD }}>{gap}</b> {gap === 1 ? 'punto' : 'punti'} dalla vetta</> : <>A pari punti con la capolista</>)}
          </div>
        </motion.div>
      </div>
    </div>
  )
}

/* ---------------- 4. Forma e numeri ---------------- */
export function FormaScene({ ctx }) {
  const v = ctx.club
  const s = v.stats
  const last5 = v.results.slice(-5)
  const avg = s.games ? (s.gf / s.games).toLocaleString('it-IT', { maximumFractionDigits: 1, minimumFractionDigits: 1 }) : '0'
  const streakText = s.streak.n >= 2 ? `${s.streak.n} ${s.streak.kind === 'V' ? 'vittorie' : s.streak.kind === 'N' ? 'pareggi' : 'sconfitte'} di fila` : null
  const rec = (r) => `${r.v}V ${r.n}N ${r.p}P`
  const tiles = [
    ['Punti', s.pts, `in ${s.games} partite`],
    ['Gol fatti', s.gf, `${s.attack}° attacco del girone`],
    ['Gol subiti', s.gs, `${s.defense}ª difesa del girone`],
    ['Media gol', avg, 'a partita'],
    ['In casa', rec(s.home), null],
    ['In trasferta', rec(s.away), null],
  ]
  return (
    <div className="h-full flex flex-col">
      <SceneTitle kicker={Kicker(v, 'forma e numeri')} title={`Il momento della ${short(v.team)}`}
        right={streakText && s.streak.kind !== 'P' && <span className="rounded-full px-7 py-3 text-[30px] font-bold" style={{ background: GOLD, color: '#1a1405' }}>{streakText}</span>} />
      <div className="grid gap-5" style={{ gridTemplateColumns: `repeat(${Math.max(last5.length, 1)}, minmax(0,1fr))` }}>
        {last5.map((r, i) => {
          const o = OUT[outcomeFor(r, v.team)]
          const home = sameTeam(r.home, v.team)
          const opp = home ? r.away : r.home
          return (
            <motion.div key={i} {...fade(0.2 + i * 0.1)} className="glass rounded-[28px] p-5 flex items-center gap-5">
              <span className="grid place-items-center w-[84px] h-[84px] rounded-full font-cond font-black text-[50px] shrink-0" style={{ background: o.color, color: o.ink }}>{outcomeFor(r, v.team)}</span>
              <div className="min-w-0">
                <div className="flex items-center gap-3"><Crest name={opp} size={52} still /><span className="font-cond font-black text-[44px] tnum leading-none">{r.hg}–{r.ag}</span></div>
                <div className="text-[20px] text-white/60 mt-2 truncate">{home ? 'in casa' : 'fuori'} · {short(opp)}</div>
              </div>
            </motion.div>
          )
        })}
      </div>
      <div className="flex-1 min-h-0 grid grid-cols-3 grid-rows-2 gap-5 mt-6">
        {tiles.map(([label, value, sub], i) => (
          <motion.div key={label} {...fade(0.6 + i * 0.08)} className="glass rounded-[28px] px-8 py-5 flex flex-col justify-center">
            <div className="text-[26px] text-white/60">{label}</div>
            <div className={`font-cond font-black leading-none tnum mt-1 ${i < 4 ? 'text-[110px] gold-text' : 'text-[72px]'}`}>
              {typeof value === 'number' ? <CountUp value={value} duration={1.6} /> : value}
            </div>
            {sub && <div className="text-[22px] text-white/65 mt-1">{sub}</div>}
          </motion.div>
        ))}
      </div>
    </div>
  )
}

/* ---------------- 5. La giornata del girone ---------------- */
function GameRow({ g, team, i, score = true, delay = 0 }) {
  const us = sameTeam(g.home, team) || sameTeam(g.away, team)
  return (
    <motion.div initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.55, ease, delay: delay + i * 0.07 }}
      className="grid grid-cols-[minmax(0,1fr)_44px_130px_44px_minmax(0,1fr)] items-center gap-3 rounded-2xl px-4 h-[78px] text-[25px]"
      style={{ background: us ? `${GOLD}26` : i % 2 ? 'transparent' : 'rgba(255,255,255,.035)', boxShadow: us ? `inset 0 0 0 2px ${GOLD}` : 'none' }}>
      <span className={`truncate text-right ${sameTeam(g.home, team) ? 'font-bold' : 'text-white/85'}`}>{short(g.home)}</span>
      <Crest name={g.home} size={44} still />
      {score
        ? <span className="font-cond font-black text-[40px] text-center tnum rounded-xl bg-white/10 py-1">{g.hg != null ? `${g.hg} – ${g.ag}` : 'rinv.'}</span>
        : <span className="font-cond font-extrabold text-[30px] text-center text-white/60">vs</span>}
      <Crest name={g.away} size={44} still />
      <span className={`truncate ${sameTeam(g.away, team) ? 'font-bold' : 'text-white/85'}`}>{short(g.away)}</span>
    </motion.div>
  )
}

export function GiornataScene({ ctx }) {
  const v = ctx.club
  const lr = v.lastRound, nr = v.nextRound
  const ours = v.ourGame(nr)
  return (
    <div className="h-full flex flex-col">
      <SceneTitle kicker={Kicker(v, 'la giornata del girone')} title={`${lr.round}ª giornata di ${legName(lr.leg)}`} />
      <div className={`flex-1 min-h-0 grid gap-10 ${nr ? 'grid-cols-2' : 'grid-cols-1'}`}>
        <motion.div {...fade(0.1)} className="glass rounded-[32px] px-6 py-5 flex flex-col">
          <div className="text-[26px] text-white/60 mb-3 px-2">Risultati</div>
          <div className="flex flex-col gap-1">{lr.games.map((g, i) => <GameRow key={i} g={g} team={v.team} i={i} delay={0.25} />)}</div>
        </motion.div>
        {nr && (
          <motion.div {...fade(0.4)} className="glass rounded-[32px] px-6 py-5 flex flex-col">
            <div className="text-[26px] text-white/60 mb-3 px-2">Prossimo turno · {nr.round}ª giornata{ours ? ` · la nostra: ${fmtLong(ours.date)}${ours.time ? ` ore ${ours.time}` : ''}` : ''}</div>
            <div className="flex flex-col gap-1">{nr.games.map((g, i) => <GameRow key={i} g={g} team={v.team} i={i} score={false} delay={0.6} />)}</div>
          </motion.div>
        )}
      </div>
    </div>
  )
}

/* ---------------- 6. Calendario ---------------- */
export function CalendarioScene({ ctx }) {
  const v = ctx.club
  const list = v.upcoming.slice(0, 5)
  return (
    <div className="h-full flex flex-col">
      <SceneTitle kicker={Kicker(v, 'calendario')} title="Le prossime partite" />
      <div className="flex-1 min-h-0 grid gap-6" style={{ gridTemplateColumns: `repeat(${list.length}, minmax(0,1fr))` }}>
        {list.map((m, i) => {
          const d = parseIso(m.date)
          const first = i === 0
          return (
            <motion.div key={m.key || i} initial={{ opacity: 0, y: 60 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.7, ease, delay: 0.15 + i * 0.12 }}
              className="glass rounded-[32px] p-7 flex flex-col items-center text-center relative overflow-hidden"
              style={first ? { boxShadow: `inset 0 0 0 3px ${GOLD}` } : undefined}>
              {first && <span className="absolute top-5 rounded-full px-4 py-1 text-[20px] font-bold" style={{ background: GOLD, color: '#1a1405' }}>Prossima</span>}
              <div className="text-[26px] text-white/65 mt-10">{cap(weekday(d))}</div>
              <div className="font-cond font-black text-[150px] leading-[0.9] tnum">{d.getDate()}</div>
              <div className="text-[30px] font-semibold" style={{ color: GOLD }}>{month(d)}</div>
              <div className="mt-auto flex flex-col items-center gap-4">
                <Crest name={m.opponent} size={120} delay={0.4 + i * 0.12} />
                <div className="font-cond font-extrabold text-[36px] leading-[0.95] [text-wrap:balance]">{short(m.opponent)}</div>
                <div className="text-[22px] text-white/70">{m.home ? 'in casa' : 'in trasferta'}{m.time ? ` · ore ${m.time}` : ''}</div>
                {m.round && <div className="text-[19px] text-white/45">{m.round}ª giornata di {legName(m.leg)}</div>}
              </div>
            </motion.div>
          )
        })}
      </div>
    </div>
  )
}

export const CLUB_SCENES = {
  partita: { C: PartitaScene, mood: 'calcio', club: true },
  risultato: { C: RisultatoScene, mood: 'calcio', club: true },
  classifica: { C: ClassificaScene, mood: 'calcio', club: true },
  forma: { C: FormaScene, mood: 'calcio', club: true },
  giornata: { C: GiornataScene, mood: 'calcio', club: true },
  calendario: { C: CalendarioScene, mood: 'calcio', club: true },
}
