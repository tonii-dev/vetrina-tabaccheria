import { isoLocal } from '../lib/dates.js'

export const THEMES = {
  rosso:    { label: 'Rosso',    accent: '#ff4a3d', soft: '#5a0f12', ink: '#fff', orb: ['#ff4a3d', '#ffb347'] },
  oro:      { label: 'Oro',      accent: '#ffc93c', soft: '#4a3205', ink: '#1a1200', orb: ['#ffc93c', '#ff8a3d'] },
  smeraldo: { label: 'Smeraldo', accent: '#18d48f', soft: '#053a28', ink: '#04140d', orb: ['#18d48f', '#ffd34d'] },
  viola:    { label: 'Viola',    accent: '#9b7dff', soft: '#24124d', ink: '#fff', orb: ['#9b7dff', '#ff7ac8'] },
  cielo:    { label: 'Cielo',    accent: '#5cc8ff', soft: '#0a2f4d', ink: '#04121d', orb: ['#5cc8ff', '#b6f0ff'] },
  natale:   { label: 'Natale',   accent: '#e0302a', soft: '#0f3a22', ink: '#fff', orb: ['#e0302a', '#1fae5b'], snow: true },
}

export const TEMPLATES = {
  promo:    { label: 'Promozione', hint: 'Titolo, prezzo o sconto e foto del prodotto' },
  annuncio: { label: 'Annuncio',   hint: 'Un messaggio grande: orari, chiusure, novità' },
  listino:  { label: 'Listino',    hint: 'Elenco di articoli con prezzo' },
  poster:   { label: 'Locandina',  hint: 'Una tua immagine, a tutto schermo o con la descrizione accanto' },
  calcio:   { label: 'Calcio a 5',  hint: 'Prossima partita, classifica e risultati della squadra' },
  social:   { label: 'Social',      hint: 'Pagina Instagram o Facebook con codice QR da inquadrare' },
  web:      { label: 'Pagina web',  hint: 'Incolli un link e la pagina appare sulla vetrina' },
}

export const DAYS = ['Dom', 'Lun', 'Mar', 'Mer', 'Gio', 'Ven', 'Sab']

export const emptySchedule = () => ({ from: '', to: '', days: [0, 1, 2, 3, 4, 5, 6], timeFrom: '', timeTo: '' })

export function newCustom(template = 'promo', patch = {}) {
  const base = {
    template,
    name: '',
    kicker: '',
    title: '',
    text: '',
    price: '',
    oldPrice: '',
    badge: '',
    items: [],
    imageId: '',
    imageFit: 'contain',
    caption: '',
    when: '', where: '', // locandina: event details beside the poster
    theme: 'rosso',
    // calcio a 5
    team: '', league: '', standings: [], results: [], matches: [],
    feed: { on: false, url: '', time: '', place: '', fix: {} }, // automatic data from the LND (see feed.js)
    show: { next: true, table: true, results: true },
    // social
    platform: 'instagram', handle: '', url: '', gallery: [], live: false,
    // pagina web (url above)
    zoom: 150, autoscroll: false, showQr: true,
    repeat: '1',
    schedule: emptySchedule(),
  }
  return { ...base, ...patch, schedule: { ...emptySchedule(), ...(patch.schedule || {}) } }
}

export const PRESETS = [
  {
    label: 'Polisportiva calcio a 5',
    data: newCustom('calcio', {
      name: 'Calcio a 5', theme: 'smeraldo', team: 'Polisportiva', league: 'Campionato provinciale · girone A', kicker: 'Forza ragazzi!',
      matches: [{ date: '', time: '21:00', opponent: 'Avversario', home: true, place: 'Palestra comunale' }],
      standings: [
        { team: 'Polisportiva', pt: 0, g: 0, v: 0, n: 0, p: 0, gf: 0, gs: 0 },
        { team: 'Squadra B', pt: 0, g: 0, v: 0, n: 0, p: 0, gf: 0, gs: 0 },
        { team: 'Squadra C', pt: 0, g: 0, v: 0, n: 0, p: 0, gf: 0, gs: 0 },
      ],
    }),
  },
  {
    label: 'Seguici sui social',
    data: newCustom('social', {
      name: 'Instagram', theme: 'viola', platform: 'instagram', kicker: 'Seguici su Instagram', handle: '@tabaccheria',
      url: 'https://www.instagram.com/', text: 'Novità, offerte e orari speciali: li trovi prima lì.',
    }),
  },
  {
    label: 'Idee regalo di Natale',
    data: newCustom('listino', {
      name: 'Idee regalo', theme: 'natale', kicker: 'Fino alla Vigilia', title: 'Idee regalo dal tuo tabaccaio',
      items: [{ name: 'Penne e agende 2027', price: 'da 6,90 €' }, { name: 'Accendini da collezione', price: 'da 4,50 €' }, { name: 'Carte regalo digitali', price: 'da 10 €' }, { name: 'Biglietti di auguri', price: '2,50 €' }],
      text: 'Confezione regalo gratuita',
    }),
  },
  {
    label: 'Promozione su un prodotto',
    data: newCustom('promo', {
      name: 'Offerta della settimana', theme: 'oro', kicker: 'Solo questa settimana', title: 'Agenda 2027 in pelle',
      text: 'Copertina morbida, segnalibro e calendario tascabile in regalo.', price: '14,90 €', oldPrice: '19,90 €', badge: '−25%',
    }),
  },
  {
    label: 'Orari delle feste',
    data: newCustom('annuncio', {
      name: 'Orari festivi', theme: 'cielo', kicker: 'Orari delle feste', title: 'Il 24 e il 31 dicembre chiudiamo alle 17',
      text: 'Il 25 dicembre e il 1° gennaio siamo chiusi. Buone feste!',
    }),
  },
  {
    label: 'Servizi al banco',
    data: newCustom('listino', {
      name: 'Servizi', theme: 'viola', kicker: 'Anche qui da noi', title: 'Servizi al banco',
      items: [{ name: 'Ricariche telefoniche', price: '' }, { name: 'Pagamento bollettini e PagoPA', price: '' }, { name: 'Marche da bollo', price: '' }, { name: 'Spedizioni e ritiro pacchi', price: '' }],
    }),
  },
]

/** Is a custom screen scheduled to be on air at `now`? */
export function onAir(c, now = new Date()) {
  const s = c.schedule || emptySchedule()
  const today = isoLocal(now)
  if (s.from && today < s.from) return false
  if (s.to && today > s.to) return false
  if (s.days && s.days.length && !s.days.includes(now.getDay())) return false
  const hm = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`
  if (s.timeFrom && s.timeTo) {
    if (s.timeFrom <= s.timeTo ? hm < s.timeFrom || hm >= s.timeTo : hm < s.timeFrom && hm >= s.timeTo) return false
  } else if (s.timeFrom && hm < s.timeFrom) return false
  else if (s.timeTo && hm >= s.timeTo) return false
  return true
}

/** 'onda' | 'programmata' | 'scaduta' | 'spenta' | 'fuori' (outside today's hours/days) */
export function status(entry, c, now = new Date()) {
  if (!entry?.on) return 'spenta'
  const s = c.schedule || {}
  const today = isoLocal(now)
  if (s.to && today > s.to) return 'scaduta'
  if (s.from && today < s.from) return 'programmata'
  return onAir(c, now) ? 'onda' : 'fuori'
}
export const STATUS_LABEL = { onda: 'In onda', programmata: 'Programmata', scaduta: 'Scaduta', spenta: 'Spenta', fuori: 'Fuori orario' }

/**
 * Build the rotation. Built-in screens keep their order; a custom screen sits where it is in the list,
 * and with repeat '2' it also comes back half a round later, with 'ogni' after every other screen.
 */
export function buildPlaylist(scenes, custom, isBuiltIn, now = new Date()) {
  const live = scenes.filter((s) => s.on && (s.custom ? custom[s.id] && onAir(custom[s.id], now) : isBuiltIn(s.id)))
  const base = live.filter((s) => !(s.custom && custom[s.id].repeat === 'ogni'))
  const every = live.filter((s) => s.custom && custom[s.id].repeat === 'ogni')
  let list = [...base]
  for (const s of base.filter((x) => x.custom && custom[x.id].repeat === '2')) {
    const at = (list.indexOf(s) + Math.ceil(list.length / 2)) % (list.length + 1)
    list.splice(Math.max(at, 0), 0, s)
  }
  if (every.length) {
    const out = []
    let k = 0
    for (const s of list) { out.push(s); out.push(every[k++ % every.length]) }
    list = out.length ? out : every
  }
  return list
}
