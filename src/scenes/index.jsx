import { motion } from 'framer-motion'
import { Ball, CountUp, DelayBar, SceneTitle, fade } from '../components.jsx'
import BallRow from '../three/BallRow.jsx'
import { CLUB_SCENES } from './club.jsx'
import { WHEELS, WHEEL_NAMES, SMORFIA } from '../lib/constants.js'
import { fmtLong, fmtLongY, euro, isoLocal, cap } from '../lib/dates.js'
import { topRitardatari, topFrequenti, heat, diecieLotto, numeroDelGiorno } from '../lib/stats.js'

/* ---------------- 1. Jackpot ---------------- */
export function JackpotScene({ ctx }) {
  const { se, config, next, quality } = ctx
  const last = se.at(-1)
  const nextIso = next ? isoLocal(next) : ''
  const fresh = config.jackpot > 0 && config.jackpotFor >= nextIso
  const items = [...last.nums.map((n) => ({ n, kind: 'se' })), { n: last.jolly, kind: 'jolly' }, { n: last.ss, kind: 'ss' }]
  return (
    <div className="h-full flex flex-col">
      <motion.div {...fade(0)} className="text-[30px] text-white/70">
        SuperEnalotto{next && <> · concorso di <span className="text-white">{fmtLong(next)}</span></>}
      </motion.div>
      {fresh ? (
        <>
          <motion.div {...fade(0.1)} className="font-cond font-extrabold text-[64px] leading-none mt-2 text-white">Jackpot in palio</motion.div>
          <motion.div
            initial={{ opacity: 0, scale: 0.92 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 1, ease: [0.2, 0.8, 0.2, 1], delay: 0.2 }}
            className="font-cond font-black text-[250px] leading-[0.9] tnum gold-text origin-left -ml-2 drop-shadow-[0_10px_60px_rgba(255,190,40,.25)]"
          >
            <CountUp value={config.jackpot} format={(v) => `${euro(v)} €`} />
          </motion.div>
        </>
      ) : (
        <motion.div {...fade(0.1)} className="font-cond font-extrabold text-[150px] leading-[0.95] mt-4">
          Il jackpot<br /><span className="gold-text">si rinnova a ogni concorso</span>
        </motion.div>
      )}
      <div className="mt-auto grid grid-cols-[1fr_420px] gap-12 items-end">
        <div>
          <motion.div {...fade(0.5)} className="text-[28px] text-white/70 mb-2">
            Ultima combinazione · concorso n. {last.n} di {fmtLong(last.date)}
          </motion.div>
          <BallRow items={items} quality={quality} delay={0.6} className="w-full h-[170px]" />
          <div className="grid grid-cols-8 text-center text-[22px] text-white/60 -mt-1">
            <span className="col-span-6" />
            <span className="text-violet-300">Jolly</span>
            <span className="text-amber-300">SuperStar</span>
          </div>
        </div>
        <NextDrawCard next={next} />
      </div>
    </div>
  )
}

export function NextDrawCard({ next }) {
  if (!next) return null
  const now = new Date()
  const close = new Date(next); close.setHours(19, 30, 0, 0)
  const ms = close - now
  const h = Math.floor(ms / 3600000), m = Math.floor((ms % 3600000) / 60000)
  const today = isoLocal(now) === isoLocal(next)
  return (
    <motion.div {...fade(0.9)} className="glass rounded-[28px] p-7">
      <div className="text-[24px] text-white/60">Prossima estrazione</div>
      <div className="font-cond font-extrabold text-[58px] leading-[1] mt-1">{today ? 'Stasera' : cap(fmtLong(next))}</div>
      <div className="text-[26px] mt-2 text-white/80">ore 20:00 · giocate fino alle 19:30</div>
      {ms > 0 && ms < 36 * 3600000 && (
        <div className="mt-4 text-[26px] text-gold tnum">Chiusura tra {h > 0 ? `${h} h ` : ''}{m} min</div>
      )}
    </motion.div>
  )
}

/* ---------------- 2. Ultima estrazione Lotto ---------------- */
export function LottoScene({ ctx }) {
  const d = ctx.lotto.at(-1)
  const dl = diecieLotto(d)
  return (
    <div className="h-full flex flex-col">
      <SceneTitle kicker={`Estrazione di ${fmtLongY(d.date)}`} title="Lotto, tutte le ruote" />
      <div className="grid grid-cols-[700px_1fr] gap-14 flex-1 min-h-0">
        <div className="grid grid-rows-11 gap-[5px]">
          {WHEELS.map((w, r) => (
            <motion.div key={w} {...fade(0.15 + r * 0.06, 12)} className={`flex items-center gap-5 rounded-2xl px-6 ${r % 2 ? '' : 'bg-white/[.035]'}`}>
              <div className="w-[250px] font-cond font-bold text-[38px] leading-none">{WHEEL_NAMES[w]}</div>
              <div className="flex gap-[22px]">
                {(d.w[w] || []).map((n, i) => (
                  <Ball key={i} n={n} size={54} delay={0.3 + r * 0.09 + i * 0.05}
                    kind={w === 'BA' && i === 0 ? 'oro' : w === 'BA' && i === 1 ? 'oro' : ''} />
                ))}
              </div>
            </motion.div>
          ))}
        </div>
        <div className="flex flex-col gap-6">
          <motion.div {...fade(0.5)} className="glass rounded-[28px] p-7 flex items-center gap-7">
            <Ball n={dl.oro} kind="oro" size={128} delay={1.4} />
            <div>
              <div className="text-[26px] text-white/60">Numero Oro</div>
              <div className="font-cond font-extrabold text-[54px] leading-none mt-1">{dl.oro}</div>
              <div className="text-[24px] text-white/70 mt-2">Doppio Oro <span className="text-gold font-semibold">{dl.doppio.join(' · ')}</span></div>
            </div>
          </motion.div>
          <motion.div {...fade(0.7)} className="glass rounded-[28px] p-7 flex-1">
            <div className="text-[26px] text-white/60 mb-5">10eLotto serale · 20 numeri vincenti</div>
            <div className="grid grid-cols-5 gap-x-4 gap-y-4 justify-items-center">
              {dl.nums.map((n, i) => (
                <Ball key={n} n={n} size={80} delay={1.6 + i * 0.05} kind={n === dl.oro ? 'oro' : 'ivoryball'} />
              ))}
            </div>
          </motion.div>
        </div>
      </div>
    </div>
  )
}

/* ---------------- 3. Ritardatari ---------------- */
export function RitardatariScene({ ctx }) {
  const { lottoS, config } = ctx
  const top = topRitardatari(lottoS, 6)
  const perWheel = WHEELS.map((w) => {
    let best = 1
    for (let n = 2; n <= 90; n++) if (lottoS[w].rit[n] > lottoS[w].rit[best]) best = n
    return { w, n: best, rit: lottoS[w].rit[best] }
  })
  return (
    <div className="h-full flex flex-col">
      <SceneTitle kicker="Estrazioni consecutive senza uscire sulla ruota indicata" title="I grandi ritardatari" />
      <div className="grid grid-cols-[1fr_560px] gap-14 flex-1 min-h-0">
        <div className="flex flex-col justify-between">
          {top.map((t, i) => (
            <motion.div key={`${t.w}${t.n}`} {...fade(0.15 + i * 0.08, 16)} className="grid grid-cols-[96px_1fr_170px] items-center gap-7">
              <Ball n={t.n} size={88} delay={0.25 + i * 0.08} />
              <div>
                <div className="flex items-baseline gap-4">
                  <span className="font-cond font-bold text-[40px] leading-none">{WHEEL_NAMES[t.w]}</span>
                  {config.showSmorfia && <span className="text-[24px] text-white/55">{SMORFIA[t.n]}</span>}
                </div>
                <div className="mt-3 flex items-center gap-4">
                  <DelayBar value={t.rit} record={t.max} delay={0.4 + i * 0.08} />
                  <span className="text-[20px] text-white/50 whitespace-nowrap tnum">record {t.max}</span>
                </div>
              </div>
              <div className="text-right">
                <div className="font-cond font-black text-[72px] leading-none tnum text-[#ff6a5b]">{t.rit}</div>
                <div className="text-[18px] text-white/55 -mt-1">estrazioni</div>
              </div>
            </motion.div>
          ))}
        </div>
        <motion.div {...fade(0.4)} className="glass rounded-[28px] px-7 py-6 flex flex-col">
          <div className="text-[24px] text-white/60 mb-2">Il più atteso di ogni ruota</div>
          <div className="flex-1 flex flex-col justify-between">
            {perWheel.map((p, i) => (
              <div key={p.w} className="flex items-center gap-4 text-[26px]">
                <span className="w-[200px] font-semibold">{WHEEL_NAMES[p.w]}</span>
                <Ball n={p.n} size={40} delay={0.6 + i * 0.05} />
                <span className="ml-auto tnum text-white/80">{p.rit}</span>
              </div>
            ))}
          </div>
        </motion.div>
      </div>
    </div>
  )
}

/* ---------------- 4. Frequenti ---------------- */
export function FrequentiScene({ ctx }) {
  const { lottoS, config } = ctx
  const h = heat(lottoS)
  const vals = h.slice(1)
  const min = Math.min(...vals), max = Math.max(...vals)
  const top = topFrequenti(lottoS, 6)
  const coldest = vals.indexOf(min) + 1
  const hottest = vals.indexOf(max) + 1
  const color = (v) => {
    const t = (v - min) / (max - min || 1)
    // cold violet -> warm red -> gold
    const hue = 270 + t * 135
    return `oklch(${0.42 + t * 0.4} ${0.09 + t * 0.12} ${hue % 360})`
  }
  return (
    <div className="h-full flex flex-col">
      <SceneTitle kicker={`Uscite di ogni numero nelle ultime ${config.lottoWindow} estrazioni, sommate su tutte le ruote`} title="La mappa dei numeri caldi" />
      <div className="grid grid-cols-[auto_1fr] gap-14 flex-1 min-h-0">
        <div className="grid grid-cols-10 gap-[8px] content-start">
          {vals.map((v, i) => (
            <motion.div
              key={i}
              initial={{ opacity: 0, scale: 0.4, rotateX: 90 }}
              animate={{ opacity: 1, scale: 1, rotateX: 0 }}
              transition={{ delay: 0.2 + ((i % 10) + Math.floor(i / 10)) * 0.04, type: 'spring', stiffness: 200, damping: 18 }}
              className="w-[84px] h-[60px] rounded-xl grid place-items-center relative"
              style={{ background: color(v), boxShadow: i + 1 === hottest ? '0 0 0 3px #ffc93c, 0 0 30px #ffc93c88' : 'none' }}
            >
              <span className="font-cond font-extrabold text-[30px] leading-none">{i + 1}</span>
              <span className="absolute bottom-1 right-2 text-[14px] text-white/75 tnum">{v}</span>
            </motion.div>
          ))}
        </div>
        <div className="flex flex-col gap-6">
          <motion.div {...fade(0.5)} className="glass rounded-[28px] p-7">
            <div className="text-[26px] text-white/60 mb-4">I più usciti per ruota</div>
            <div className="flex flex-col gap-4">
              {top.map((t, i) => (
                <div key={`${t.w}${t.n}`} className="flex items-center gap-5">
                  <Ball n={t.n} size={58} delay={0.7 + i * 0.07} kind="oro" />
                  <span className="text-[30px] font-semibold">{WHEEL_NAMES[t.w]}</span>
                  <span className="ml-auto text-[28px] tnum text-white/80">{t.freq} volte</span>
                </div>
              ))}
            </div>
          </motion.div>
          <motion.div {...fade(0.8)} className="glass rounded-[28px] p-7 flex items-center gap-6">
            <Ball n={coldest} size={80} kind="ghost" delay={1.2} />
            <div>
              <div className="text-[24px] text-white/60">Il più freddo su tutte le ruote</div>
              <div className="text-[30px] font-semibold">{min} uscite in {config.lottoWindow} estrazioni</div>
            </div>
          </motion.div>
          <div className="flex items-center gap-3 text-[20px] text-white/55 mt-auto">
            <span>meno uscite</span>
            <span className="h-3 flex-1 rounded-full" style={{ background: `linear-gradient(90deg, ${color(min)}, ${color((min + max) / 2)}, ${color(max)})` }} />
            <span>più uscite</span>
          </div>
        </div>
      </div>
    </div>
  )
}

/* ---------------- 5. Ruota in primo piano ---------------- */
export function RuotaScene({ ctx }) {
  const { lotto, lottoS, round, quality, config } = ctx
  const w = WHEELS[round % WHEELS.length]
  const s = lottoS[w]
  const last = lotto.at(-1).w[w] || []
  const rank = (arr) => Array.from({ length: 90 }, (_, i) => ({ n: i + 1, v: arr[i + 1] })).sort((a, b) => b.v - a.v || a.n - b.n).slice(0, 5)
  const rit = rank(s.rit), fr = rank(s.freq)
  const cadMax = Math.max(...s.cad, 1)
  return (
    <div className="h-full flex flex-col">
      <div className="grid grid-cols-[1fr_760px] gap-10 items-end">
        <div>
          <motion.div {...fade(0)} className="text-[30px] text-white/65">Ruota in primo piano</motion.div>
          <motion.div {...fade(0.08)} className="font-cond font-black text-[190px] leading-[0.85] tracking-tight">{WHEEL_NAMES[w]}</motion.div>
        </div>
        <div>
          <motion.div {...fade(0.3)} className="text-[24px] text-white/60 mb-1">Ultimi estratti · {fmtLong(lotto.at(-1).date)}</motion.div>
          <BallRow items={last.map((n) => ({ n, kind: 'lotto' }))} quality={quality} delay={0.4} step={0.22} className="w-full h-[150px]" />
        </div>
      </div>
      <div className="grid grid-cols-3 gap-8 mt-8 flex-1 min-h-0">
        <Panel title="Ritardatari" delay={0.4}>
          {rit.map((r, i) => (
            <Row key={r.n} n={r.n} i={i} smorfia={config.showSmorfia}>
              <span className="font-cond font-extrabold text-[46px] text-[#ff6a5b] tnum">{r.v}</span>
            </Row>
          ))}
        </Panel>
        <Panel title={`Frequenti · ultime ${config.lottoWindow}`} delay={0.55}>
          {fr.map((r, i) => (
            <Row key={r.n} n={r.n} i={i} kind="oro" smorfia={config.showSmorfia}>
              <span className="font-cond font-extrabold text-[46px] text-gold tnum">{r.v}</span>
            </Row>
          ))}
        </Panel>
        <Panel title="Cadenze in ritardo (numeri che finiscono per…)" delay={0.7}>
          <div className="grid grid-cols-10 gap-3 items-end h-full pb-2">
            {s.cad.map((c, i) => (
              <div key={i} className="flex flex-col items-center gap-2 h-full justify-end">
                <span className="text-[20px] tnum text-white/75">{c}</span>
                <motion.div
                  className="w-full rounded-t-lg"
                  style={{ background: c === cadMax ? 'linear-gradient(#ffc93c,#ff6a3d)' : 'linear-gradient(#8b6dff,#4b3aa8)' }}
                  initial={{ height: 0 }} animate={{ height: `${Math.max(4, (c / cadMax) * 72)}%` }}
                  transition={{ delay: 0.9 + i * 0.05, duration: 1, ease: [0.2, 0.8, 0.2, 1] }}
                />
                <span className="font-cond font-bold text-[30px]">{i}</span>
              </div>
            ))}
          </div>
        </Panel>
      </div>
    </div>
  )
}
function Panel({ title, delay, children }) {
  return (
    <motion.div {...fade(delay)} className="glass rounded-[28px] p-7 flex flex-col min-h-0">
      <div className="text-[25px] text-white/60 mb-3">{title}</div>
      <div className="flex-1 flex flex-col justify-between min-h-0">{children}</div>
    </motion.div>
  )
}
function Row({ n, i, kind = '', smorfia, children }) {
  return (
    <div className="flex items-center gap-4">
      <Ball n={n} size={58} kind={kind} delay={0.7 + i * 0.07} />
      {smorfia && <span className="text-[22px] text-white/55 truncate">{SMORFIA[n]}</span>}
      <span className="ml-auto">{children}</span>
    </div>
  )
}

/* ---------------- 6. SuperEnalotto ---------------- */
export function SuperStatsScene({ ctx }) {
  const { se, seS, config } = ctx
  const since = config.seWindow ? `ultimi ${config.seWindow} concorsi` : `dal ${se[0].date.slice(0, 4)}`
  return (
    <div className="h-full flex flex-col">
      <SceneTitle kicker={`Statistiche su ${seS.count.toLocaleString('it-IT')} concorsi · ${since}`} title="SuperEnalotto in numeri" />
      <div className="grid grid-cols-[1fr_1fr_520px] gap-8 flex-1 min-h-0">
        <motion.div {...fade(0.2)} className="glass rounded-[28px] p-7 flex flex-col">
          <div className="text-[26px] text-white/60 mb-3">Ritardatari · concorsi di assenza</div>
          <div className="flex-1 flex flex-col justify-between">
            {seS.topRit.slice(0, 5).map((r, i) => (
              <div key={r.n} className="grid grid-cols-[72px_1fr_90px] items-center gap-5">
                <Ball n={r.n} kind="se" size={66} delay={0.35 + i * 0.07} />
                <DelayBar value={r.v} record={seS.max[r.n]} color="#18d48f" delay={0.5 + i * 0.07} />
                <span className="font-cond font-extrabold text-[46px] tnum text-right text-emerald">{r.v}</span>
              </div>
            ))}
          </div>
        </motion.div>
        <motion.div {...fade(0.35)} className="glass rounded-[28px] p-7 flex flex-col">
          <div className="text-[26px] text-white/60 mb-3">I più estratti · {since}</div>
          <div className="flex-1 flex flex-col justify-between">
            {seS.topFreq.slice(0, 5).map((r, i) => (
              <div key={r.n} className="grid grid-cols-[72px_1fr_110px] items-center gap-5">
                <Ball n={r.n} kind="ss" size={66} delay={0.5 + i * 0.07} />
                <DelayBar value={r.v} record={seS.topFreq[0].v} color="#ffc93c" delay={0.6 + i * 0.07} />
                <span className="font-cond font-extrabold text-[46px] tnum text-right text-gold">{r.v}</span>
              </div>
            ))}
          </div>
        </motion.div>
        <div className="flex flex-col gap-5">
          <motion.div {...fade(0.5)} className="glass rounded-[28px] px-7 py-5">
            <div className="text-[24px] text-white/60 mb-3">Jolly più in ritardo</div>
            <div className="flex justify-between">
              {seS.topRitJ.map((r, i) => (
                <div key={r.n} className="flex flex-col items-center gap-2">
                  <Ball n={r.n} kind="jolly" size={70} delay={0.8 + i * 0.1} />
                  <span className="text-[22px] tnum text-white/80">{r.v} conc.</span>
                </div>
              ))}
            </div>
          </motion.div>
          <motion.div {...fade(0.65)} className="glass rounded-[28px] px-7 py-5">
            <div className="text-[24px] text-white/60 mb-3">SuperStar più in ritardo</div>
            <div className="flex justify-between">
              {seS.topRitS.map((r, i) => (
                <div key={r.n} className="flex flex-col items-center gap-2">
                  <Ball n={r.n} kind="ss" size={70} delay={1 + i * 0.1} />
                  <span className="text-[22px] tnum text-white/80">{r.v} conc.</span>
                </div>
              ))}
            </div>
          </motion.div>
          <motion.div {...fade(0.8)} className="glass rounded-[28px] px-7 py-5 flex-1 flex flex-col justify-between gap-2">
            <div className="text-[26px] text-white/60">Ultimi concorsi</div>
            {se.slice(-2).reverse().map((d) => (
              <div key={d.date} className="flex items-center gap-2">
                <span className="w-[92px] text-[20px] text-white/60">{d.date.slice(8)}/{d.date.slice(5, 7)}</span>
                {d.nums.map((n) => <Ball key={n} n={n} size={42} kind="se" pop={false} />)}
              </div>
            ))}
          </motion.div>
        </div>
      </div>
    </div>
  )
}

/* ---------------- 7. Numero del giorno ---------------- */
export function SmorfiaScene({ ctx }) {
  const { lottoS, seS, config, quality } = ctx
  const n = numeroDelGiorno()
  const rows = WHEELS.map((w) => ({ w, rit: lottoS[w].rit[n], max: lottoS[w].max[n] }))
  const most = rows.reduce((a, b) => (b.rit > a.rit ? b : a))
  return (
    <div className="h-full grid grid-cols-[640px_1fr] gap-16 items-center">
      <div className="flex flex-col items-center">
        <BallRow items={[{ n, kind: 'oro' }]} quality={quality} delay={0.2} className="w-[600px] h-[600px]" />
      </div>
      <div className="flex flex-col h-full justify-center">
        <motion.div {...fade(0.1)} className="text-[32px] text-white/65">Il numero del giorno</motion.div>
        <motion.div {...fade(0.2)} className="font-cond font-black text-[140px] leading-[0.92]">
          {config.showSmorfia ? <>{n}, <span className="gold-text">{SMORFIA[n].toLowerCase()}</span></> : <span className="gold-text">{n}</span>}
        </motion.div>
        <motion.div {...fade(0.35)} className="text-[30px] text-white/80 mt-4">
          Su {WHEEL_NAMES[most.w]} manca da <b className="text-white">{most.rit}</b> estrazioni · al SuperEnalotto da <b className="text-white">{seS.rit[n]}</b> concorsi
        </motion.div>
        <div className="grid grid-cols-11 gap-3 mt-10 h-[260px] items-end">
          {rows.map((r, i) => (
            <div key={r.w} className="flex flex-col items-center justify-end h-full gap-2">
              <span className="text-[22px] tnum text-white/80">{r.rit}</span>
              <motion.div
                className="w-full rounded-t-xl"
                style={{ background: r.w === most.w ? 'linear-gradient(#ffc93c,#ff6a3d)' : 'linear-gradient(#ff6a5b,#a3201a)' }}
                initial={{ height: 0 }} animate={{ height: `${Math.max(3, (r.rit / Math.max(most.rit, 1)) * 78)}%` }}
                transition={{ delay: 0.6 + i * 0.05, duration: 1.1, ease: [0.2, 0.8, 0.2, 1] }}
              />
              <span className="text-[19px] text-white/65">{WHEEL_NAMES[r.w].slice(0, 3)}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

export const SCENE_COMPONENTS = {
  ...CLUB_SCENES,
  jackpot: { C: JackpotScene, mood: 'gold' },
  lotto: { C: LottoScene, mood: 'lotto' },
  ritardatari: { C: RitardatariScene, mood: 'lotto' },
  frequenti: { C: FrequentiScene, mood: 'lotto' },
  ruota: { C: RuotaScene, mood: 'lotto' },
  superstats: { C: SuperStatsScene, mood: 'se' },
  smorfia: { C: SmorfiaScene, mood: 'gold' },
}
