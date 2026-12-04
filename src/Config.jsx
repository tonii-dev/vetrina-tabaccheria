import { useEffect, useMemo, useRef, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import {
  useStore, useDraws, setConfig, addLottoDraws, addSEDraws, removeLotto, removeSE,
  exportBackup, importBackup, resetAll, DEFAULT_CONFIG,
} from './lib/store.js'
import { SCENES, WHEELS, WHEEL_NAMES } from './lib/constants.js'
import { fmtLongY, fmtLong, nextDraw, isoLocal, euro, lastExpectedDraw, cap } from './lib/dates.js'
import { updateNow } from './lib/updater.js'
import { SEED } from './lib/data.js'
import { Ball } from './components.jsx'
import Editor from './custom/Editor.jsx'
import ClubTab from './club/ClubTab.jsx'
import { TEMPLATES, status, STATUS_LABEL } from './custom/model.js'
import { Card, Field, input, btn, btnDark, btnLight, Toggle } from './ui.jsx'

const TABS = [
  { id: 'vetrina', label: 'Vetrina' },
  { id: 'schermate', label: 'Le tue schermate' },
  { id: 'club', label: 'Polisportiva' },
  { id: 'estrazioni', label: 'Nuova estrazione' },
  { id: 'jackpot', label: 'Jackpot e calendario' },
  { id: 'aggiornamento', label: 'Aggiornamento automatico' },
  { id: 'backup', label: 'Backup' },
  { id: 'guida', label: 'Secondo monitor' },
]

export default function Config() {
  const [tab, setTab] = useState('vetrina')
  const [selected, setSelected] = useState(null)
  const editCustom = (id) => { setSelected(id); setTab('schermate'); window.scrollTo(0, 0) }
  const { config } = useStore()
  const { lotto, se } = useDraws()
  const next = nextDraw(new Date(), config.nextDrawOverride)
  const expected = lastExpectedDraw()
  const missing = expected && (lotto.at(-1).date < expected || se.at(-1).date < expected)
  const jackpotStale = next && config.jackpotFor < isoLocal(next)

  return (
    <div className="min-h-full bg-[#f4efe6] text-[#17131c]">
      <header className="sticky top-0 z-20 bg-[#17131c] text-white">
        <div className="max-w-[1240px] mx-auto px-5 py-4 flex flex-wrap items-center gap-4">
          <div className="flex items-center gap-3 mr-auto">
            <span className="ball" style={{ width: 40, height: 40, fontSize: 16 }}>90</span>
            <div>
              <div className="font-wide font-extrabold text-[20px] leading-tight">Vetrina Lotto</div>
              <div className="text-[13px] text-white/60">Configurazione · {config.shopName}</div>
            </div>
          </div>
          <ProjectButton />
          <a href="#vetrina" className="rounded-full bg-[#e0302a] hover:bg-[#c92620] px-5 py-3 font-semibold text-[15px]">Apri la vetrina qui</a>
        </div>
        <nav className="max-w-[1240px] mx-auto px-3 flex overflow-x-auto">
          {TABS.map((t) => (
            <button key={t.id} onClick={() => setTab(t.id)}
              className={`px-4 py-3 text-[15px] whitespace-nowrap border-b-[3px] transition ${tab === t.id ? 'border-[#ffc93c] text-white' : 'border-transparent text-white/60 hover:text-white'}`}>
              {t.label}
            </button>
          ))}
        </nav>
      </header>

      <div className="max-w-[1240px] mx-auto px-5 py-8">
        <StatusStrip lotto={lotto} se={se} next={next} missing={missing} jackpotStale={jackpotStale} setTab={setTab} />
        <AnimatePresence mode="wait">
          <motion.div key={tab} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }} transition={{ duration: 0.25 }}>
            {tab === 'vetrina' && <VetrinaTab config={config} editCustom={editCustom} />}
            {tab === 'schermate' && <Editor config={config} selected={selected} setSelected={setSelected} />}
            {tab === 'club' && <ClubTab config={config} />}
            {tab === 'estrazioni' && <EstrazioniTab lotto={lotto} se={se} />}
            {tab === 'jackpot' && <JackpotTab config={config} next={next} />}
            {tab === 'aggiornamento' && <UpdateTab config={config} />}
            {tab === 'backup' && <BackupTab />}
            {tab === 'guida' && <GuidaTab />}
          </motion.div>
        </AnimatePresence>
      </div>
    </div>
  )
}

function StatusStrip({ lotto, se, next, missing, jackpotStale, setTab }) {
  return (
    <div className="grid gap-3 sm:grid-cols-3 mb-8">
      <div className="rounded-2xl bg-white/70 px-5 py-4">
        <div className="text-[13px] text-black/55">Ultimo Lotto in archivio</div>
        <div className="font-semibold text-[17px]">{fmtLongY(lotto.at(-1).date)}</div>
      </div>
      <div className="rounded-2xl bg-white/70 px-5 py-4">
        <div className="text-[13px] text-black/55">Ultimo SuperEnalotto</div>
        <div className="font-semibold text-[17px]">n. {se.at(-1).n} · {fmtLong(se.at(-1).date)}</div>
      </div>
      <div className="rounded-2xl bg-white/70 px-5 py-4">
        <div className="text-[13px] text-black/55">Prossima estrazione</div>
        <div className="font-semibold text-[17px]">{next ? `${cap(fmtLong(next))}, ore 20:00` : '—'}</div>
      </div>
      {(missing || jackpotStale) && (
        <div className="sm:col-span-3 rounded-2xl bg-[#fff3d1] border border-[#f0c75e] px-5 py-4 flex flex-wrap gap-3 items-center text-[15px]">
          <span className="font-semibold">Da fare:</span>
          {missing && <button className="underline" onClick={() => setTab('estrazioni')}>manca l'ultima estrazione, inseriscila o scaricala</button>}
          {jackpotStale && <button className="underline" onClick={() => setTab('jackpot')}>aggiorna il jackpot del prossimo concorso (finché non lo fai, la vetrina non mostra la cifra)</button>}
        </div>
      )}
    </div>
  )
}

/* ---------- Vetrina ---------- */
function VetrinaTab({ config, editCustom }) {
  const move = (i, d) => setConfig((c) => {
    const s = [...c.scenes]; const j = i + d
    if (j < 0 || j >= s.length) return {}
    ;[s[i], s[j]] = [s[j], s[i]]
    return { scenes: s }
  })
  const upd = (i, patch) => setConfig((c) => ({ scenes: c.scenes.map((s, k) => (k === i ? { ...s, ...patch } : s)) }))
  const total = config.scenes.filter((s) => s.on && (!s.custom || status(s, config.custom[s.id]) === 'onda')).reduce((a, s) => a + s.dur, 0)
  return (
    <div className="grid gap-6 lg:grid-cols-[1.4fr_1fr]">
      <Card title="Schermate e tempi" desc={`Le schermate accese girano in quest'ordine. Un giro completo dura ${Math.floor(total / 60)} min ${total % 60} s. Le tue schermate (promozioni, annunci) si creano in «Le tue schermate».`}>
        <ul className="divide-y divide-black/8">
          {config.scenes.map((s, i) => (
            <li key={s.id} className="py-4 grid grid-cols-[auto_1fr] sm:grid-cols-[auto_1fr_220px_auto] gap-x-4 gap-y-2 items-center">
              <Toggle on={s.on} onChange={(on) => upd(i, { on })} />
              {s.custom ? (
                <div className={s.on ? '' : 'opacity-50'}>
                  <div className="font-semibold text-[16px] flex items-center gap-2 flex-wrap">
                    {config.custom[s.id]?.name || config.custom[s.id]?.title || 'Senza titolo'}
                    <span className="rounded-full bg-[#e0302a]/10 text-[#c92620] text-[12px] px-2 py-0.5">{TEMPLATES[config.custom[s.id]?.template]?.label}</span>
                    <span className="text-[12px] text-black/45">{STATUS_LABEL[status(s, config.custom[s.id])]}</span>
                  </div>
                  <button className="text-[13px] underline text-black/60" onClick={() => editCustom(s.id)}>Modifica</button>
                </div>
              ) : (
                <div className={s.on ? '' : 'opacity-50'}>
                  <div className="font-semibold text-[16px]">{SCENES[s.id].label}</div>
                  <div className="text-[13px] text-black/55">{SCENES[s.id].hint}</div>
                </div>
              )}
              <div className="flex items-center gap-3 col-span-2 sm:col-span-1">
                <input type="range" min="8" max="60" value={s.dur} onChange={(e) => upd(i, { dur: +e.target.value })} className="flex-1 accent-[#e0302a]" aria-label={`Durata ${s.custom ? config.custom[s.id]?.name || 'schermata' : SCENES[s.id].label}`} />
                <span className="w-12 text-right tnum text-[15px]">{s.dur} s</span>
              </div>
              <div className="flex gap-1 col-span-2 sm:col-span-1 justify-end">
                <button className="w-11 h-11 rounded-full hover:bg-black/5" onClick={() => move(i, -1)} aria-label="Sposta su">↑</button>
                <button className="w-11 h-11 rounded-full hover:bg-black/5" onClick={() => move(i, 1)} aria-label="Sposta giù">↓</button>
              </div>
            </li>
          ))}
        </ul>
      </Card>
      <div className="grid gap-6 content-start">
        <Card title="La tua insegna">
          <div className="grid gap-4">
            <Field label="Nome della tabaccheria"><input className={input} value={config.shopName} onChange={(e) => setConfig({ shopName: e.target.value })} /></Field>
            <Field label="Sottotitolo"><input className={input} value={config.subtitle} onChange={(e) => setConfig({ subtitle: e.target.value })} /></Field>
          </div>
        </Card>
        <Card title="Statistiche">
          <div className="grid gap-4">
            <Field label="Frequenze Lotto calcolate sulle ultime" hint="Ritardi e record usano sempre l'archivio completo dal 1939.">
              <select className={input} value={config.lottoWindow} onChange={(e) => setConfig({ lottoWindow: +e.target.value })}>
                {[50, 100, 200, 500, 1000].map((v) => <option key={v} value={v}>{v} estrazioni</option>)}
              </select>
            </Field>
            <Field label="Frequenze SuperEnalotto calcolate su">
              <select className={input} value={config.seWindow} onChange={(e) => setConfig({ seWindow: +e.target.value })}>
                <option value={0}>Tutti i concorsi dal 2006</option>
                {[100, 300, 500, 1000].map((v) => <option key={v} value={v}>Ultimi {v} concorsi</option>)}
              </select>
            </Field>
            <Toggle on={config.showSmorfia} onChange={(v) => setConfig({ showSmorfia: v })} label="Mostra il significato nella smorfia napoletana" />
          </div>
        </Card>
        <Card title="Effetti 3D" desc="Se il computer scalda o le animazioni scattano, abbassa la qualità.">
          <div className="grid grid-cols-3 gap-2">
            {[['alta', 'Alta'], ['media', 'Media'], ['bassa', 'Leggera']].map(([v, l]) => (
              <button key={v} onClick={() => setConfig({ quality: v })}
                className={`${btn} ${config.quality === v ? 'bg-[#17131c] text-white' : 'bg-black/5'}`}>{l}</button>
            ))}
          </div>
        </Card>
      </div>
      <Card className="lg:col-span-2" title="Messaggi che scorrono in basso" desc="Orari, servizi, avvisi del negozio. Le notizie su ultime estrazioni e ritardatari si aggiungono da sole. Il messaggio sul divieto ai minori resta sempre visibile.">
        <TickerEditor list={config.ticker} />
      </Card>
    </div>
  )
}

function TickerEditor({ list }) {
  const [draft, setDraft] = useState('')
  const set = (l) => setConfig({ ticker: l })
  return (
    <div className="grid gap-3">
      {list.map((m, i) => (
        <div key={i} className="flex gap-2">
          <input className={input} value={m} onChange={(e) => set(list.map((x, k) => (k === i ? e.target.value : x)))} />
          <button className={btnLight} onClick={() => set(list.filter((_, k) => k !== i))}>Togli</button>
        </div>
      ))}
      <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); if (draft.trim()) { set([...list, draft.trim()]); setDraft('') } }}>
        <input className={input} placeholder="Es. Aperti anche la domenica mattina · Ricariche e pagamenti bollettini" value={draft} onChange={(e) => setDraft(e.target.value)} />
        <button className={btnDark}>Aggiungi</button>
      </form>
    </div>
  )
}

/* ---------- Estrazioni ---------- */
function parseLottoPaste(text) {
  const out = {}
  const alias = { BARI: 'BA', CAGLIARI: 'CA', FIRENZE: 'FI', GENOVA: 'GE', MILANO: 'MI', NAPOLI: 'NA', PALERMO: 'PA', ROMA: 'RM', TORINO: 'TO', VENEZIA: 'VE', NAZIONALE: 'RN', RN: 'RN', NZ: 'RN' }
  const re = /(BARI|CAGLIARI|FIRENZE|GENOVA|MILANO|NAPOLI|PALERMO|ROMA|TORINO|VENEZIA|NAZIONALE)[^0-9]{0,20}((?:\d{1,2}[^0-9a-z]{1,6}){4}\d{1,2})/gi
  for (const m of text.matchAll(re)) out[alias[m[1].toUpperCase()]] = m[2].match(/\d{1,2}/g).slice(0, 5).map(Number)
  return out
}

function validNums(arr, len) {
  return arr.length === len && arr.every((n) => Number.isInteger(n) && n >= 1 && n <= 90) && new Set(arr).size === len
}

function EstrazioniTab({ lotto, se }) {
  const { extraLotto, extraSE } = useStore()
  const expected = lastExpectedDraw() || isoLocal(new Date())
  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <LottoForm defaultDate={lotto.at(-1).date < expected ? expected : isoLocal(new Date())} />
      <SEForm defaultDate={se.at(-1).date < expected ? expected : isoLocal(new Date())} nextN={se.at(-1).n + 1} />
      <Card className="lg:col-span-2" title="Estrazioni aggiunte dopo l'installazione" desc="Quelle inserite a mano o scaricate. L'archivio di base arriva fino al 1° dicembre 2026 e non si può modificare.">
        <div className="grid gap-6 md:grid-cols-2">
          <div>
            <div className="font-semibold mb-2">Lotto</div>
            {extraLotto.length === 0 && <div className="text-black/50 text-[15px]">Nessuna ancora</div>}
            {[...extraLotto].reverse().slice(0, 12).map((d) => (
              <div key={d.date} className="flex items-center gap-3 py-2 border-b border-black/6">
                <span className="text-[15px] flex-1">{cap(fmtLongY(d.date))}</span>
                <span className="text-[13px] text-black/50">Bari {d.w.BA?.join(' ')}</span>
                <button className="text-[14px] text-[#c92620] min-h-[44px] px-2" onClick={() => removeLotto(d.date)}>Elimina</button>
              </div>
            ))}
          </div>
          <div>
            <div className="font-semibold mb-2">SuperEnalotto</div>
            {extraSE.length === 0 && <div className="text-black/50 text-[15px]">Nessuno ancora</div>}
            {[...extraSE].reverse().slice(0, 12).map((d) => (
              <div key={d.date} className="flex items-center gap-3 py-2 border-b border-black/6">
                <span className="text-[15px] flex-1">n. {d.n} · {fmtLong(d.date)}</span>
                <span className="text-[13px] text-black/50">{d.nums.join(' ')}</span>
                <button className="text-[14px] text-[#c92620] min-h-[44px] px-2" onClick={() => removeSE(d.date)}>Elimina</button>
              </div>
            ))}
          </div>
        </div>
      </Card>
    </div>
  )
}

function LottoForm({ defaultDate }) {
  const [date, setDate] = useState(defaultDate)
  const [vals, setVals] = useState(() => Object.fromEntries(WHEELS.map((w) => [w, ['', '', '', '', '']])))
  const [paste, setPaste] = useState('')
  const [msg, setMsg] = useState(null)
  const firstRef = useRef(null)

  const applyPaste = (t) => {
    setPaste(t)
    const p = parseLottoPaste(t)
    if (Object.keys(p).length) setVals((v) => ({ ...v, ...Object.fromEntries(Object.entries(p).map(([k, a]) => [k, a.map(String)])) }))
  }
  const setOne = (w, i, val) => setVals((v) => ({ ...v, [w]: v[w].map((x, k) => (k === i ? val.replace(/\D/g, '').slice(0, 2) : x)) }))
  const onKey = (e) => {
    // auto-advance after two digits
    if (e.target.value.length >= 2) {
      const all = [...e.target.form.querySelectorAll('input[data-n]')]
      const i = all.indexOf(e.target); all[i + 1]?.focus(); all[i + 1]?.select()
    }
  }
  const save = (e) => {
    e.preventDefault()
    const w = {}
    for (const k of WHEELS) {
      const arr = vals[k].map(Number)
      if (!validNums(arr, 5)) { setMsg({ err: true, t: `Controlla ${WHEEL_NAMES[k]}: servono 5 numeri diversi da 1 a 90` }); return }
      w[k] = arr
    }
    addLottoDraws([{ date, w }])
    setMsg({ err: false, t: `Salvata l'estrazione di ${fmtLong(date)}. La vetrina la mostra subito.` })
    setVals(Object.fromEntries(WHEELS.map((k) => [k, ['', '', '', '', '']])))
    setPaste('')
  }
  return (
    <Card title="Lotto" desc="Incolla il testo di una pagina con i risultati (es. «BARI 26 19 41 27 28 …») e le caselle si riempiono da sole, oppure scrivi i numeri: dopo due cifre passa alla casella successiva.">
      <form onSubmit={save} className="grid gap-4">
        <div className="grid grid-cols-[1fr] sm:grid-cols-[200px_1fr] gap-4">
          <Field label="Data"><input type="date" className={input} value={date} onChange={(e) => setDate(e.target.value)} /></Field>
          <Field label="Incolla i risultati"><textarea rows={2} className={input} value={paste} onChange={(e) => applyPaste(e.target.value)} placeholder="BARI 26 19 41 27 28  CAGLIARI 10 8 3 20 35 …" /></Field>
        </div>
        <div className="grid gap-2">
          {WHEELS.map((w, r) => (
            <div key={w} className="grid grid-cols-[100px_repeat(5,minmax(0,1fr))] gap-2 items-center">
              <span className="text-[15px] font-semibold">{WHEEL_NAMES[w]}</span>
              {vals[w].map((v, i) => (
                <input key={i} data-n ref={r === 0 && i === 0 ? firstRef : null} inputMode="numeric" value={v}
                  onChange={(e) => setOne(w, i, e.target.value)} onKeyUp={onKey}
                  className={`${input} text-center px-1 py-2 tnum`} aria-label={`${WHEEL_NAMES[w]} estratto ${i + 1}`} />
              ))}
            </div>
          ))}
        </div>
        {msg && <div className={`text-[15px] ${msg.err ? 'text-[#c92620]' : 'text-[#0f7a53]'}`}>{msg.t}</div>}
        <button className={btnDark}>Salva estrazione Lotto</button>
      </form>
    </Card>
  )
}

function SEForm({ defaultDate, nextN }) {
  const [date, setDate] = useState(defaultDate)
  const [n, setN] = useState(nextN)
  const [nums, setNums] = useState('')
  const [jolly, setJolly] = useState('')
  const [ss, setSs] = useState('')
  const [msg, setMsg] = useState(null)
  const parsed = (nums.match(/\d{1,2}/g) || []).map(Number)
  const save = (e) => {
    e.preventDefault()
    if (!validNums(parsed, 6)) return setMsg({ err: true, t: 'Servono 6 numeri diversi da 1 a 90' })
    const j = +jolly, s = +ss
    if (!(j >= 1 && j <= 90) || parsed.includes(j)) return setMsg({ err: true, t: 'Il Jolly deve essere da 1 a 90 e diverso dalla sestina' })
    if (!(s >= 1 && s <= 90)) return setMsg({ err: true, t: 'Il SuperStar deve essere da 1 a 90' })
    addSEDraws([{ date, n: +n, nums: [...parsed].sort((a, b) => a - b), jolly: j, ss: s }])
    setMsg({ err: false, t: `Salvato il concorso n. ${n}. Ricordati di aggiornare il jackpot.` })
    setNums(''); setJolly(''); setSs(''); setN(+n + 1)
  }
  return (
    <Card title="SuperEnalotto" desc="Scrivi o incolla i sei numeri in qualsiasi formato (spazi, trattini, virgole).">
      <form onSubmit={save} className="grid gap-4">
        <div className="grid grid-cols-2 gap-4">
          <Field label="Data"><input type="date" className={input} value={date} onChange={(e) => setDate(e.target.value)} /></Field>
          <Field label="Numero concorso"><input inputMode="numeric" className={input} value={n} onChange={(e) => setN(e.target.value.replace(/\D/g, ''))} /></Field>
        </div>
        <Field label="Combinazione vincente"><input className={input} value={nums} onChange={(e) => setNums(e.target.value)} placeholder="49 - 80 - 59 - 83 - 57 - 41" /></Field>
        <div className="flex gap-2 min-h-[52px] items-center">
          {parsed.slice(0, 6).map((x, i) => <Ball key={`${x}${i}`} n={x} kind="se" size={46} />)}
          {parsed.length > 6 && <span className="text-[#c92620] text-[14px]">troppi numeri</span>}
        </div>
        <div className="grid grid-cols-2 gap-4">
          <Field label="Jolly"><input inputMode="numeric" className={input} value={jolly} onChange={(e) => setJolly(e.target.value.replace(/\D/g, '').slice(0, 2))} /></Field>
          <Field label="SuperStar"><input inputMode="numeric" className={input} value={ss} onChange={(e) => setSs(e.target.value.replace(/\D/g, '').slice(0, 2))} /></Field>
        </div>
        {msg && <div className={`text-[15px] ${msg.err ? 'text-[#c92620]' : 'text-[#0f7a53]'}`}>{msg.t}</div>}
        <button className={btnDark}>Salva concorso SuperEnalotto</button>
      </form>
    </Card>
  )
}

/* ---------- Jackpot ---------- */
function JackpotTab({ config, next }) {
  const nextIso = next ? isoLocal(next) : ''
  const [val, setVal] = useState(String(config.jackpot || ''))
  const [saved, setSaved] = useState(false)
  const amount = Number(val.replace(/\./g, '').replace(',', '.').replace(/[^\d.]/g, '')) || 0
  const human = amount >= 1e6 ? `${(amount / 1e6).toLocaleString('it-IT', { maximumFractionDigits: 1 })} milioni` : euro(amount)
  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <Card title="Jackpot del prossimo concorso" desc="Il jackpot non è negli archivi scaricabili: scrivilo dopo ogni estrazione (lo trovi sulla ricevuta del terminale o sui siti ufficiali). Se è riferito a un concorso già passato, la vetrina non mostra la cifra.">
        <form className="grid gap-4" onSubmit={(e) => { e.preventDefault(); setConfig({ jackpot: Math.round(amount), jackpotFor: nextIso }); setSaved(true) }}>
          <Field label="Importo in euro" hint={amount ? `Si legge: ${human} di euro` : 'Es. 62.100.000'}>
            <input inputMode="decimal" className={`${input} text-[22px] font-semibold tnum`} value={val} onChange={(e) => { setVal(e.target.value); setSaved(false) }} />
          </Field>
          <div className="text-[15px] text-black/65">Vale per il concorso di <b>{next ? fmtLong(next) : '—'}</b></div>
          <button className={btnDark} disabled={!amount}>Salva jackpot</button>
          {saved && <div className="text-[#0f7a53] text-[15px]">Salvato.</div>}
          <div className="text-[13px] text-black/55">Ora in memoria: {euro(config.jackpot)} € per il concorso del {config.jackpotFor ? fmtLong(config.jackpotFor) : '—'}</div>
        </form>
      </Card>
      <Card title="Calendario" desc="Le estrazioni sono martedì, giovedì, venerdì e sabato alle 20:00. Durante le feste il calendario cambia: indica qui la data della prossima estrazione se non è quella automatica.">
        <div className="grid gap-4">
          <Field label="Prossima estrazione straordinaria" hint={config.nextDrawOverride ? 'Usata finché quella data non è passata, poi si torna al calendario normale.' : 'Vuoto = calendario normale'}>
            <input type="date" className={input} value={config.nextDrawOverride} onChange={(e) => setConfig({ nextDrawOverride: e.target.value })} />
          </Field>
          {config.nextDrawOverride && <button className={btnLight} onClick={() => setConfig({ nextDrawOverride: '' })}>Torna al calendario normale</button>}
        </div>
      </Card>
    </div>
  )
}

/* ---------- Aggiornamento ---------- */
function UpdateTab({ config }) {
  const { updateLog } = useStore()
  const [busy, setBusy] = useState(false)
  const au = config.autoUpdate
  const set = (p) => setConfig((c) => ({ autoUpdate: { ...c.autoUpdate, ...p } }))
  return (
    <div className="grid gap-6 lg:grid-cols-[1.2fr_1fr]">
      <Card title="Scarica le nuove estrazioni da sole" desc="Quando manca un'estrazione, la vetrina controlla due archivi pubblici gratuiti su GitHub, mantenuti da appassionati e aggiornati ogni giorno. Di solito i numeri arrivano in serata o la mattina dopo: per averli subito dopo le 20, inseriscili a mano. Funziona dal file aperto sul tuo computer; nell'anteprima online su claude.ai i download sono bloccati.">
        <div className="grid gap-4">
          <Toggle on={au.on} onChange={(on) => set({ on })} label="Aggiornamento automatico attivo" />
          <Field label="Controlla ogni">
            <select className={input} value={au.everyMin} onChange={(e) => set({ everyMin: +e.target.value })}>
              {[10, 20, 30, 60].map((v) => <option key={v} value={v}>{v} minuti</option>)}
            </select>
          </Field>
          <div className="flex flex-wrap gap-3 items-center">
            <button className={btnDark} disabled={busy} onClick={async () => { setBusy(true); await updateNow(); setBusy(false) }}>
              {busy ? 'Controllo in corso…' : 'Controlla adesso'}
            </button>
            {updateLog && (
              <span className={`text-[15px] ${updateLog.ok ? 'text-[#0f7a53]' : 'text-[#c92620]'}`}>
                {new Date(updateLog.at).toLocaleString('it-IT', { dateStyle: 'short', timeStyle: 'short' })}: {updateLog.msg}
              </span>
            )}
          </div>
        </div>
      </Card>
      <Card title="Fonti dei dati" desc="Cambiale solo se un archivio smette di funzionare.">
        <div className="grid gap-4">
          <Field label="Archivio Lotto (.zip o .txt)"><input className={`${input} text-[13px]`} value={au.lottoUrl} onChange={(e) => set({ lottoUrl: e.target.value })} /></Field>
          <Field label="Archivio SuperEnalotto (.json)"><input className={`${input} text-[13px]`} value={au.seUrl} onChange={(e) => set({ seUrl: e.target.value })} /></Field>
          <button className={btnLight} onClick={() => set({ lottoUrl: DEFAULT_CONFIG.autoUpdate.lottoUrl, seUrl: DEFAULT_CONFIG.autoUpdate.seUrl })}>Ripristina le fonti predefinite</button>
          <p className="text-[13px] text-black/55">Archivio incluso: Lotto dal {fmtLongY(SEED.lotto[0].date)} (con ritardi e record calcolati sull'intero storico dal 1939), SuperEnalotto dal 2006. Fonte di riferimento ufficiale: Agenzia delle Dogane e dei Monopoli.</p>
        </div>
      </Card>
    </div>
  )
}

/* ---------- Backup ---------- */
function BackupTab() {
  const [msg, setMsg] = useState('')
  const [confirmReset, setConfirmReset] = useState(false)
  const download = async () => {
    try {
      const a = document.createElement('a')
      a.href = URL.createObjectURL(new Blob([await exportBackup()], { type: 'application/json' }))
      a.download = `vetrina-lotto-backup-${isoLocal(new Date())}.json`
      a.click()
      setMsg('File salvato nella cartella Download.')
    } catch { setMsg('Download non consentito qui: usa «Copia».') }
  }
  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <Card title="Salva impostazioni ed estrazioni" desc="Tutto resta salvato in questo browser, comprese le foto delle tue schermate. Fai un backup se cambi computer o browser.">
        <div className="flex flex-wrap gap-3">
          <button className={btnDark} onClick={download}>Scarica backup</button>
          <button className={btnLight} onClick={async () => { try { await navigator.clipboard.writeText(await exportBackup()); setMsg('Copiato negli appunti.') } catch { setMsg('Copia non riuscita.') } }}>Copia</button>
        </div>
        {msg && <p className="text-[15px] text-[#0f7a53] mt-3">{msg}</p>}
      </Card>
      <Card title="Ripristina" desc="Carica un file di backup fatto in precedenza.">
        <input type="file" accept="application/json,.json" className="text-[15px]" onChange={async (e) => {
          const f = e.target.files?.[0]; if (!f) return
          try { await importBackup(await f.text()); setMsg('Backup ripristinato.') } catch (err) { setMsg(`Errore: ${err.message}`) }
        }} />
        <div className="mt-6 pt-4 border-t border-black/8">
          {!confirmReset
            ? <button className="text-[#c92620] text-[15px] min-h-[44px]" onClick={() => setConfirmReset(true)}>Riporta tutto alle impostazioni iniziali…</button>
            : <div className="flex flex-wrap gap-3 items-center text-[15px]">Cancelli impostazioni ed estrazioni aggiunte. Sicuro?
                <button className={`${btn} bg-[#c92620] text-white`} onClick={() => { resetAll(); setConfirmReset(false) }}>Sì, azzera</button>
                <button className={btnLight} onClick={() => setConfirmReset(false)}>Annulla</button></div>}
        </div>
      </Card>
    </div>
  )
}

/* ---------- Guida + second screen ---------- */
const VETRINA_WINDOW = 'vetrina-lotto'
// without the query string: "?avvio" belongs to this page only
const vetrinaUrl = () => `${location.origin}${location.pathname}#vetrina`

async function windowManagementGranted() {
  try { return (await navigator.permissions.query({ name: 'window-management' })).state === 'granted' } catch { return false }
}

// another screen than this one, or null (single screen, unsupported browser, permission refused)
async function otherScreen() {
  if (!('getScreenDetails' in window)) return null
  try {
    const det = await window.getScreenDetails()
    return det.screens.find((s) => s !== det.currentScreen) || det.screens.find((s) => !s.isPrimary) || null
  } catch { return null }
}

const placement = (s) => `popup,left=${s.availLeft},top=${s.availTop},width=${s.availWidth},height=${s.availHeight}`

const NOTICE = {
  blocked: 'Il browser ha bloccato la finestra: premi il pulsante',
  noscreen: 'Secondo monitor non trovato: collegalo e premi il pulsante',
  nopermission: 'Avvio automatico non attivo su questo browser: premi il pulsante',
}

// Opens the display window on the second screen: 'ok' or one of the NOTICE keys.
// auto (at power on, no click): never opens it on the main screen, where it would cover this page.
async function openOnSecondScreen({ auto = false } = {}) {
  if (await windowManagementGranted()) {
    // permission already there: no prompt, so the window can open straight on the right screen
    const s = await otherScreen()
    if (!s && auto) return 'noscreen'
    return window.open(vetrinaUrl(), VETRINA_WINDOW, s ? placement(s) : 'popup,width=1280,height=720') ? 'ok' : 'blocked'
  }
  if (auto) return 'nopermission' // without a click the screens cannot be asked for
  // first time: open now, while the click still counts, then ask for the screens and move the window
  const win = window.open(vetrinaUrl(), VETRINA_WINDOW, 'popup,width=1280,height=720')
  if (!win) return 'blocked'
  const s = await otherScreen()
  if (s) { try { win.moveTo(s.availLeft, s.availTop); win.resizeTo(s.availWidth, s.availHeight) } catch { /* not allowed */ } }
  return 'ok'
}

function ProjectButton() {
  const [notice, setNotice] = useState(null)
  const open = async (opts) => { const r = await openOnSecondScreen(opts); setNotice(r === 'ok' ? null : NOTICE[r]) }
  // started as ".../?avvio#config" at power on: open the display by itself
  useEffect(() => {
    if (!new URLSearchParams(location.search).has('avvio')) return
    history.replaceState(null, '', `${location.pathname}${location.hash}`) // a reload must not open it again
    open({ auto: true })
  }, [])
  return (
    <div className="flex items-center gap-3">
      {notice && <span className="text-[13px] text-[#ffc93c] max-w-[240px] leading-tight">{notice}</span>}
      <button onClick={() => open()} className="rounded-full bg-white text-[#17131c] px-5 py-3 font-semibold text-[15px]">Proietta sul secondo schermo</button>
    </div>
  )
}

function GuidaTab() {
  const steps = [
    ['Estendi lo schermo', 'Con l\'HDMI wireless collegato, premi Windows + P e scegli «Estendi». Sul Mac: Impostazioni di Sistema › Monitor › usa come monitor separato.'],
    ['Apri la vetrina', 'Premi «Proietta sul secondo schermo» qui in alto. Chrome ed Edge chiedono il permesso di gestire le finestre: consentilo e la vetrina si apre già sul secondo monitor. Altrimenti trascina la finestra sul monitor.'],
    ['Schermo intero', 'Se sul PC è stato aperto il file abilita-vetrina.reg, la vetrina va a schermo intero da sola. Altrimenti fai clic sulla vetrina e premi F (o F11). Il puntatore sparisce da solo dopo qualche secondo.'],
    ['Lavora sul tuo monitor', 'Tieni questa pagina aperta sul monitor principale: ogni modifica (nuova estrazione, jackpot, messaggi) compare subito sulla vetrina, senza ricaricare.'],
    ['Comandi sulla vetrina', 'Frecce ← → per cambiare schermata, Spazio per mettere in pausa, C per tornare qui.'],
    ['All\'accensione', 'Metti avvio-vetrina.cmd nella cartella Esecuzione automatica (Windows + R, scrivi shell:startup): apre questa pagina e proietta la vetrina da sola. Le impostazioni restano salvate nel browser.'],
  ]
  return (
    <Card title="Come proiettarla sul secondo monitor">
      <ol className="grid gap-5 md:grid-cols-2 mt-4">
        {steps.map(([t, d], i) => (
          <li key={t} className="flex gap-4">
            <span className="ball shrink-0" style={{ width: 44, height: 44, fontSize: 18 }}>{i + 1}</span>
            <div><div className="font-semibold text-[17px]">{t}</div><p className="text-[15px] text-black/65 mt-1">{d}</p></div>
          </li>
        ))}
      </ol>
    </Card>
  )
}
