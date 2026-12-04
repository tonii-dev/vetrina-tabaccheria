import { useRef, useState } from 'react'
import { Field, input, btn, btnDark, btnLight, Toggle } from '../ui.jsx'
import { putImage, deleteImage, compressImage, useImage } from '../lib/images.js'
import { fmtLong, parseIso, isoLocal } from '../lib/dates.js'
import { parseStandings, parseResults, sortedStandings, nextMatch, toEmbed, domainOf, normalizeUrl } from './helpers.js'
import { applyFeed, feedUrl, getFeed, refreshFeed, useFeeds, DEFAULT_FEED_URL } from './feed.js'

const small = 'w-full rounded-lg border border-black/15 bg-[#fbf9f5] px-2.5 py-2 text-[15px] outline-none focus:border-[#e0302a] focus:ring-2 focus:ring-[#e0302a]/15'
const dayBtn = 'rounded-full bg-white border border-black/15 px-4 min-h-[40px] text-[14px] font-semibold hover:border-black/40 inline-flex items-center'
/** 'YYYY-MM-DD' moved by n days */
const shiftDay = (iso, n) => { const d = parseIso(iso); d.setDate(d.getDate() + n); return isoLocal(d) }
const Section = ({ title, hint, children, right }) => (
  <div className="grid gap-3 pt-5 border-t border-black/8">
    <div className="flex items-end justify-between gap-3 flex-wrap">
      <div>
        <div className="font-cond font-extrabold text-[22px]">{title}</div>
        {hint && <div className="text-[13px] text-black/55">{hint}</div>}
      </div>
      {right}
    </div>
    {children}
  </div>
)

function PasteBox({ label, placeholder, onParse, parse }) {
  const [open, setOpen] = useState(false)
  const [text, setText] = useState('')
  const rows = text ? parse(text) : []
  if (!open) return <button className={`${btnLight} text-[14px] py-2`} onClick={() => setOpen(true)}>{label}</button>
  return (
    <div className="grid gap-2 rounded-2xl bg-[#fff8e6] p-4 col-span-full">
      <textarea rows={5} className={input} placeholder={placeholder} value={text} onChange={(e) => setText(e.target.value)} autoFocus />
      <div className="flex flex-wrap gap-2 items-center">
        <span className="text-[14px] text-black/60 mr-auto">{text ? `Righe riconosciute: ${rows.length}` : 'Copia la tabella da un sito o da WhatsApp e incollala qui'}</span>
        <button className={`${btnDark} py-2`} disabled={!rows.length} onClick={() => { onParse(rows); setOpen(false); setText('') }}>Usa questi dati</button>
        <button className={`${btnLight} py-2`} onClick={() => setOpen(false)}>Annulla</button>
      </div>
    </div>
  )
}

/* ================= CALCIO A 5 ================= */
export function CalcioFields({ c, up }) {
  const show = c.show || { next: true, table: true, results: true }
  useFeeds([feedUrl(c)])
  const auto = !!feedUrl(c)
  const next = nextMatch(applyFeed(c).matches)
  const matches = c.matches || []
  const results = c.results || []
  const standings = c.standings || []
  const now = Date.now()
  const isPast = (m) => {
    if (!m.date) return false
    const [y, mo, d] = m.date.split('-').map(Number); const [h, mi] = (m.time || '21:00').split(':').map(Number)
    return new Date(y, mo - 1, d, h, mi).getTime() + 2 * 3600000 < now
  }
  const setMatch = (i, p) => up({ matches: matches.map((m, k) => (k === i ? { ...m, ...p } : m)) })
  const setRes = (i, p) => up({ results: results.map((m, k) => (k === i ? { ...m, ...p } : m)) })
  const setRow = (i, p) => up({ standings: standings.map((m, k) => (k === i ? { ...m, ...p } : m)) })

  return (
    <div className="grid gap-5">
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Nome della squadra" hint="Scritto come in classifica, così la riga si illumina"><input className={`${input} font-semibold`} value={c.team} onChange={(e) => up({ team: e.target.value })} /></Field>
        <Field label="Campionato"><input className={input} value={c.league} onChange={(e) => up({ league: e.target.value })} placeholder="Serie D · girone B" /></Field>
      </div>
      <Field label="Frase sotto la prossima partita" hint="Es. «Vieni a tifare!», «Ingresso libero»"><input className={input} value={c.kicker} onChange={(e) => up({ kicker: e.target.value })} /></Field>
      <div className="flex flex-wrap gap-x-6">
        <Toggle on={show.next} onChange={(v) => up({ show: { ...show, next: v } })} label="Prossima partita" />
        <Toggle on={show.table} onChange={(v) => up({ show: { ...show, table: v } })} label="Classifica" />
        <Toggle on={show.results} onChange={(v) => up({ show: { ...show, results: v } })} label="Risultati" />
      </div>

      <FeedSection c={c} up={up} />

      <Section title={auto ? 'Partite in più' : 'Partite in programma'} hint={auto ? `Solo partite fuori dal calendario LND (amichevoli, coppa). ${next ? `Sulla vetrina ora: ${fmtLong(next.date)} contro ${next.opponent}` : ''}` : next ? `Sulla vetrina: ${fmtLong(next.date)} contro ${next.opponent}` : 'Metti data e avversario: la vetrina mostra sempre la prima partita non ancora giocata.'}
        right={<button className={`${btnLight} py-2 text-[14px]`} onClick={() => up({ matches: [...matches, { date: '', time: '21:00', opponent: '', home: true, place: '' }] })}>+ Partita</button>}>
        {matches.length === 0 && <div className="text-[14px] text-black/50">Nessuna partita</div>}
        {matches.map((m, i) => (
          <div key={i} className={`rounded-2xl p-3 grid gap-2 ${isPast(m) ? 'bg-[#fff3d1]' : 'bg-black/[.03]'}`}>
            <div className="grid gap-2 grid-cols-2 sm:grid-cols-[150px_100px_minmax(0,1fr)_150px_auto]">
              <input type="date" className={small} value={m.date} onChange={(e) => setMatch(i, { date: e.target.value })} aria-label="Data" />
              <input type="time" className={small} value={m.time} onChange={(e) => setMatch(i, { time: e.target.value })} aria-label="Ora" />
              <input className={`${small} col-span-2 sm:col-span-1`} placeholder="Avversario" value={m.opponent} onChange={(e) => setMatch(i, { opponent: e.target.value })} />
              <select className={small} value={m.home === false ? 'fuori' : 'casa'} onChange={(e) => setMatch(i, { home: e.target.value === 'casa' })}>
                <option value="casa">In casa</option><option value="fuori">In trasferta</option>
              </select>
              <button className="text-black/45 hover:text-[#c92620] px-2 min-h-[40px]" aria-label="Togli partita" onClick={() => up({ matches: matches.filter((_, k) => k !== i) })}>✕</button>
            </div>
            <input className={small} placeholder="Campo o palestra (facoltativo)" value={m.place} onChange={(e) => setMatch(i, { place: e.target.value })} />
            {isPast(m) && <ScoreIt m={m} team={c.team} onSave={(r) => up({ results: [...results, r], matches: matches.filter((_, k) => k !== i) })} />}
          </div>
        ))}
      </Section>

      <Section title="Risultati" hint={auto ? 'Quelli del campionato arrivano dai comunicati. Qui metti un risultato non ancora pubblicato: sparisce da solo quando esce il comunicato.' : "Gli ultimi in fondo all'elenco. V, N, P si calcolano da soli."}
        right={<div className="flex gap-2 flex-wrap">
          <PasteBox label="Incolla risultati" placeholder={'Polisportiva 5 - 3 Real Bar\nSporting 1 - 4 Polisportiva'} parse={parseResults} onParse={(rows) => up({ results: [...results, ...rows] })} />
          <button className={`${btnLight} py-2 text-[14px]`} onClick={() => up({ results: [...results, { date: '', home: c.team, hg: '', ag: '', away: '' }] })}>+ Risultato</button>
        </div>}>
        {results.map((r, i) => (
          <div key={i} className="grid grid-cols-[minmax(0,1fr)_56px_56px_minmax(0,1fr)_auto] gap-2 items-center">
            <input className={small} placeholder="Casa" value={r.home} onChange={(e) => setRes(i, { home: e.target.value })} />
            <input className={`${small} text-center`} inputMode="numeric" value={r.hg} onChange={(e) => setRes(i, { hg: e.target.value.replace(/\D/g, '') })} aria-label="Gol casa" />
            <input className={`${small} text-center`} inputMode="numeric" value={r.ag} onChange={(e) => setRes(i, { ag: e.target.value.replace(/\D/g, '') })} aria-label="Gol ospiti" />
            <input className={small} placeholder="Ospiti" value={r.away} onChange={(e) => setRes(i, { away: e.target.value })} />
            <button className="text-black/45 hover:text-[#c92620] px-2 min-h-[40px]" aria-label="Togli risultato" onClick={() => up({ results: results.filter((_, k) => k !== i) })}>✕</button>
          </div>
        ))}
      </Section>

      {!auto && <Section title="Classifica" hint="Si ordina da sola per punti. Colonne: punti, giocate, vinte, nulle, perse, gol fatti e subiti."
        right={<div className="flex gap-2 flex-wrap">
          <PasteBox label="Incolla classifica" placeholder={'1 Polisportiva 24 10 8 0 2 45 20\n2 Real Bar 21 10 7 0 3 40 25'} parse={parseStandings} onParse={(rows) => up({ standings: rows })} />
          <button className={`${btnLight} py-2 text-[14px]`} onClick={() => up({ standings: [...standings, { team: '', pt: 0, g: '', v: '', n: '', p: '', gf: '', gs: '' }] })}>+ Squadra</button>
        </div>}>
        {standings.length > 0 && (
          <div className="overflow-x-auto">
            <div className="min-w-[620px] grid gap-1.5">
              <div className="grid grid-cols-[minmax(0,1fr)_repeat(7,52px)_32px] gap-1.5 text-[12px] font-semibold text-black/50 px-1">
                <span>Squadra</span>{['PT', 'G', 'V', 'N', 'P', 'GF', 'GS'].map((h) => <span key={h} className="text-center">{h}</span>)}<span />
              </div>
              {standings.map((r, i) => (
                <div key={i} className="grid grid-cols-[minmax(0,1fr)_repeat(7,52px)_32px] gap-1.5 items-center">
                  <input className={small} value={r.team} onChange={(e) => setRow(i, { team: e.target.value })} aria-label="Squadra" />
                  {['pt', 'g', 'v', 'n', 'p', 'gf', 'gs'].map((k) => (
                    <input key={k} className={`${small} text-center px-1 ${k === 'pt' ? 'font-bold' : ''}`} inputMode="numeric" value={r[k]} aria-label={k}
                      onChange={(e) => setRow(i, { [k]: e.target.value.replace(/[^\d-]/g, '') })} />
                  ))}
                  <button className="text-black/45 hover:text-[#c92620] min-h-[40px]" aria-label="Togli squadra" onClick={() => up({ standings: standings.filter((_, k) => k !== i) })}>✕</button>
                </div>
              ))}
            </div>
          </div>
        )}
        {standings.length > 1 && <div className="text-[13px] text-black/55">In testa: {sortedStandings(standings)[0]?.team}</div>}
      </Section>}
    </div>
  )
}

/* automatic calendar, results and standings from the comunicati of the LND (feed.js) */
export function FeedSection({ c, up }) {
  const feed = c.feed || { on: false, url: '', time: '', place: '', fix: {} }
  const setFeed = (p) => up({ feed: { ...feed, ...p } })
  const url = feed.url || DEFAULT_FEED_URL
  const f = feed.on ? getFeed(url) : null
  const data = f?.data
  // from a week ago: a match already played stays here until its comunicato comes out
  const since = new Date(Date.now() - 7 * 86400000).toISOString().slice(0, 10)
  const upcoming = feed.on ? applyFeed(c).matches.filter((m) => m.key && m.date >= since).slice(0, 6) : []
  const nextKey = nextMatch(upcoming)?.key
  const setFix = (k, p) => {
    const cur = { ...(feed.fix?.[k] || {}), ...p }
    Object.keys(cur).forEach((x) => cur[x] === '' && delete cur[x])
    const fix = { ...(feed.fix || {}) }
    if (Object.keys(cur).length) fix[k] = cur; else delete fix[k]
    setFeed({ fix })
  }
  const when = (t) => new Date(t).toLocaleString('it-IT', { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' })

  return (
    <Section title="Aggiornamento automatico" hint="Calendario, risultati e classifica dai comunicati ufficiali della LND Campania, controllati ogni giorno.">
      <Toggle on={feed.on} onChange={(v) => setFeed({ on: v })} label="Prendi i dati in automatico" />
      {feed.on && (
        <>
          <div className={`rounded-2xl px-4 py-3 text-[14px] ${f?.error && !data ? 'bg-[#ffe3e0]' : 'bg-black/[.03]'}`}>
            {data ? (
              <div className="grid gap-0.5">
                <div><span className="font-semibold">{data.team}</span> · {data.championship}</div>
                <div className="text-black/60">
                  {data.fixtures.filter((x) => x.hg != null).length} partite giocate nel girone
                  {data.source?.lastComunicato ? ` · ultimo comunicato n. ${data.source.lastComunicato.n}/C5` : ''}
                  {data.updatedAt ? ` · dati del ${when(data.updatedAt)}` : ''}
                </div>
              </div>
            ) : <div>{f?.loading ? 'Scarico i dati…' : 'Dati non ancora scaricati.'}</div>}
            {f?.error && <div className="text-[#c92620] mt-1">Ultimo tentativo non riuscito ({f.error}){data ? ': la vetrina usa i dati già scaricati.' : '.'}</div>}
            <button className={`${btnLight} py-2 text-[14px] mt-2`} disabled={f?.loading} onClick={() => refreshFeed(url)}>Controlla ora</button>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Orario abituale delle partite" hint="I comunicati non lo dicono: correggilo sotto partita per partita">
              <input type="time" className={input} value={feed.time} onChange={(e) => setFeed({ time: e.target.value })} />
            </Field>
            <Field label="Campo delle partite in casa"><input className={input} value={feed.place} placeholder="Es. Palazzetto dello sport, Ascea" onChange={(e) => setFeed({ place: e.target.value })} /></Field>
          </div>

          {upcoming.length > 0 && (
            <div className="grid gap-2">
              <div className="text-[14px] font-semibold">Prossime partite del calendario</div>
              <div className="text-[13px] text-black/55 -mt-1">La data del calendario è indicativa: se si gioca un altro giorno, spostala con «Giorno prima» / «Giorno dopo» (o scegli un'altra data); l'orario e il campo si correggono accanto.</div>
              {upcoming.map((m) => {
                const o = feed.fix?.[m.key] || {}
                const moved = m.calDate && m.date !== m.calDate
                // back on the calendar date = no correction left
                const setDate = (d) => setFix(m.key, { date: d === m.calDate ? '' : d })
                return (
                  <div key={m.key} className={`rounded-2xl p-3 grid gap-2 ${m.key === nextKey ? 'bg-[#e6f7ef]' : 'bg-black/[.03]'}`}>
                    <div className="text-[14px]">
                      <span className="text-black/50">{m.round}ª {m.leg === 'A' ? 'andata' : 'ritorno'} · </span>
                      <span className="font-semibold">{m.home ? `${c.team || 'Noi'} – ${m.opponent}` : `${m.opponent} – ${c.team || 'Noi'}`}</span>
                      {m.key === nextKey && <span className="text-[#0f9d6b] font-semibold"> · sulla vetrina</span>}
                    </div>
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                      <span className="font-cond font-extrabold text-[22px] leading-tight first-letter:uppercase">{fmtLong(m.date)}</span>
                      {moved
                        ? <span className="rounded-full bg-[#ffc93c]/35 text-[#6b4b00] px-2.5 py-0.5 text-[12px] font-semibold">spostata · nel calendario era {fmtLong(m.calDate)}</span>
                        : <span className="text-[12px] text-black/45">data del calendario</span>}
                    </div>
                    <div className="flex flex-wrap gap-2">
                      <button className={dayBtn} onClick={() => setDate(shiftDay(m.date, -1))}>‹ Giorno prima</button>
                      <button className={dayBtn} onClick={() => setDate(shiftDay(m.date, 1))}>Giorno dopo ›</button>
                      <label className={`${dayBtn} relative cursor-pointer`}>
                        Altra data…
                        <input type="date" className="absolute inset-0 opacity-0 cursor-pointer" value={m.date} aria-label="Scegli un'altra data"
                          onChange={(e) => e.target.value && setDate(e.target.value)} onClick={(e) => e.currentTarget.showPicker?.()} />
                      </label>
                      {moved && <button className={`${dayBtn} text-black/60`} onClick={() => setDate(m.calDate)}>Torna al calendario</button>}
                    </div>
                    <div className="grid gap-2 grid-cols-[110px_minmax(0,1fr)_auto]">
                      <input type="time" className={small} value={m.time} onChange={(e) => setFix(m.key, { time: e.target.value })} aria-label="Ora" />
                      <input className={small} placeholder={m.home ? 'Campo' : 'Campo (in trasferta)'} value={m.place} onChange={(e) => setFix(m.key, { place: e.target.value })} aria-label="Campo" />
                      {Object.keys(o).length > 0
                        ? <button className="text-[13px] text-black/55 hover:text-black px-2 min-h-[40px]" title="Data, ora e campo come nel calendario" onClick={() => setFix(m.key, { date: '', time: '', place: '' })}>Ripristina tutto</button>
                        : <span />}
                    </div>
                  </div>
                )
              })}
            </div>
          )}

          <details className="text-[13px] text-black/55">
            <summary className="cursor-pointer">Indirizzo dei dati</summary>
            <input className={`${small} mt-2`} value={feed.url} placeholder={DEFAULT_FEED_URL} onChange={(e) => setFeed({ url: e.target.value.trim() })} />
          </details>
        </>
      )}
    </Section>
  )
}

export function ScoreIt({ m, team, onSave }) {
  const [a, setA] = useState(''); const [b, setB] = useState('')
  const us = team || 'Noi'
  return (
    <div className="flex flex-wrap items-center gap-2 text-[14px]">
      <span className="font-semibold">Partita giocata: com'è finita?</span>
      <span>{us}</span>
      <input className={`${small} w-14 text-center`} inputMode="numeric" value={a} onChange={(e) => setA(e.target.value.replace(/\D/g, ''))} aria-label={`Gol ${us}`} />
      <span>–</span>
      <input className={`${small} w-14 text-center`} inputMode="numeric" value={b} onChange={(e) => setB(e.target.value.replace(/\D/g, ''))} aria-label={`Gol ${m.opponent}`} />
      <span>{m.opponent}</span>
      <button className={`${btnDark} py-2`} disabled={a === '' || b === ''}
        onClick={() => onSave(m.home === false ? { date: m.date, home: m.opponent, hg: +b, ag: +a, away: us } : { date: m.date, home: us, hg: +a, ag: +b, away: m.opponent })}>
        Salva tra i risultati
      </button>
    </div>
  )
}

/* ================= SOCIAL ================= */
export function SocialFields({ c, up, config }) {
  const url = normalizeUrl(c.url)
  return (
    <div className="grid gap-5">
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Social">
          <select className={input} value={c.platform} onChange={(e) => up({ platform: e.target.value, kicker: '' })}>
            <option value="instagram">Instagram</option><option value="facebook">Facebook</option><option value="tiktok">TikTok</option><option value="altro">Altro</option>
          </select>
        </Field>
        <Field label="Nome della pagina" hint="Come appare sul social, es. @tabaccheria.rossi"><input className={`${input} font-semibold`} value={c.handle} onChange={(e) => up({ handle: e.target.value })} /></Field>
      </div>
      <Field label="Link della pagina" hint={url ? `Il codice QR porta a ${domainOf(url)}` : 'Apri la tua pagina sul computer e copia l\'indirizzo dalla barra in alto'}>
        <input className={input} value={c.url} onChange={(e) => up({ url: e.target.value })} placeholder="https://www.instagram.com/tabaccheria.rossi" />
      </Field>
      <Field label="Frase in alto (facoltativa)"><input className={input} value={c.kicker} onChange={(e) => up({ kicker: e.target.value })} placeholder={`Seguici su ${c.platform === 'facebook' ? 'Facebook' : c.platform === 'tiktok' ? 'TikTok' : 'Instagram'}`} /></Field>
      <Field label="Testo"><textarea rows={2} className={input} value={c.text} onChange={(e) => up({ text: e.target.value })} /></Field>
      {c.platform === 'facebook' && (
        <div className="rounded-2xl bg-black/[.03] p-4 grid gap-1">
          <Toggle on={!!c.live} onChange={(v) => up({ live: v })} label="Mostra gli ultimi post della pagina dal vivo" />
          <span className="text-[13px] text-black/55">Usa il riquadro ufficiale di Facebook: serve internet e funziona solo con pagine pubbliche. Al posto delle foto compare la pagina vera.</span>
        </div>
      )}
      {!(c.platform === 'facebook' && c.live) && <GalleryField ids={c.gallery || []} onChange={(gallery) => up({ gallery })} config={config} />}
      {c.platform === 'instagram' && <p className="text-[13px] text-black/55">Instagram non permette di mostrare un profilo intero dentro un'altra pagina: carica 1–3 foto dei tuoi post (anche screenshot). Per un singolo post dal vivo usa il modello «Pagina web» con il link del post.</p>}
    </div>
  )
}

function GalleryThumb({ id, onRemove }) {
  const src = useImage(id)
  return (
    <div className="relative w-28 h-28 rounded-2xl overflow-hidden bg-black/5">
      {src && <img src={src} alt="" className="w-full h-full object-cover" />}
      <button onClick={onRemove} className="absolute top-1 right-1 w-8 h-8 rounded-full bg-black/70 text-white text-[14px]" aria-label="Togli foto">✕</button>
    </div>
  )
}

function GalleryField({ ids, onChange, config }) {
  const ref = useRef(null)
  const [busy, setBusy] = useState(false)
  const add = async (files) => {
    setBusy(true)
    const next = [...ids]
    for (const f of [...files].filter((f) => f.type.startsWith('image/')).slice(0, 3 - ids.length)) {
      const id = 'img_' + Math.random().toString(36).slice(2, 10)
      await putImage(id, await compressImage(f, 1200))
      next.push(id)
    }
    onChange(next); setBusy(false)
  }
  const remove = (id) => {
    onChange(ids.filter((x) => x !== id))
    const used = Object.values(config.custom).some((x) => (x.gallery || []).filter((g) => g === id).length > 1 || x.imageId === id)
    if (!used) deleteImage(id)
  }
  return (
    <div className="grid gap-2">
      <div className="text-[14px] font-semibold">Foto dei post (fino a 3)</div>
      <div className="flex flex-wrap gap-3 items-center"
        onDragOver={(e) => e.preventDefault()} onDrop={(e) => { e.preventDefault(); add(e.dataTransfer.files) }}>
        {ids.map((id) => <GalleryThumb key={id} id={id} onRemove={() => remove(id)} />)}
        {ids.length < 3 && (
          <button onClick={() => ref.current?.click()} className="w-28 h-28 rounded-2xl border-2 border-dashed border-black/20 text-[14px] text-black/55 hover:border-[#e0302a]">
            {busy ? 'Carico…' : '+ Foto'}
          </button>
        )}
        <input ref={ref} type="file" accept="image/*" multiple className="hidden" onChange={(e) => add(e.target.files)} />
      </div>
      <span className="text-[13px] text-black/55">Senza foto, al loro posto compare un grande codice QR.</span>
    </div>
  )
}

/* ================= PAGINA WEB ================= */
const KIND_NOTE = {
  youtube: 'Video di YouTube: parte da solo, senza audio, e ricomincia alla fine.',
  instagram: 'Post di Instagram: compare il post con la didascalia.',
  'instagram-profile': 'Instagram non permette di mostrare un profilo intero: comparirà un grande codice QR. Per vedere un post, incolla il link del singolo post.',
  facebook: 'Pagina Facebook: compaiono gli ultimi post pubblici, con il riquadro ufficiale di Facebook.',
  web: 'Molti siti si lasciano mostrare, alcuni no (banche, Google, giornali). Se l\'anteprima resta bianca o dice che la connessione è stata rifiutata, fai uno screenshot e usa il modello «Locandina».',
}

export function WebFields({ c, up }) {
  const emb = toEmbed(c.url)
  return (
    <div className="grid gap-5">
      <Field label="Indirizzo della pagina" hint="Incolla il link: sito della squadra, del comune, un video YouTube, un post Instagram, una pagina Facebook…">
        <input className={`${input} font-semibold`} value={c.url} onChange={(e) => up({ url: e.target.value })} placeholder="https://…" />
      </Field>
      {emb && <div className="rounded-2xl bg-[#eef7ff] text-[#0a3d5c] px-4 py-3 text-[14px]">{KIND_NOTE[emb.kind]}</div>}
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Titolo (facoltativo)"><input className={input} value={c.title} onChange={(e) => up({ title: e.target.value })} placeholder="Calendario eventi di dicembre" /></Field>
        <Field label="Frase in alto (per post e pagine social)"><input className={input} value={c.kicker} onChange={(e) => up({ kicker: e.target.value })} /></Field>
      </div>
      {emb?.kind === 'web' && (
        <div className="grid gap-4 sm:grid-cols-2 items-end">
          <Field label={`Ingrandimento: ${c.zoom || 100}%`} hint="Più alto = testo più grande sulla TV">
            <input type="range" min="50" max="200" step="10" value={c.zoom || 100} onChange={(e) => up({ zoom: +e.target.value })} className="w-full accent-[#e0302a] h-11" />
          </Field>
          <Toggle on={!!c.autoscroll} onChange={(v) => up({ autoscroll: v })} label="Scorri la pagina verso il basso da sola" />
        </div>
      )}
      {emb && emb.kind !== 'youtube' && <Toggle on={c.showQr !== false} onChange={(v) => up({ showQr: v })} label="Mostra il codice QR per aprirla sul telefono" />}
    </div>
  )
}
