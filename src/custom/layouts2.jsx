import { useLayoutEffect, useMemo, useRef, useState } from 'react'
import { motion } from 'framer-motion'
import { useImage } from '../lib/images.js'
import { fmtLong } from '../lib/dates.js'
import { qrPath, toEmbed, domainOf, normalizeUrl, sortedStandings, nextMatch, whenLabel, outcome, sameTeam } from './helpers.js'
import { applyFeed, feedUrl, useFeeds } from './feed.js'

const ease = [0.2, 0.8, 0.2, 1]
const up = (delay = 0, y = 26) => ({ initial: { opacity: 0, y }, animate: { opacity: 1, y: 0 }, transition: { duration: 0.8, ease, delay } })

export function QR({ value, size = 260, fg = '#0b0a12', className = '' }) {
  const q = useMemo(() => qrPath(value), [value])
  if (!q) return null
  const pad = 2
  return (
    <svg viewBox={`${-pad} ${-pad} ${q.n + pad * 2} ${q.n + pad * 2}`} width={size} height={size} className={className} shapeRendering="crispEdges" role="img" aria-label={`Codice QR: ${value}`}>
      <rect x={-pad} y={-pad} width={q.n + pad * 2} height={q.n + pad * 2} fill="#fff" />
      <path d={q.p} fill={fg} />
    </svg>
  )
}

/* ================= CALCIO A 5 ================= */
function Court({ color }) {
  return (
    <svg className="absolute inset-0 w-full h-full pointer-events-none" viewBox="0 0 1776 820" preserveAspectRatio="none" aria-hidden>
      <g fill="none" stroke={color} strokeOpacity=".09" strokeWidth="4">
        <rect x="4" y="4" width="1768" height="812" rx="20" />
        <line x1="888" y1="4" x2="888" y2="816" />
        <circle cx="888" cy="410" r="120" />
        <path d="M4 230 a190 190 0 0 1 0 360" transform="translate(0 0)" />
        <path d="M1772 230 a190 190 0 0 0 0 360" />
      </g>
    </svg>
  )
}

function TeamBadge({ src, name, accent, size = 120 }) {
  if (src) return <img src={src} alt="" className="object-contain drop-shadow-[0_10px_20px_rgba(0,0,0,.5)]" style={{ width: size, height: size }} />
  const initials = (name || '?').split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]).join('').toUpperCase()
  return (
    <span className="grid place-items-center rounded-full font-cond font-black shrink-0" style={{ width: size, height: size, fontSize: size * 0.38, background: `radial-gradient(circle at 35% 30%, #fff6, transparent 45%), ${accent}`, color: '#0b0a12' }}>
      {initials}
    </span>
  )
}

export function Calcio({ c: raw, th }) {
  useFeeds([feedUrl(raw)])
  const c = applyFeed(raw)
  const logo = useImage(c.imageId)
  const next = nextMatch(c.matches)
  const table = c.standingsOrdered ? c.standings : sortedStandings(c.standings || [])
  const results = (c.results || []).filter((r) => r.home && r.away).slice(-4).reverse()
  const show = c.show || { next: true, table: true, results: true }
  const showNext = show.next && next
  const showTable = show.table && table.length > 0
  const showRes = show.results && results.length > 0
  const rowH = table.length > 12 ? 40 : table.length > 9 ? 48 : 56
  const visibleTable = table.slice(0, 14)

  return (
    <div className="relative h-full">
      <Court color={th.accent} />
      <div className={`relative h-full grid gap-10 ${showTable && (showNext || showRes) ? 'grid-cols-[minmax(0,1fr)_880px]' : 'grid-cols-1'}`}>
        <div className="flex flex-col gap-6 min-w-0">
          <motion.div {...up(0)} className="flex items-center gap-6">
            <TeamBadge src={logo} name={c.team} accent={th.accent} size={110} />
            <div className="min-w-0">
              {c.league && <div className="text-[26px] text-white/65 truncate">{c.league}</div>}
              <div className="font-cond font-black text-[84px] leading-[0.95] truncate">{c.team || 'La tua squadra'}</div>
            </div>
          </motion.div>

          {showNext && (
            <motion.div {...up(0.15)} className="glass rounded-[32px] p-8 relative overflow-hidden">
              <div className="absolute -right-20 -top-20 w-[300px] h-[300px] rounded-full blur-[80px] opacity-40" style={{ background: th.accent }} />
              <div className="flex items-center gap-4 flex-wrap">
                <span className="rounded-full px-5 py-2 text-[24px] font-bold" style={{ background: th.accent, color: th.ink }}>{whenLabel(next.at)}</span>
                <span className="text-[26px] text-white/75">Prossima partita · {next.home !== false ? 'in casa' : 'in trasferta'}</span>
              </div>
              <div className="mt-5 font-cond font-black leading-[0.95] text-[68px] [text-wrap:balance]">
                {next.home !== false ? <>{c.team || 'Noi'} <span style={{ color: th.accent }}>vs</span> {next.opponent}</> : <>{next.opponent} <span style={{ color: th.accent }}>vs</span> {c.team || 'Noi'}</>}
              </div>
              <div className="mt-4 text-[32px] text-white/85">
                {fmtLong(next.date)}{next.time ? ` · ore ${next.time}` : ''}{next.place ? ` · ${next.place}` : ''}
              </div>
              {c.kicker && <div className="mt-3 text-[28px] font-semibold" style={{ color: th.accent }}>{c.kicker}</div>}
            </motion.div>
          )}

          {showRes && (
            <motion.div {...up(0.3)} className="glass rounded-[28px] px-7 py-5 flex-1 min-h-0 flex flex-col">
              <div className="text-[24px] text-white/60 mb-2">Ultimi risultati</div>
              <div className="flex-1 flex flex-col justify-evenly">
                {results.slice(0, showNext ? 3 : 4).map((r, i) => {
                  const o = outcome(r, c.team)
                  const col = o === 'V' ? th.accent : o === 'P' ? '#ff6a5b' : '#c9c2d6'
                  return (
                    <motion.div key={i} initial={{ opacity: 0, x: -30 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.5 + i * 0.1, duration: 0.6, ease }}
                      className="grid grid-cols-[minmax(0,1fr)_150px_minmax(0,1fr)_44px] items-center gap-4 text-[30px]">
                      <span className={`truncate text-right ${sameTeam(r.home, c.team) ? 'font-bold' : 'text-white/80'}`}>{r.home}</span>
                      <span className="font-cond font-black text-[42px] text-center tnum rounded-xl bg-white/10 py-1">{r.hg} – {r.ag}</span>
                      <span className={`truncate ${sameTeam(r.away, c.team) ? 'font-bold' : 'text-white/80'}`}>{r.away}</span>
                      {o ? <span className="w-11 h-11 rounded-full grid place-items-center text-[20px] font-black" style={{ background: col, color: '#0b0a12' }}>{o}</span> : <span />}
                    </motion.div>
                  )
                })}
              </div>
            </motion.div>
          )}
          {!showNext && !showRes && !showTable && (
            <div className="text-[34px] text-white/60 mt-10">Aggiungi la prossima partita, la classifica o i risultati in configurazione.</div>
          )}
        </div>

        {showTable && (
          <motion.div {...up(0.2)} className="glass rounded-[32px] px-7 py-6 flex flex-col min-h-0">
            <div className="flex items-baseline justify-between mb-3">
              <div className="font-cond font-extrabold text-[40px]">Classifica</div>
              <div className="text-[20px] text-white/50">PT · G · V · N · P · DR</div>
            </div>
            <div className="flex-1 flex flex-col justify-start gap-[3px] min-h-0">
              {visibleTable.map((r, i) => {
                const us = sameTeam(r.team, c.team)
                const dr = r.gf !== '' && r.gs !== '' && r.gf != null ? (+r.gf || 0) - (+r.gs || 0) : ''
                return (
                  <motion.div key={r.team + i} initial={{ opacity: 0, x: 40 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.35 + i * 0.05, duration: 0.6, ease }}
                    className="grid grid-cols-[44px_minmax(0,1fr)_64px_44px_44px_44px_44px_60px] items-center gap-2 rounded-xl px-3 tnum"
                    style={{ height: rowH, fontSize: rowH * 0.5, background: us ? `${th.accent}2e` : i % 2 ? 'transparent' : 'rgba(255,255,255,.035)', boxShadow: us ? `inset 0 0 0 2px ${th.accent}` : 'none' }}>
                    <span className="text-white/55 text-right">{i + 1}</span>
                    <span className={`truncate ${us ? 'font-bold' : ''}`}>{r.team}</span>
                    <span className="font-cond font-black text-right" style={{ color: us ? th.accent : undefined, fontSize: rowH * 0.62 }}>{r.pt}</span>
                    {['g', 'v', 'n', 'p'].map((k) => <span key={k} className="text-right text-white/70">{r[k]}</span>)}
                    <span className="text-right text-white/70">{dr === '' ? '' : dr > 0 ? `+${dr}` : dr}</span>
                  </motion.div>
                )
              })}
            </div>
          </motion.div>
        )}
      </div>
    </div>
  )
}

/* ================= SOCIAL ================= */
const PLATFORM = { instagram: 'Instagram', facebook: 'Facebook', tiktok: 'TikTok', altro: 'i nostri canali' }

function GalleryPhoto({ id, i, n }) {
  const src = useImage(id)
  if (!src) return null
  const rot = n === 1 ? -3 : [-8, 4, -2][i]
  const x = n === 1 ? 0 : [-170, 150, -20][i]
  const y = n === 1 ? 0 : [-40, 20, 120][i]
  return (
    <motion.div className="absolute rounded-[26px] bg-white p-3 pb-10 shadow-[0_40px_70px_-20px_rgba(0,0,0,.8)]"
      style={{ width: n === 1 ? 470 : 360, left: '50%', top: '50%', marginLeft: (n === 1 ? -235 : -180) + x, marginTop: (n === 1 ? -280 : -250) + y, zIndex: i }}
      initial={{ opacity: 0, scale: 0.6, rotate: rot - 20 }} animate={{ opacity: 1, scale: 1, rotate: rot }} transition={{ type: 'spring', stiffness: 120, damping: 14, delay: 0.3 + i * 0.18 }}>
      <img src={src} alt="" className="w-full aspect-square object-cover rounded-[18px]" />
    </motion.div>
  )
}

/** One line of text, never wrapped: the font shrinks until it fits the column (down to 40 px) */
function FitLine({ text, max }) {
  const box = useRef(null)
  const span = useRef(null)
  const [size, setSize] = useState(max)
  useLayoutEffect(() => {
    const fit = () => {
      const b = box.current, s = span.current
      if (!b || !s) return
      // measure at the largest size, then scale down in proportion
      s.style.fontSize = `${max}px`
      const need = s.scrollWidth, room = b.clientWidth
      const px = need > room ? Math.max(40, Math.floor(max * room / need)) : max
      s.style.fontSize = `${px}px`
      setSize(px)
    }
    fit()
    const ro = new ResizeObserver(fit)
    ro.observe(box.current)
    document.fonts?.ready.then(fit)
    return () => ro.disconnect()
  }, [text, max])
  return (
    <div ref={box} className="w-full overflow-hidden">
      <span ref={span} className="inline-block whitespace-nowrap" style={{ fontSize: size }}>{text}</span>
    </div>
  )
}

export function Social({ c, th }) {
  const url = normalizeUrl(c.url)
  const gallery = (c.gallery || []).slice(0, 3)
  const emb = c.live && c.platform === 'facebook' && url ? toEmbed(url) : null
  return (
    <div className="h-full grid grid-cols-[minmax(0,1fr)_820px] gap-12 items-center">
      <div className="flex flex-col gap-6 min-w-0">
        <motion.div {...up(0, 16)} className="inline-flex self-start items-center gap-3 rounded-full px-6 py-2.5 text-[28px] font-semibold"
          style={{ background: `${th.accent}22`, color: th.accent, boxShadow: `inset 0 0 0 2px ${th.accent}55` }}>
          {c.kicker || `Seguici su ${PLATFORM[c.platform] || 'social'}`}
        </motion.div>
        <motion.div {...up(0.1)} className="font-cond font-black leading-[0.9] tracking-tight">
          <FitLine text={c.handle || '@iltuonegozio'} max={136} />
        </motion.div>
        {c.text && <motion.p {...up(0.25)} className="text-[36px] leading-snug text-white/80 max-w-[28ch]">{c.text}</motion.p>}
        {url && (
          <motion.div {...up(0.4)} className="flex items-center gap-7 mt-4">
            <div className="rounded-[28px] bg-white p-4 shadow-[0_20px_50px_-10px_rgba(0,0,0,.6)]"><QR value={url} size={220} /></div>
            <div className="text-[30px] leading-snug text-white/85 max-w-[16ch]">Inquadra il codice con la fotocamera del telefono</div>
          </motion.div>
        )}
      </div>
      <div className="relative h-full">
        {emb ? (
          <motion.div {...up(0.3)} className="absolute inset-y-0 left-1/2 -translate-x-1/2 w-[520px] rounded-[40px] bg-[#111] p-3 shadow-[0_40px_80px_-20px_rgba(0,0,0,.8)] ring-1 ring-white/10 overflow-hidden">
            <iframe src={emb.src} title="Pagina Facebook" className="w-full h-full rounded-[30px] bg-white" style={{ border: 0, pointerEvents: 'none' }} allow="encrypted-media" />
          </motion.div>
        ) : gallery.length ? (
          gallery.map((id, i) => <GalleryPhoto key={id} id={id} i={i} n={gallery.length} />)
        ) : url ? (
          <motion.div {...up(0.3)} className="absolute inset-0 grid place-items-center">
            <div className="rounded-[48px] bg-white p-8 shadow-[0_40px_80px_-20px_rgba(0,0,0,.8)]" style={{ boxShadow: `0 0 120px ${th.accent}55` }}><QR value={url} size={520} /></div>
          </motion.div>
        ) : null}
      </div>
    </div>
  )
}

/* ================= PAGINA WEB ================= */
export function Web({ c, th, dur = 20, interactive = false }) {
  const emb = toEmbed(c.url)
  const z = Math.max(25, Math.min(200, +c.zoom || 100)) / 100
  const scroll = c.autoscroll && emb?.kind === 'web'
  const qrUrl = normalizeUrl(c.url)
  if (!emb) return <div className="h-full grid place-items-center text-[40px] text-white/60">Incolla un indirizzo web in configurazione</div>

  if (emb.kind === 'instagram-profile') {
    // profiles cannot be shown inside other pages: fall back to a QR card
    return <Social c={{ ...c, platform: 'instagram', handle: c.title || `@${domainOf(c.url) === 'instagram.com' ? new URL(qrUrl).pathname.replace(/\//g, '') : ''}`, gallery: [] }} th={th} />
  }

  const frame = (
    <div style={{ width: '100%', height: scroll ? '400%' : '100%', animation: scroll ? `webscroll ${Math.max(8, dur - 3)}s ease-in-out 2s both` : 'none' }}>
      <iframe
        key={emb.src}
        src={emb.src}
        title={c.title || domainOf(c.url)}
        allow="autoplay; encrypted-media; fullscreen; picture-in-picture"
        referrerPolicy="strict-origin-when-cross-origin"
        style={{
          border: 0, background: '#fff', pointerEvents: interactive ? 'auto' : 'none',
          width: `${100 / z}%`, height: `${100 / z}%`, transform: `scale(${z})`, transformOrigin: '0 0',
        }}
      />
    </div>
  )

  if (emb.narrow) {
    return (
      <div className="h-full grid grid-cols-[minmax(0,1fr)_560px] gap-12 items-center">
        <div className="flex flex-col gap-6">
          {c.kicker && <motion.div {...up(0, 16)} className="text-[30px] font-semibold" style={{ color: th.accent }}>{c.kicker}</motion.div>}
          <motion.div {...up(0.1)} className="font-cond font-black text-[110px] leading-[0.92] [text-wrap:balance]">{c.title || (emb.kind === 'facebook' ? 'Seguici su Facebook' : 'Dal nostro Instagram')}</motion.div>
          {c.showQr && <motion.div {...up(0.3)} className="flex items-center gap-6 mt-4"><div className="rounded-[24px] bg-white p-3"><QR value={qrUrl} size={190} /></div><div className="text-[28px] text-white/80 max-w-[14ch]">Inquadra per aprirlo sul telefono</div></motion.div>}
        </div>
        <motion.div {...up(0.2)} className="h-full rounded-[40px] bg-[#111] p-3 ring-1 ring-white/10 shadow-[0_40px_80px_-20px_rgba(0,0,0,.8)] overflow-hidden">
          <div className="w-full h-full rounded-[30px] overflow-hidden bg-white">{frame}</div>
        </motion.div>
      </div>
    )
  }

  return (
    <motion.div className="h-full flex flex-col rounded-[28px] overflow-hidden ring-1 ring-white/10 shadow-[0_40px_90px_-30px_rgba(0,0,0,.9)]"
      initial={{ opacity: 0, y: 30, scale: 0.98 }} animate={{ opacity: 1, y: 0, scale: 1 }} transition={{ duration: 0.9, ease }}>
      <div className="h-[64px] shrink-0 bg-[#1b1822] flex items-center gap-4 px-6">
        <span className="flex gap-2">{['#ff5f57', '#febc2e', '#28c840'].map((x) => <i key={x} className="w-4 h-4 rounded-full" style={{ background: x }} />)}</span>
        <span className="rounded-full bg-white/10 px-5 py-1.5 text-[22px] text-white/80 truncate">{emb.kind === 'youtube' ? 'YouTube' : domainOf(c.url)}</span>
        {c.title && <span className="text-[26px] font-semibold truncate ml-2">{c.title}</span>}
      </div>
      <div className="relative flex-1 min-h-0 overflow-hidden bg-white">
        <div className="absolute inset-0 grid place-items-center text-black/40 text-[26px]">Caricamento della pagina…</div>
        <div className="absolute inset-0">{frame}</div>
        {c.showQr && emb.kind !== 'youtube' && (
          <motion.div initial={{ opacity: 0, scale: 0.8 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: 1.2, type: 'spring', stiffness: 160, damping: 14 }}
            className="absolute right-6 bottom-6 rounded-[22px] bg-white p-3 shadow-[0_20px_40px_-10px_rgba(0,0,0,.6)] flex flex-col items-center gap-1" style={{ boxShadow: `0 0 0 4px ${th.accent}, 0 20px 40px -10px rgba(0,0,0,.6)` }}>
            <QR value={qrUrl} size={170} />
            <span className="text-[17px] font-semibold text-[#0b0a12]">Aprila sul telefono</span>
          </motion.div>
        )}
      </div>
    </motion.div>
  )
}
