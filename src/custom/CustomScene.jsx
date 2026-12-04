import { useLayoutEffect, useRef, useState } from 'react'
import { motion } from 'framer-motion'
import { useImage } from '../lib/images.js'
import { fmtLong } from '../lib/dates.js'
import { THEMES } from './model.js'
import { Calcio, Social, Web } from './layouts2.jsx'

const ease = [0.2, 0.8, 0.2, 1]
const up = (delay = 0, y = 30) => ({ initial: { opacity: 0, y }, animate: { opacity: 1, y: 0 }, transition: { duration: 0.8, ease, delay } })

/** Title size shrinks with length so long titles still fit */
const titleSize = (t = '', big = 128) => {
  const n = t.length
  if (n <= 24) return big
  if (n <= 34) return big * 0.82
  if (n <= 50) return big * 0.64
  return big * 0.52
}

function Kicker({ text, th, delay = 0 }) {
  if (!text) return null
  return (
    <motion.div {...up(delay, 16)} className="inline-flex self-start items-center gap-3 rounded-full px-6 py-2.5 text-[28px] font-semibold"
      style={{ background: `${th.accent}22`, color: th.accent, boxShadow: `inset 0 0 0 2px ${th.accent}55` }}>
      <span className="w-3 h-3 rounded-full" style={{ background: th.accent, boxShadow: `0 0 14px ${th.accent}` }} />
      {text}
    </motion.div>
  )
}

function Validity({ c, delay }) {
  const to = c.schedule?.to
  if (!to) return null
  return <motion.div {...up(delay, 10)} className="text-[26px] text-white/60">Offerta valida fino a {fmtLong(to)}</motion.div>
}

function FloatingImage({ src, th, fit = 'contain', delay = 0.3 }) {
  if (!src) return null
  return (
    <motion.div className="relative w-full h-full grid place-items-center"
      initial={{ opacity: 0, scale: 0.85, rotate: -4 }} animate={{ opacity: 1, scale: 1, rotate: 0 }} transition={{ duration: 1.1, ease, delay }}>
      <div className="absolute inset-[8%] rounded-full blur-[70px] opacity-60" style={{ background: th.accent }} />
      <motion.img src={src} alt="" draggable={false}
        className={`relative max-w-full max-h-full ${fit === 'cover' ? 'w-full h-full object-cover rounded-[36px] shadow-[0_40px_80px_-20px_rgba(0,0,0,.7)]' : 'object-contain drop-shadow-[0_40px_50px_rgba(0,0,0,.55)]'}`}
        animate={{ y: [0, -14, 0], rotate: [0, 0.8, 0] }} transition={{ duration: 6, repeat: Infinity, ease: 'easeInOut' }} />
    </motion.div>
  )
}

function PriceBadge({ c, th, delay = 0.5 }) {
  if (!c.price && !c.badge) return null
  return (
    <div className="flex items-end gap-8">
      {c.badge && (
        <motion.div initial={{ scale: 0, rotate: -30 }} animate={{ scale: 1, rotate: -8 }} transition={{ type: 'spring', stiffness: 180, damping: 11, delay }}
          className="w-[190px] h-[190px] rounded-full grid place-items-center font-cond font-black text-[72px] leading-none shrink-0"
          style={{ background: `radial-gradient(circle at 35% 30%, #fff8, transparent 40%), ${th.accent}`, color: th.ink, boxShadow: `0 20px 60px -10px ${th.accent}aa` }}>
          {c.badge}
        </motion.div>
      )}
      {c.price && (
        <motion.div {...up(delay + 0.15, 20)}>
          {c.oldPrice && <div className="text-[40px] text-white/50 line-through decoration-[3px] tnum">{c.oldPrice}</div>}
          <div className="font-cond font-black text-[140px] leading-[0.9] tnum" style={{ color: th.accent }}>{c.price}</div>
        </motion.div>
      )}
    </div>
  )
}

function Promo({ c, th, img }) {
  return (
    <div className={`h-full grid gap-14 items-center ${img ? 'grid-cols-[1fr_760px]' : 'grid-cols-1'}`}>
      <div className="flex flex-col gap-7 min-w-0">
        <Kicker text={c.kicker} th={th} />
        <motion.h1 {...up(0.1)} className="font-cond font-black leading-[0.92] tracking-tight [text-wrap:balance]" style={{ fontSize: titleSize(c.title, img ? 128 : 150) }}>
          {c.title || 'Titolo della promozione'}
        </motion.h1>
        {c.text && <motion.p {...up(0.25)} className="text-[36px] leading-snug text-white/80 max-w-[30ch]">{c.text}</motion.p>}
        <PriceBadge c={c} th={th} />
        <Validity c={c} delay={0.8} />
      </div>
      {img && <div className="h-[720px]"><FloatingImage src={img} th={th} fit={c.imageFit} /></div>}
    </div>
  )
}

function Annuncio({ c, th, img }) {
  return (
    <div className="h-full flex flex-col items-center justify-center text-center gap-8 px-10">
      {img && <motion.img src={img} alt="" initial={{ scale: 0, rotate: -20 }} animate={{ scale: 1, rotate: 0 }} transition={{ type: 'spring', stiffness: 160, damping: 13 }} className="h-[180px] object-contain drop-shadow-[0_20px_30px_rgba(0,0,0,.5)]" />}
      {c.kicker && <motion.div {...up(0.05, 16)} className="text-[34px] font-semibold" style={{ color: th.accent }}>{c.kicker}</motion.div>}
      <motion.h1 {...up(0.15)} className="font-cond font-black leading-[0.95] tracking-tight max-w-[16ch] [text-wrap:balance]" style={{ fontSize: titleSize(c.title, 160) }}>
        {c.title || 'Il tuo messaggio'}
      </motion.h1>
      <motion.div initial={{ width: 0 }} animate={{ width: 260 }} transition={{ duration: 1, ease, delay: 0.5 }} className="h-[6px] rounded-full" style={{ background: th.accent, boxShadow: `0 0 24px ${th.accent}` }} />
      {c.text && <motion.p {...up(0.6)} className="text-[40px] leading-snug text-white/80 max-w-[40ch] [text-wrap:balance]">{c.text}</motion.p>}
    </div>
  )
}

function Listino({ c, th, img }) {
  const items = (c.items || []).filter((i) => i.name).slice(0, 8)
  const size = items.length > 6 ? 36 : 44
  return (
    <div className={`h-full grid gap-14 ${img ? 'grid-cols-[1fr_600px]' : 'grid-cols-1'}`}>
      <div className="flex flex-col min-h-0">
        <Kicker text={c.kicker} th={th} />
        <motion.h1 {...up(0.1)} className="font-cond font-black leading-[0.95] tracking-tight mt-5 mb-8 [text-wrap:balance]" style={{ fontSize: titleSize(c.title, 104) }}>
          {c.title || 'Listino'}
        </motion.h1>
        <div className="flex-1 flex flex-col justify-evenly min-h-0">
          {items.map((it, i) => (
            <motion.div key={i} initial={{ opacity: 0, x: -40 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.7, ease, delay: 0.3 + i * 0.1 }}
              className="flex items-baseline gap-5" style={{ fontSize: size }}>
              <span className="w-4 h-4 rounded-full shrink-0 self-center" style={{ background: th.accent, boxShadow: `0 0 12px ${th.accent}` }} />
              <span className="font-semibold">{it.name}</span>
              {it.price && <>
                <span className="flex-1 border-b-[3px] border-dotted border-white/25 translate-y-[-0.2em]" />
                <span className="font-cond font-extrabold tnum whitespace-nowrap" style={{ color: th.accent, fontSize: size * 1.3 }}>{it.price}</span>
              </>}
            </motion.div>
          ))}
        </div>
        {c.text && <motion.div {...up(0.4 + items.length * 0.1, 10)} className="text-[30px] text-white/70 mt-4">{c.text}</motion.div>}
        <Validity c={c} delay={0.9} />
      </div>
      {img && <FloatingImage src={img} th={th} fit={c.imageFit} />}
    </div>
  )
}

/** A poster has a description beside it as soon as one of these is filled in */
export const posterHasText = (c) => !!(c.title || c.text || c.when || c.where)

function Poster({ c, th, img }) {
  if (!img) return <Annuncio c={{ ...c, title: c.title || 'Carica la tua locandina' }} th={th} />
  if (posterHasText(c)) return <PosterSide c={c} th={th} img={img} />
  return (
    <motion.div className="relative h-full rounded-[32px] overflow-hidden" initial={{ opacity: 0, scale: 1.04 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 1.2, ease }}>
      <img src={img} alt="" className="absolute inset-0 w-full h-full object-cover blur-[40px] scale-110 opacity-60" />
      <motion.img src={img} alt="" className={`absolute inset-0 w-full h-full ${c.imageFit === 'cover' ? 'object-cover' : 'object-contain'}`}
        animate={{ scale: [1, 1.035] }} transition={{ duration: 18, ease: 'linear' }} />
      {c.caption && (
        <motion.div {...up(0.6, 20)} className="absolute left-0 right-0 bottom-0 px-12 py-8 text-[44px] font-semibold"
          style={{ background: 'linear-gradient(transparent, rgba(0,0,0,.8))' }}>
          <span className="inline-block w-3 h-10 rounded-full mr-5 align-middle" style={{ background: th.accent }} />{c.caption}
        </motion.div>
      )}
    </motion.div>
  )
}

/**
 * Poster on the left at its own proportions (a 9:16 flyer stays narrow), the event described on the right:
 * label, title, accent rule, text, and when / where.
 */
function PosterSide({ c, th, img }) {
  const box = useRef(null)
  const [area, setArea] = useState({ w: 1776, h: 820 })
  const [ratio, setRatio] = useState(9 / 16)
  useLayoutEffect(() => {
    const el = box.current
    const measure = () => setArea({ w: el.clientWidth, h: el.clientHeight })
    measure()
    const ro = new ResizeObserver(measure)
    ro.observe(el)
    return () => ro.disconnect()
  }, [])
  // as tall as the stage, never wider than 58% of it (landscape images)
  let h = area.h, w = h * ratio
  if (w > area.w * 0.58) { w = area.w * 0.58; h = w / ratio }
  const text = c.text || ''
  const textSize = text.length <= 110 ? 40 : text.length <= 240 ? 34 : text.length <= 420 ? 29 : 25
  const facts = [['Quando', c.when], ['Dove', c.where]].filter(([, v]) => v)

  return (
    <div ref={box} className="h-full flex items-center gap-[72px]">
      <motion.div className="relative shrink-0" style={{ width: w, height: h }}
        initial={{ opacity: 0, x: -60, rotate: -2 }} animate={{ opacity: 1, x: 0, rotate: 0 }} transition={{ duration: 1.1, ease }}>
        <div className="absolute inset-[6%] rounded-[40px] blur-[70px] opacity-55" style={{ background: th.accent }} />
        <img src={img} alt="" draggable={false} onLoad={(e) => e.currentTarget.naturalWidth && setRatio(e.currentTarget.naturalWidth / e.currentTarget.naturalHeight)}
          className={`relative w-full h-full rounded-[28px] ${c.imageFit === 'cover' ? 'object-cover' : 'object-contain'}`}
          style={{ boxShadow: `0 40px 80px -20px rgba(0,0,0,.75), 0 0 0 2px ${th.accent}44` }} />
      </motion.div>

      <div className="flex-1 min-w-0 flex flex-col gap-7 pr-4">
        <Kicker text={c.kicker} th={th} delay={0.35} />
        {c.title && (
          <motion.h1 {...up(0.45)} className="font-cond font-black leading-[0.95] tracking-tight [text-wrap:balance]" style={{ fontSize: titleSize(c.title, 112) }}>
            {c.title}
          </motion.h1>
        )}
        <motion.div initial={{ width: 0 }} animate={{ width: 220 }} transition={{ duration: 1, ease, delay: 0.7 }}
          className="h-[6px] rounded-full shrink-0" style={{ background: th.accent, boxShadow: `0 0 24px ${th.accent}` }} />
        {text && (
          <motion.p {...up(0.85, 20)} className="leading-snug text-white/85 max-w-[44ch] whitespace-pre-line [text-wrap:pretty]" style={{ fontSize: textSize }}>
            {text}
          </motion.p>
        )}
        {facts.length > 0 && (
          <motion.div {...up(1.05, 16)} className="flex flex-col gap-3 mt-1">
            {facts.map(([k, v]) => (
              <div key={k} className="flex items-baseline gap-5 text-[34px]">
                <span className="w-[130px] shrink-0 text-[22px] font-semibold uppercase tracking-[0.14em]" style={{ color: th.accent }}>{k}</span>
                <span className="font-semibold">{v}</span>
              </div>
            ))}
          </motion.div>
        )}
      </div>
    </div>
  )
}

function Snow() {
  const flakes = Array.from({ length: 60 }, (_, i) => i)
  return (
    <div className="absolute inset-[-150px_-72px_-110px] pointer-events-none overflow-hidden">
      {flakes.map((i) => {
        const x = (i * 37) % 100, d = 8 + ((i * 13) % 10), s = 4 + ((i * 7) % 9), delay = -((i * 1.7) % d)
        return (
          <motion.span key={i} className="absolute rounded-full bg-white" style={{ left: `${x}%`, top: -20, width: s, height: s, opacity: 0.35 + (i % 5) * 0.12, filter: s > 9 ? 'blur(1.5px)' : 'none' }}
            animate={{ y: [0, 1200], x: [0, (i % 2 ? 40 : -40), 0] }} transition={{ duration: d, repeat: Infinity, ease: 'linear', delay }} />
        )
      })}
    </div>
  )
}

const LAYOUTS = { promo: Promo, annuncio: Annuncio, listino: Listino, poster: Poster, calcio: Calcio, social: Social, web: Web }

export default function CustomScene({ c, dur = 20 }) {
  const th = THEMES[c.theme] || THEMES.rosso
  const img = useImage(c.imageId)
  const L = LAYOUTS[c.template] || Promo
  return (
    <div className="relative h-full">
      {th.snow && <Snow />}
      <div className="relative h-full"><L c={c} th={th} img={img} dur={dur} /></div>
    </div>
  )
}
