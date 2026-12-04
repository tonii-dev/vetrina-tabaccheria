import { useEffect, useRef, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { setConfig, addCustom, updateCustom, removeCustom, duplicateCustom, sendCommand } from '../lib/store.js'
import { putImage, deleteImage, compressImage } from '../lib/images.js'
import { fmtLong } from '../lib/dates.js'
import { Card, Field, input, btn, btnDark, btnLight, Toggle } from '../ui.jsx'
import CustomScene, { posterHasText } from './CustomScene.jsx'
import { CalcioFields, SocialFields, WebFields } from './EditorExtra.jsx'
import { THEMES, TEMPLATES, PRESETS, DAYS, newCustom, status, STATUS_LABEL } from './model.js'

const STATUS_STYLE = {
  onda: 'bg-[#0f9d6b] text-white', programmata: 'bg-[#5cc8ff]/25 text-[#0a4d75]', fuori: 'bg-[#ffc93c]/30 text-[#6b4b00]',
  scaduta: 'bg-black/10 text-black/55', spenta: 'bg-black/5 text-black/45',
}

export default function Editor({ config, selected, setSelected }) {
  const [picking, setPicking] = useState(false)
  const customs = config.scenes.filter((s) => s.custom && config.custom[s.id])
  const sel = selected && config.custom[selected] ? selected : null

  const create = (data) => {
    const id = addCustom(data, { calcio: 22, web: 25, social: 16, listino: 16 }[data.template] || 14)
    setSelected(id); setPicking(false)
  }

  return (
    <div className="grid gap-6 lg:grid-cols-[320px_minmax(0,1fr)] items-start">
      <div className="grid gap-3 lg:sticky lg:top-[140px]">
        <button className={`${btn} bg-[#e0302a] text-white hover:bg-[#c92620] w-full`} onClick={() => { setPicking(true); setSelected(null) }}>+ Nuova schermata</button>
        {customs.length === 0 && !picking && (
          <p className="text-[15px] text-black/60 px-1">Qui crei le tue schermate: offerte, orari delle feste, novità in negozio. Si alternano con quelle del Lotto.</p>
        )}
        {customs.map((s) => {
          const c = config.custom[s.id]
          const st = status(s, c)
          return (
            <button key={s.id} onClick={() => { setSelected(s.id); setPicking(false) }}
              className={`text-left rounded-2xl p-4 transition border-2 ${sel === s.id ? 'bg-white border-[#17131c]' : 'bg-white/70 border-transparent hover:bg-white'}`}>
              <div className="flex items-center gap-3">
                <span className="w-9 h-9 rounded-full shrink-0" style={{ background: `radial-gradient(circle at 35% 30%, #fff9, transparent 45%), ${(THEMES[c.theme] || THEMES.rosso).accent}` }} />
                <div className="min-w-0 flex-1">
                  <div className="font-semibold text-[16px] truncate">{c.name || c.title || 'Senza titolo'}</div>
                  <div className="text-[13px] text-black/55">{TEMPLATES[c.template]?.label} · {s.dur} s</div>
                </div>
              </div>
              <span className={`inline-block mt-2 rounded-full px-3 py-1 text-[12px] font-semibold ${STATUS_STYLE[st]}`}>{STATUS_LABEL[st]}</span>
            </button>
          )
        })}
      </div>

      <AnimatePresence mode="wait">
        {picking && <Picker key="pick" onPick={create} onCancel={() => setPicking(false)} />}
        {!picking && sel && <Form key={sel} id={sel} c={config.custom[sel]} entry={config.scenes.find((x) => x.id === sel)} config={config} onDeleted={() => setSelected(null)} />}
        {!picking && !sel && customs.length > 0 && (
          <motion.div key="none" initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="rounded-3xl border-2 border-dashed border-black/15 p-10 text-center text-black/55 text-[16px]">
            Scegli una schermata dall'elenco per modificarla
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}

/* ---------- choose template or ready-made example ---------- */
function Picker({ onPick, onCancel }) {
  return (
    <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="grid gap-6">
      <Card title="Parti da un modello vuoto">
        <div className="grid gap-3 sm:grid-cols-2">
          {Object.entries(TEMPLATES).map(([k, t]) => (
            <button key={k} onClick={() => onPick(newCustom(k, { name: t.label }))} className="text-left rounded-2xl bg-[#17131c] text-white p-5 hover:-translate-y-0.5 transition">
              <TemplateIcon k={k} />
              <div className="font-cond font-extrabold text-[26px] mt-3">{t.label}</div>
              <div className="text-[14px] text-white/65">{t.hint}</div>
            </button>
          ))}
        </div>
      </Card>
      <Card title="Oppure da un esempio pronto" desc="Cambi tutto dopo: testi, colori, foto e date.">
        <div className="grid gap-3 sm:grid-cols-2">
          {PRESETS.map((p) => {
            const th = THEMES[p.data.theme]
            return (
              <button key={p.label} onClick={() => onPick(JSON.parse(JSON.stringify(p.data)))}
                className="text-left rounded-2xl p-5 text-white hover:-translate-y-0.5 transition"
                style={{ background: `radial-gradient(400px 200px at 90% 0%, ${th.soft}, #17131c)` }}>
                <div className="text-[13px] font-semibold" style={{ color: th.accent }}>{TEMPLATES[p.data.template].label}</div>
                <div className="font-cond font-extrabold text-[24px] leading-tight mt-1">{p.label}</div>
                <div className="text-[14px] text-white/65 mt-1 truncate">{p.data.title}</div>
              </button>
            )
          })}
        </div>
        <button className={`${btnLight} mt-4`} onClick={onCancel}>Annulla</button>
      </Card>
    </motion.div>
  )
}

function TemplateIcon({ k }) {
  const box = 'w-[120px] h-[68px] rounded-lg bg-white/10 p-2 flex gap-1.5'
  if (k === 'promo') return <div className={box}><div className="flex-1 flex flex-col gap-1"><i className="h-2 w-8 rounded bg-[#ff4a3d]" /><i className="h-3 rounded bg-white/80" /><i className="h-1.5 w-10 rounded bg-white/40" /><i className="h-4 w-9 rounded bg-[#ffc93c] mt-auto" /></div><div className="w-9 rounded-md bg-white/30" /></div>
  if (k === 'annuncio') return <div className={`${box} flex-col items-center justify-center`}><i className="h-3 w-20 rounded bg-white/80" /><i className="h-1 w-8 rounded bg-[#ff4a3d]" /><i className="h-1.5 w-14 rounded bg-white/40" /></div>
  if (k === 'listino') return <div className={`${box} flex-col`}><i className="h-2.5 w-14 rounded bg-white/80" />{[0, 1, 2].map((i) => <div key={i} className="flex gap-1 items-center"><i className="h-1.5 w-10 rounded bg-white/50" /><i className="flex-1 border-b border-dotted border-white/40" /><i className="h-2 w-4 rounded bg-[#ffc93c]" /></div>)}</div>
  if (k === 'calcio') return <div className={box}><div className="flex-1 flex flex-col gap-1"><i className="h-3 w-3 rounded-full bg-[#18d48f]" /><i className="h-2.5 rounded bg-white/80" /><i className="h-1.5 w-10 rounded bg-white/40" /></div><div className="w-12 flex flex-col gap-[3px]">{[0, 1, 2, 3].map((i) => <i key={i} className={`h-1.5 rounded ${i === 1 ? 'bg-[#18d48f]' : 'bg-white/40'}`} />)}</div></div>
  if (k === 'social') return <div className={box}><div className="flex-1 flex flex-col gap-1"><i className="h-1.5 w-8 rounded bg-[#9b7dff]" /><i className="h-3 rounded bg-white/80" /><i className="mt-auto w-6 h-6 bg-white rounded-sm" style={{ backgroundImage: 'repeating-linear-gradient(90deg,#000 0 2px,#fff 2px 4px)' }} /></div><div className="w-9 rounded-md bg-white/30 rotate-6" /></div>
  if (k === 'web') return <div className={`${box} flex-col p-1.5 gap-1`}><div className="flex gap-0.5"><i className="w-1.5 h-1.5 rounded-full bg-[#ff5f57]" /><i className="w-1.5 h-1.5 rounded-full bg-[#febc2e]" /><i className="w-1.5 h-1.5 rounded-full bg-[#28c840]" /><i className="flex-1 h-1.5 rounded bg-white/30 ml-1" /></div><div className="flex-1 rounded bg-white/80" /></div>
  return <div className={`${box} p-1`}><div className="flex-1 rounded-md" style={{ background: 'linear-gradient(135deg,#ff4a3d,#ffc93c 60%,#9b7dff)' }} /></div>
}

/* ---------- live preview, same 1920×1080 stage as the display ---------- */
function Preview({ c, shopName, dur }) {
  const ref = useRef(null)
  const [w, setW] = useState(800)
  const [k, setK] = useState(0)
  useEffect(() => {
    const ro = new ResizeObserver(() => setW(ref.current?.clientWidth || 800))
    ro.observe(ref.current)
    return () => ro.disconnect()
  }, [])
  // replay the entrance animation after the user stops typing
  const sig = JSON.stringify(c)
  useEffect(() => { const t = setTimeout(() => setK((x) => x + 1), c.template === 'web' ? 1200 : 700); return () => clearTimeout(t) }, [sig])
  const th = THEMES[c.theme] || THEMES.rosso
  const s = w / 1920
  return (
    <div ref={ref} className="relative w-full rounded-2xl overflow-hidden bg-[#07060c]" style={{ height: w * 0.5625 }}>
      <div className="absolute top-0 left-0 origin-top-left text-[#f6f1e8]" style={{ width: 1920, height: 1080, transform: `scale(${s})` }}>
        <div className="absolute inset-0" style={{ background: `radial-gradient(1300px 900px at 80% 5%, ${th.soft} 0%, transparent 62%), radial-gradient(1100px 800px at 0% 100%, ${th.soft}cc 0%, transparent 60%)` }} />
        {[...Array(9)].map((_, i) => (
          <span key={i} className="absolute rounded-full opacity-50" style={{
            left: `${(i * 23) % 100}%`, top: `${(i * 41) % 90}%`, width: 60 + (i % 4) * 30, height: 60 + (i % 4) * 30,
            background: `radial-gradient(circle at 35% 30%, #fff9, transparent 40%), ${th.orb[i % 2]}`, filter: 'blur(2px)',
          }} />
        ))}
        <div className="absolute left-[72px] top-[40px] font-wide font-extrabold text-[40px]">{shopName}</div>
        <main className="absolute left-[72px] right-[72px] top-[150px] bottom-[110px]"><CustomScene key={k} c={c} dur={dur} /></main>
        <div className="absolute left-0 right-0 bottom-0 h-[84px] bg-black/55 border-t border-white/10 flex items-center px-8 gap-4 text-[19px] text-white/80">
          <span className="w-[54px] h-[54px] rounded-full border-[5px] border-[#e0302a] grid place-items-center font-black text-[20px] bg-white text-[#07060c]">18+</span>
          Il gioco è vietato ai minori e può causare dipendenza patologica
        </div>
      </div>
      <button onClick={() => setK((x) => x + 1)} className="absolute right-3 bottom-3 rounded-full bg-white/90 text-[#17131c] text-[13px] font-semibold px-4 py-2">Rivedi animazione</button>
    </div>
  )
}

/* ---------- edit form ---------- */
function Form({ id, c, entry, config, onDeleted }) {
  const up = (patch) => updateCustom(id, patch)
  const upS = (patch) => updateCustom(id, { schedule: { ...c.schedule, ...patch } })
  const upEntry = (patch) => setConfig((cf) => ({ scenes: cf.scenes.map((x) => (x.id === id ? { ...x, ...patch } : x)) }))
  const [confirmDel, setConfirmDel] = useState(false)
  const [sent, setSent] = useState(false)
  const st = status(entry, c)
  const t = c.template

  return (
    <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="grid gap-6 min-w-0">
      <div className="grid gap-3">
        <Preview c={c} shopName={config.shopName} dur={entry.dur} />
        <div className="flex flex-wrap items-center gap-3">
          <span className={`rounded-full px-3 py-1.5 text-[13px] font-semibold ${STATUS_STYLE[st]}`}>{STATUS_LABEL[st]}</span>
          <span className="text-[14px] text-black/55 mr-auto">{explainStatus(st, c)}</span>
          <button className={btnDark} onClick={() => { sendCommand({ type: 'show', id }); setSent(true); setTimeout(() => setSent(false), 2500) }}>
            {sent ? 'Inviata alla vetrina' : 'Mostra ora sulla vetrina'}
          </button>
        </div>
      </div>

      <Card title="Contenuto">
        <div className="grid gap-5">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Nome (solo per te)"><input className={input} value={c.name} onChange={(e) => up({ name: e.target.value })} placeholder="Es. Offerta agende" /></Field>
            <Field label="Modello">
              <select className={input} value={t} onChange={(e) => up({ template: e.target.value })}>
                {Object.entries(TEMPLATES).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
              </select>
            </Field>
          </div>

          {['promo', 'annuncio', 'listino'].includes(t) && <>
            <Field label="Etichetta sopra il titolo" hint="Breve: «Solo questa settimana», «Novità», «Orari delle feste»"><input className={input} value={c.kicker} onChange={(e) => up({ kicker: e.target.value })} /></Field>
            <Field label="Titolo" hint={c.title.length > 50 ? 'Titolo lungo: il carattere si rimpicciolisce. Meglio stare sotto le 40 lettere.' : null}>
              <input className={`${input} text-[18px] font-semibold`} value={c.title} onChange={(e) => up({ title: e.target.value })} />
            </Field>
            <Field label={t === 'listino' ? 'Nota in fondo' : 'Testo'}>
              <textarea rows={2} className={input} value={c.text} onChange={(e) => up({ text: e.target.value })} />
            </Field>
          </>}

          {t === 'promo' && (
            <div className="grid gap-4 sm:grid-cols-3">
              <Field label="Prezzo"><input className={input} value={c.price} onChange={(e) => up({ price: e.target.value })} placeholder="14,90 €" /></Field>
              <Field label="Prezzo prima (barrato)"><input className={input} value={c.oldPrice} onChange={(e) => up({ oldPrice: e.target.value })} placeholder="19,90 €" /></Field>
              <Field label="Bollino"><input className={input} value={c.badge} maxLength={8} onChange={(e) => up({ badge: e.target.value })} placeholder="−25%" /></Field>
            </div>
          )}

          {t === 'listino' && <ItemsEditor items={c.items} onChange={(items) => up({ items })} />}

          {t === 'calcio' && <CalcioFields c={c} up={up} />}
          {t === 'social' && <SocialFields c={c} up={up} config={config} />}
          {t === 'web' && <WebFields c={c} up={up} />}

          {!['social', 'web'].includes(t) && <ImageField c={c} onChange={up} config={config} />}
          {t === 'poster' && <PosterFields c={c} up={up} />}
        </div>
      </Card>

      <Card title="Colori">
        <div className="flex flex-wrap gap-3">
          {Object.entries(THEMES).map(([k, th]) => (
            <button key={k} onClick={() => up({ theme: k })} aria-pressed={c.theme === k}
              className={`flex items-center gap-3 rounded-full pl-2 pr-5 py-2 min-h-[48px] border-2 transition ${c.theme === k ? 'border-[#17131c] bg-white' : 'border-transparent bg-black/5'}`}>
              <span className="w-8 h-8 rounded-full" style={{ background: `radial-gradient(circle at 35% 30%, #fffa, transparent 45%), linear-gradient(135deg, ${th.orb[0]}, ${th.orb[1]})` }} />
              <span className="text-[15px] font-semibold">{th.label}{th.snow ? ' ❄' : ''}</span>
            </button>
          ))}
        </div>
      </Card>

      <Card title="Quando va in onda">
        <div className="grid gap-5">
          <Toggle on={entry.on} onChange={(on) => upEntry({ on })} label="Schermata accesa" />
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Dal (facoltativo)"><input type="date" className={input} value={c.schedule.from} onChange={(e) => upS({ from: e.target.value })} /></Field>
            <Field label="Al (facoltativo)" hint={c.schedule.to ? 'Sulle promozioni compare «Offerta valida fino a…»' : 'Dopo questa data si spegne da sola'}>
              <input type="date" className={input} value={c.schedule.to} onChange={(e) => upS({ to: e.target.value })} />
            </Field>
          </div>
          <div>
            <div className="text-[14px] font-semibold mb-2">Giorni</div>
            <div className="flex flex-wrap gap-2">
              {[1, 2, 3, 4, 5, 6, 0].map((d) => {
                const on = c.schedule.days.includes(d)
                return (
                  <button key={d} onClick={() => upS({ days: on ? c.schedule.days.filter((x) => x !== d) : [...c.schedule.days, d] })} aria-pressed={on}
                    className={`w-14 h-11 rounded-xl text-[15px] font-semibold transition ${on ? 'bg-[#17131c] text-white' : 'bg-black/5 text-black/50'}`}>{DAYS[d]}</button>
                )
              })}
            </div>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Dalle ore (facoltativo)"><input type="time" className={input} value={c.schedule.timeFrom} onChange={(e) => upS({ timeFrom: e.target.value })} /></Field>
            <Field label="Alle ore (facoltativo)" hint="Es. colazioni solo dalle 7 alle 11"><input type="time" className={input} value={c.schedule.timeTo} onChange={(e) => upS({ timeTo: e.target.value })} /></Field>
          </div>
          <div className="grid gap-4 sm:grid-cols-2 items-end">
            <Field label={`Durata sullo schermo: ${entry.dur} secondi`}>
              <input type="range" min="6" max="60" value={entry.dur} onChange={(e) => upEntry({ dur: +e.target.value })} className="w-full accent-[#e0302a] h-11" />
            </Field>
            <Field label="Quante volte">
              <select className={input} value={c.repeat} onChange={(e) => up({ repeat: e.target.value })}>
                <option value="1">Una volta per giro</option>
                <option value="2">Due volte per giro</option>
                <option value="ogni">Tra una schermata e l'altra</option>
              </select>
            </Field>
          </div>
        </div>
      </Card>

      <div className="flex flex-wrap gap-3 items-center">
        <button className={btnLight} onClick={() => duplicateCustom(id)}>Duplica</button>
        {!confirmDel
          ? <button className={`${btn} text-[#c92620] hover:bg-[#c92620]/10`} onClick={() => setConfirmDel(true)}>Elimina…</button>
          : <span className="flex flex-wrap gap-2 items-center text-[15px]">Eliminare «{c.name || c.title || 'questa schermata'}»?
              <button className={`${btn} bg-[#c92620] text-white`} onClick={() => { removeCustom(id); onDeleted() }}>Sì, elimina</button>
              <button className={btnLight} onClick={() => setConfirmDel(false)}>No</button></span>}
      </div>
      <p className="text-[13px] text-black/50 max-w-[80ch]">
        Usa queste schermate per il negozio, la squadra e le iniziative del paese. La legge vieta la pubblicità di tabacchi, sigarette elettroniche e giochi con vincite in denaro, anche dentro il punto vendita.
      </p>
    </motion.div>
  )
}

function explainStatus(st, c) {
  const s = c.schedule
  if (st === 'onda') return s.to ? `Gira nella vetrina fino a ${fmtLong(s.to)}` : 'Gira nella vetrina'
  if (st === 'programmata') return `Parte ${fmtLong(s.from)}`
  if (st === 'scaduta') return `Terminata ${fmtLong(s.to)}: cambia le date per riaccenderla`
  if (st === 'fuori') return 'Accesa, ma non in questo giorno o in questa fascia oraria'
  return 'Non compare nella vetrina'
}

/** Locandina: full screen, or poster on the left with the event described on the right */
function PosterFields({ c, up }) {
  const side = posterHasText(c)
  return (
    <div className="grid gap-4 rounded-2xl bg-black/[.03] p-5">
      <div>
        <div className="text-[16px] font-semibold">Descrizione accanto alla locandina (facoltativa)</div>
        <div className="text-[14px] text-black/60 mt-1">
          {side
            ? 'La locandina sta a sinistra, con le sue proporzioni, e la descrizione a destra. Svuota questi campi per tornare a tutto schermo.'
            : 'Se la lasci vuota la locandina occupa tutto lo schermo. Scrivi almeno il titolo o il testo per metterla a sinistra con la descrizione a destra: ideale per le locandine verticali.'}
        </div>
      </div>
      <Field label="Etichetta sopra il titolo" hint="Breve: «Sabato sera», «Ingresso libero»"><input className={input} value={c.kicker} onChange={(e) => up({ kicker: e.target.value })} /></Field>
      <Field label="Titolo"><input className={`${input} text-[18px] font-semibold`} value={c.title} onChange={(e) => up({ title: e.target.value })} placeholder="Es. Sagra della castagna" /></Field>
      <Field label="Testo" hint={(c.text || '').length > 420 ? 'Testo lungo: il carattere si rimpicciolisce. Meglio stare sotto le 400 lettere.' : 'Due o tre frasi sull\'evento. Vai a capo per un nuovo paragrafo.'}>
        <textarea rows={4} className={input} value={c.text} onChange={(e) => up({ text: e.target.value })} />
      </Field>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Quando (facoltativo)"><input className={input} value={c.when || ''} onChange={(e) => up({ when: e.target.value })} placeholder="Sabato 12 dicembre, ore 21" /></Field>
        <Field label="Dove (facoltativo)"><input className={input} value={c.where || ''} onChange={(e) => up({ where: e.target.value })} placeholder="Piazza del Municipio" /></Field>
      </div>
      {!side && (
        <Field label="Didascalia sulla locandina (facoltativa)" hint="Solo a tutto schermo: una riga in basso, sopra l'immagine">
          <input className={input} value={c.caption} onChange={(e) => up({ caption: e.target.value })} />
        </Field>
      )}
    </div>
  )
}

function ItemsEditor({ items, onChange }) {
  const list = items.length ? items : [{ name: '', price: '' }]
  const set = (i, p) => onChange(list.map((x, k) => (k === i ? { ...x, ...p } : x)))
  return (
    <div className="grid gap-2">
      <div className="text-[14px] font-semibold">Voci (fino a 8)</div>
      {list.map((it, i) => (
        <div key={i} className="grid grid-cols-[minmax(0,1fr)_140px_auto] gap-2">
          <input className={input} placeholder="Articolo o servizio" value={it.name} onChange={(e) => set(i, { name: e.target.value })} />
          <input className={input} placeholder="Prezzo" value={it.price} onChange={(e) => set(i, { price: e.target.value })} />
          <button className="w-11 rounded-xl hover:bg-black/5 text-black/50" aria-label="Togli voce" onClick={() => onChange(list.filter((_, k) => k !== i))}>✕</button>
        </div>
      ))}
      {list.length < 8 && <button className={`${btnLight} justify-self-start`} onClick={() => onChange([...list, { name: '', price: '' }])}>+ Aggiungi voce</button>}
    </div>
  )
}

function ImageField({ c, onChange, config }) {
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')
  const [drag, setDrag] = useState(false)
  const fileRef = useRef(null)
  const load = async (file) => {
    if (!file || !file.type.startsWith('image/')) { setErr('Scegli un file immagine (JPG, PNG, WebP)'); return }
    setBusy(true); setErr('')
    try {
      const data = await compressImage(file)
      const imgId = 'img_' + Math.random().toString(36).slice(2, 10)
      await putImage(imgId, data)
      const old = c.imageId
      onChange({ imageId: imgId })
      if (old && !Object.values(config.custom).some((x) => x !== c && x.imageId === old)) deleteImage(old)
    } catch (e) { setErr(e.message) }
    setBusy(false)
  }
  const label = c.template === 'poster' ? 'La tua locandina' : c.template === 'annuncio' ? 'Logo o icona (facoltativa)' : c.template === 'calcio' ? 'Stemma della squadra (facoltativo)' : 'Foto del prodotto (facoltativa)'
  return (
    <div className="grid gap-3">
      <div className="text-[14px] font-semibold">{label}</div>
      <div
        onDragOver={(e) => { e.preventDefault(); setDrag(true) }} onDragLeave={() => setDrag(false)}
        onDrop={(e) => { e.preventDefault(); setDrag(false); load(e.dataTransfer.files?.[0]) }}
        className={`rounded-2xl border-2 border-dashed p-5 flex flex-wrap items-center gap-4 transition ${drag ? 'border-[#e0302a] bg-[#e0302a]/5' : 'border-black/15'}`}>
        <span className="text-[15px] text-black/60 flex-1 min-w-[200px]">
          {busy ? 'Preparo l\'immagine…' : c.imageId ? 'Immagine caricata. Trascinane un\'altra qui per sostituirla.' : 'Trascina qui una foto, oppure sceglila dal computer. Le foto di prodotti su sfondo trasparente (PNG) fanno un ottimo effetto.'}
        </span>
        <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={(e) => load(e.target.files?.[0])} />
        <button className={btnDark} onClick={() => fileRef.current?.click()}>{c.imageId ? 'Sostituisci' : 'Scegli immagine'}</button>
        {c.imageId && <button className={btnLight} onClick={() => onChange({ imageId: '' })}>Togli</button>}
      </div>
      {err && <div className="text-[#c92620] text-[14px]">{err}</div>}
      {c.imageId && (
        <div className="flex gap-2">
          {[['contain', 'Mostra intera'], ['cover', 'Riempi il riquadro']].map(([v, l]) => (
            <button key={v} onClick={() => onChange({ imageFit: v })} className={`${btn} ${c.imageFit === v ? 'bg-[#17131c] text-white' : 'bg-black/5'}`}>{l}</button>
          ))}
        </div>
      )}
    </div>
  )
}
