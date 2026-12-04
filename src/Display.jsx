import { useEffect, useMemo, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import Background from './three/Background.jsx'
import { SCENE_COMPONENTS } from './scenes/index.jsx'
import { useStore, useDraws, onCommand } from './lib/store.js'
import CustomScene from './custom/CustomScene.jsx'
import { THEMES, buildPlaylist, onAir } from './custom/model.js'
import { nextMatch } from './custom/helpers.js'
import { applyFeed, feedUrl, useFeeds } from './custom/feed.js'
import { useClub, CLUB_RULES, isMatchDay } from './club/club.js'
import { lottoStats, seStats, topRitardatari, diecieLotto } from './lib/stats.js'
import { nextDraw, fmtLong, euro, isoLocal, cap } from './lib/dates.js'
import { SCENES, WHEEL_NAMES } from './lib/constants.js'
import { startAutoUpdate } from './lib/updater.js'

const W = 1920, H = 1080

function useNow(ms = 1000) {
  const [now, setNow] = useState(() => new Date())
  useEffect(() => { const t = setInterval(() => setNow(new Date()), ms); return () => clearInterval(t) }, [ms])
  return now
}

function useStageScale() {
  const [s, setS] = useState(1)
  useEffect(() => {
    const f = () => setS(Math.min(window.innerWidth / W, window.innerHeight / H))
    f(); window.addEventListener('resize', f)
    return () => window.removeEventListener('resize', f)
  }, [])
  return s
}

export default function Display({ preview = false }) {
  const { config } = useStore()
  const { lotto, se } = useDraws()
  const now = useNow(1000)
  const scale = useStageScale()
  const lottoS = useMemo(() => lottoStats(lotto, config.lottoWindow), [lotto, config.lottoWindow])
  const seS = useMemo(() => seStats(se, config.seWindow), [se, config.seWindow])
  const next = nextDraw(now, config.nextDrawOverride)

  const minute = `${now.getHours()}:${now.getMinutes()}`
  const club = useClub(config.club, now)
  const active = useMemo(() => {
    // the Polisportiva screens are on air only when they have something to say (club/club.js)
    const available = (id) => {
      const S = SCENE_COMPONENTS[id]
      if (!S) return false
      return S.club ? !!club && CLUB_RULES[id](club, now) : true
    }
    const list = buildPlaylist(config.scenes, config.custom || {}, available, now)
    // match day: "Prossima partita" twice per round, half a round apart
    const i = list.findIndex((s) => s.id === 'partita')
    if (i >= 0 && list.length > 3 && isMatchDay(club, now)) list.splice((i + Math.ceil(list.length / 2)) % list.length + 1, 0, list[i])
    return list
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [config.scenes, config.custom, minute, club])
  const [forced, setForced] = useState(null) // custom screen shown on request from the configuration
  const [idx, setIdx] = useState(0)
  const [round, setRound] = useState(0)
  const [paused, setPaused] = useState(false)
  const [pulse, setPulse] = useState(0)
  const [splash, setSplash] = useState(null)
  const [idle, setIdle] = useState(false)
  const forcedEntry = forced && config.custom?.[forced.id] ? { id: forced.id, custom: true, dur: config.scenes.find((x) => x.id === forced.id)?.dur || 15 } : null
  const cur = forcedEntry || active[idx % Math.max(active.length, 1)]

  const activeRef = useRef(active)
  activeRef.current = active
  function go(dir) {
    const a = activeRef.current
    if (!a.length) return
    setIdx((i) => {
      const n = (((i + dir) % a.length) + a.length) % a.length
      if (a[n]?.id === 'ruota') setRound((r) => r + 1)
      return n
    })
    setPulse((p) => p + 1)
  }
  // auto rotation
  useEffect(() => {
    if (!cur || paused) return
    const t = setTimeout(() => (forcedEntry ? (setForced(null), setPulse((p) => p + 1)) : go(1)), cur.dur * 1000)
    return () => clearTimeout(t)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [idx, paused, cur?.id, cur?.dur, active.length, forced])
  function jumpTo(id) {
    const i = active.findIndex((s) => s.id === id)
    if (i >= 0) { setIdx(i); setPulse((p) => p + 1) }
  }

  // "show now" from the configuration window
  useEffect(() => onCommand((cmd) => { if (cmd.type === 'show') { setForced({ id: cmd.id, at: Date.now() }); setPulse((p) => p + 1) } }), [])

  // new draw detection -> splash + jump
  const lastSeen = useRef({ l: lotto.at(-1).date, s: se.at(-1).date })
  useEffect(() => {
    const l = lotto.at(-1).date, s = se.at(-1).date
    if (l > lastSeen.current.l) { setSplash({ game: 'Lotto', date: l }); setTimeout(() => jumpTo('lotto'), 3800) }
    else if (s > lastSeen.current.s) { setSplash({ game: 'SuperEnalotto', date: s }); setTimeout(() => jumpTo('jackpot'), 3800) }
    lastSeen.current = { l, s }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lotto, se])
  useEffect(() => { if (splash) { const t = setTimeout(() => setSplash(null), 4200); return () => clearTimeout(t) } }, [splash])

  // background updates (only in the real display window)
  useEffect(() => (preview ? undefined : startAutoUpdate()), [preview])

  // Opened by "Proietta sul secondo schermo": go fullscreen by itself, but only on a screen other than
  // the main one, so it never covers the configuration. Works only where the browser allows it without
  // a click (AutomaticFullscreenAllowedForUrls policy); elsewhere it is refused quietly.
  useEffect(() => {
    if (preview || window.name !== 'vetrina-lotto' || !('getScreenDetails' in window)) return
    const t = setTimeout(async () => {
      try {
        // only if already allowed: never show a permission request on the display
        if ((await navigator.permissions.query({ name: 'window-management' })).state !== 'granted') return
        const det = await window.getScreenDetails()
        if (det.currentScreen?.isPrimary !== false || document.fullscreenElement) return
        await document.documentElement.requestFullscreen()
      } catch { /* no permission or refused */ }
    }, 800)
    return () => clearTimeout(t)
  }, [preview])

  // keyboard + idle cursor + keep screen awake
  useEffect(() => {
    if (preview) return
    let t
    const move = () => { setIdle(false); clearTimeout(t); t = setTimeout(() => setIdle(true), 2500) }
    const key = (e) => {
      if (e.key === 'ArrowRight') go(1)
      else if (e.key === 'ArrowLeft') go(-1)
      else if (e.key === ' ') setPaused((p) => !p)
      else if (e.key.toLowerCase() === 'c') location.hash = 'config'
      else if (e.key.toLowerCase() === 'f') toggleFs()
    }
    window.addEventListener('mousemove', move); window.addEventListener('keydown', key)
    move()
    // eslint-disable-next-line no-unused-expressions
    let lock
    const wake = async () => { try { lock = await navigator.wakeLock?.request('screen') } catch { /* not allowed */ } }
    wake(); document.addEventListener('visibilitychange', wake)
    return () => {
      window.removeEventListener('mousemove', move); window.removeEventListener('keydown', key)
      document.removeEventListener('visibilitychange', wake); lock?.release?.().catch(() => {}); clearTimeout(t)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [preview])

  const feedVersion = useFeeds(Object.values(config.custom || {}).map(feedUrl))
  const ctx = { lotto, se, lottoS, seS, config, next, round, quality: config.quality, club }
  const customData = cur?.custom ? config.custom?.[cur.id] : null
  const S = cur ? (customData ? { C: null, mood: 'custom' } : SCENE_COMPONENTS[cur.id]) : null
  const mood = S?.mood || 'lotto'
  const theme = customData ? THEMES[customData.theme] || THEMES.rosso : null

  const ticker = useMemo(() => {
    const top = topRitardatari(lottoS, 3)
    const d = lotto.at(-1)
    const dl = diecieLotto(d)
    const lastSE = se.at(-1)
    const items = [
      ...config.ticker.filter(Boolean),
      `Lotto di ${fmtLong(d.date)}: Numero Oro ${dl.oro}, Doppio Oro ${dl.doppio.join(' e ')}`,
      `SuperEnalotto n. ${lastSE.n}: ${lastSE.nums.join(' ')} · Jolly ${lastSE.jolly} · SuperStar ${lastSE.ss}`,
      ...top.map((t) => `Il ${t.n} su ${WHEEL_NAMES[t.w]} manca da ${t.rit} estrazioni`),
    ]
    // upcoming matches of the club screens that are on air
    for (const s of config.scenes) {
      const c = s.custom && s.on && applyFeed(config.custom?.[s.id])
      if (!c || c.template !== 'calcio' || !onAir(c)) continue
      const m = nextMatch(c.matches)
      if (m) items.push(`${c.team || 'Calcio a 5'}: ${fmtLong(m.date)}${m.time ? ` ore ${m.time}` : ''}, ${m.home !== false ? `${c.team} – ${m.opponent}` : `${m.opponent} – ${c.team}`}${m.place ? ` · ${m.place}` : ''}`)
    }
    // the Polisportiva
    if (club) {
      const name = club.team.replace(/\s+(19|20)\d\d$/, '')
      const n = club.next
      if (n) items.push(`${name}: ${fmtLong(n.date)}${n.time ? ` ore ${n.time}` : ''}, ${n.home ? `${name} – ${n.opponent}` : `${n.opponent} – ${name}`}${n.place ? ` · ${n.place}` : ''}`)
      if (club.last) items.push(`Ultimo risultato: ${club.last.home} ${club.last.hg}-${club.last.ag} ${club.last.away}`)
      if (club.pos) items.push(`${name} ${club.pos}ª in classifica con ${club.row.pt} punti`)
    }
    if (next && config.jackpot && config.jackpotFor >= isoLocal(next)) items.splice(1, 0, `Jackpot SuperEnalotto per ${fmtLong(next)}: ${euro(config.jackpot)} €`)
    return items
  }, [config.ticker, config.jackpot, config.jackpotFor, config.scenes, config.custom, lottoS, lotto, se, next, feedVersion, club])

  return (
    <div className={`fixed inset-0 overflow-hidden bg-ink ${idle && !preview ? 'hide-cursor' : ''}`}>
      <MoodGlow mood={mood} theme={theme} />
      <Background mood={mood} pulse={pulse} quality={config.quality} orb={theme?.orb} />
      <div
        className="absolute left-1/2 top-1/2"
        style={{ width: W, height: H, transform: `translate(-50%,-50%) scale(${scale})` }}
      >
        <Header config={config} now={now} active={active} idx={forcedEntry ? -1 : idx % Math.max(active.length, 1)} cur={cur} paused={paused} next={next} />
        <main className="absolute left-[72px] right-[72px] top-[150px] bottom-[110px]">
          <AnimatePresence mode="wait">
            {S && (
              <motion.div
                key={`${cur.id}-${idx}-${round}-${forced?.at || ''}`}
                className="absolute inset-0"
                initial={{ opacity: 0, filter: 'blur(14px)', scale: 1.02 }}
                animate={{ opacity: 1, filter: 'blur(0px)', scale: 1 }}
                exit={{ opacity: 0, filter: 'blur(10px)', scale: 0.985 }}
                transition={{ duration: 0.6, ease: [0.2, 0.8, 0.2, 1] }}
              >
                {customData ? <CustomScene c={customData} dur={cur.dur} /> : <S.C ctx={ctx} />}
              </motion.div>
            )}
          </AnimatePresence>
          {!S && <div className="h-full grid place-items-center text-[40px] text-white/60">Nessuna schermata attiva: accendine almeno una in configurazione</div>}
        </main>
        <Ticker items={ticker} />
      </div>
      <AnimatePresence>{splash && <Splash splash={splash} scale={scale} />}</AnimatePresence>
      {!preview && (
        <div className={`fixed top-4 right-4 flex gap-2 transition-opacity duration-500 ${idle ? 'opacity-0 pointer-events-none' : 'opacity-100'}`}>
          <button onClick={toggleFs} className="rounded-full bg-white/10 hover:bg-white/20 backdrop-blur px-5 py-3 text-[15px]">Schermo intero (F)</button>
          <a href="#config" className="rounded-full bg-white text-ink px-5 py-3 text-[15px] font-semibold">Configurazione (C)</a>
        </div>
      )}
    </div>
  )
}

function toggleFs() {
  try {
    if (document.fullscreenElement) document.exitFullscreen()
    else document.documentElement.requestFullscreen()
  } catch { /* refused */ }
}

function MoodGlow({ mood, theme }) {
  const bg = {
    lotto: 'radial-gradient(1200px 800px at 85% 10%, #5a0f12 0%, transparent 60%), radial-gradient(1000px 700px at 0% 100%, #3a1a05 0%, transparent 60%)',
    se: 'radial-gradient(1200px 800px at 85% 10%, #053a28 0%, transparent 60%), radial-gradient(1000px 700px at 0% 100%, #2b2306 0%, transparent 60%)',
    gold: 'radial-gradient(1200px 800px at 80% 0%, #4a3205 0%, transparent 60%), radial-gradient(1000px 700px at 0% 100%, #4a0e14 0%, transparent 60%)',
    calcio: 'radial-gradient(1200px 800px at 85% 5%, #0b3d24 0%, transparent 60%), radial-gradient(1000px 700px at 0% 100%, #3d2e08 0%, transparent 60%)',
  }
  return (
    <AnimatePresence>
      <motion.div key={theme ? theme.soft : mood} className="absolute inset-0"
        style={{ background: theme ? `radial-gradient(1300px 900px at 80% 5%, ${theme.soft} 0%, transparent 62%), radial-gradient(1100px 800px at 0% 100%, ${theme.soft}cc 0%, transparent 60%)` : bg[mood] }}
        initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 1.6 }} />
    </AnimatePresence>
  )
}

function Header({ config, now, active, idx, cur, paused, next }) {
  const label = !cur ? '' : cur.custom ? config.custom?.[cur.id]?.name || config.custom?.[cur.id]?.title || '' : SCENES[cur.id]?.label || ''
  return (
    <header className="absolute left-[72px] right-[72px] top-[40px] h-[90px] flex items-center gap-10">
      <div className="min-w-0">
        <div className="font-wide font-extrabold text-[40px] leading-none truncate">{config.shopName}</div>
        <div className="text-[22px] text-white/55 mt-1 truncate">{config.subtitle}</div>
      </div>
      <div className="flex-1 flex flex-col items-center gap-3">
        <div className="text-[20px] text-white/60 h-6">{label}{paused ? ' · in pausa' : ''}</div>
        <div className="flex gap-2">
          {active.map((s, i) => (
            <div key={`${s.id}${i}`} className="h-[6px] rounded-full bg-white/12 overflow-hidden" style={{ width: Math.max(16, Math.min(64, 620 / active.length - 8)) }}>
              {i < idx && <div className="h-full w-full bg-white/70" />}
              {i === idx && (
                <motion.div key={`${s.id}${idx}`} className="h-full bg-white" initial={{ width: 0 }}
                  animate={{ width: paused ? '0%' : '100%' }} transition={{ duration: paused ? 0 : s.dur, ease: 'linear' }} />
              )}
            </div>
          ))}
        </div>
      </div>
      <div className="text-right">
        <div className="font-cond font-bold text-[56px] leading-none tnum">
          {String(now.getHours()).padStart(2, '0')}<span className="animate-pulse">:</span>{String(now.getMinutes()).padStart(2, '0')}
        </div>
        <div className="text-[20px] text-white/60">{cap(fmtLong(now))}{next && isoLocal(next) === isoLocal(now) ? ' · estrazione alle 20' : ''}</div>
      </div>
    </header>
  )
}

function Ticker({ items }) {
  const text = items.join('     ◆     ')
  const dur = Math.max(40, text.length * 0.16)
  return (
    <footer className="absolute left-0 right-0 bottom-0 h-[84px] flex items-stretch bg-black/55 backdrop-blur border-t border-white/10">
      <div className="flex items-center gap-4 px-8 bg-black/60 shrink-0">
        <span className="w-[54px] h-[54px] rounded-full border-[5px] border-[#e0302a] grid place-items-center font-display font-black text-[20px] bg-white text-ink">18+</span>
        <span className="text-[19px] leading-tight text-white/85 w-[330px]">Il gioco è vietato ai minori e può causare dipendenza patologica</span>
      </div>
      <div className="flex-1 overflow-hidden flex items-center" style={{ maskImage: 'linear-gradient(90deg, transparent, #000 4%, #000 96%, transparent)' }}>
        <div className="marquee whitespace-nowrap text-[28px] text-white/90" style={{ '--dur': `${dur}s` }}>
          <span className="pr-24">{text}</span><span className="pr-24">{text}</span>
        </div>
      </div>
    </footer>
  )
}

function Splash({ splash }) {
  return (
    <motion.div className="fixed inset-0 z-50 grid place-items-center bg-black/70 backdrop-blur-md"
      initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
      <motion.div initial={{ scale: 0.6, rotate: -4 }} animate={{ scale: 1, rotate: 0 }} transition={{ type: 'spring', stiffness: 140, damping: 12 }}
        className="text-center">
        <div className="text-[3vw] text-white/70">{splash.game} · {fmtLong(splash.date)}</div>
        <div className="font-cond font-black text-[11vw] leading-none gold-text">Nuova estrazione</div>
      </motion.div>
    </motion.div>
  )
}
