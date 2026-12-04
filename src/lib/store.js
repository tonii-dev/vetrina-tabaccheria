import { useSyncExternalStore, useMemo } from 'react'
import { DEFAULT_URLS } from './constants.js'
import { SEED, mergeLotto, mergeSE } from './data.js'
import { allImages, putImage, deleteImage } from './images.js'

const KEY = 'vetrina-lotto-v1'

export const DEFAULT_CONFIG = {
  shopName: 'Tabaccheria',
  subtitle: 'Estrazioni e statistiche',
  // Lotto and Polisportiva take turns (the club screens show up only when they have something to say)
  scenes: [
    { id: 'jackpot', on: true, dur: 18 },
    { id: 'partita', on: true, dur: 16 },
    { id: 'lotto', on: true, dur: 24 },
    { id: 'classifica', on: true, dur: 18 },
    { id: 'ritardatari', on: true, dur: 18 },
    { id: 'risultato', on: true, dur: 14 },
    { id: 'frequenti', on: true, dur: 16 },
    { id: 'forma', on: true, dur: 16 },
    { id: 'ruota', on: true, dur: 16 },
    { id: 'giornata', on: true, dur: 18 },
    { id: 'superstats', on: true, dur: 18 },
    { id: 'calendario', on: true, dur: 14 },
    { id: 'smorfia', on: true, dur: 14 },
  ],
  lottoWindow: 100,
  seWindow: 0, // 0 = all draws since 2006
  jackpot: SEED.jackpot,
  jackpotFor: '2026-12-03', // draw date the jackpot refers to
  nextDrawOverride: '',
  ticker: [
    'Le estrazioni di Lotto, 10eLotto e SuperEnalotto si tengono martedì, giovedì, venerdì e sabato alle 20:00',
    'Chiedi al banco il riepilogo dei numeri ritardatari di tutte le ruote',
  ],
  showSmorfia: true,
  custom: {}, // id -> custom screen content (see custom/model.js)
  // the Polisportiva screens (see club/club.js): automatic LND data + what is typed in its tab
  club: { feed: { on: true, url: '', time: '', place: '', fix: {} }, kicker: 'Forza Parmenidea!', results: [] },
  quality: 'alta', // alta | media | bassa
  autoUpdate: { on: true, everyMin: 20, lottoUrl: DEFAULT_URLS.lotto, seUrl: DEFAULT_URLS.se },
}

const DEFAULT_STATE = { config: DEFAULT_CONFIG, extraLotto: [], extraSE: [], updateLog: null }

function load() {
  try {
    const raw = localStorage.getItem(KEY)
    if (!raw) return DEFAULT_STATE
    const s = JSON.parse(raw)
    const config = { ...DEFAULT_CONFIG, ...s.config, autoUpdate: { ...DEFAULT_CONFIG.autoUpdate, ...(s.config?.autoUpdate || {}) } }
    // keep any scene added in a newer version, next to the one it follows in the default order
    DEFAULT_CONFIG.scenes.forEach((sc, i) => {
      if (config.scenes.some((x) => x.id === sc.id)) return
      const prev = DEFAULT_CONFIG.scenes.slice(0, i).reverse().find((p) => config.scenes.some((x) => x.id === p.id))
      const at = prev ? config.scenes.findIndex((x) => x.id === prev.id) + 1 : 0
      config.scenes.splice(at, 0, { ...sc })
    })
    // the first time: take the automatic data settings of a "Calcio a 5" screen that already uses them
    if (!s.config?.club) {
      const old = Object.values(s.config?.custom || {}).find((c) => c?.template === 'calcio' && c.feed?.on)
      if (old) config.club = { ...DEFAULT_CONFIG.club, feed: { ...DEFAULT_CONFIG.club.feed, ...old.feed }, kicker: old.kicker || DEFAULT_CONFIG.club.kicker }
    }
    config.club = { ...DEFAULT_CONFIG.club, ...config.club, feed: { ...DEFAULT_CONFIG.club.feed, ...(config.club?.feed || {}) } }
    config.custom = config.custom || {}
    // drop list entries whose custom screen no longer exists
    config.scenes = config.scenes.filter((x) => !x.custom || config.custom[x.id])
    return { ...DEFAULT_STATE, ...s, config }
  } catch {
    return DEFAULT_STATE
  }
}

let state = load()
const listeners = new Set()
let channel = null
try { channel = new BroadcastChannel('vetrina-lotto') } catch { /* not available */ }

function emit() { listeners.forEach((l) => l()) }
function persist() {
  try { localStorage.setItem(KEY, JSON.stringify(state)) } catch { /* storage full or blocked */ }
  try { channel?.postMessage('sync') } catch { /* ignore */ }
}

const reload = () => { state = load(); emit() }
const commandListeners = new Set()
channel && (channel.onmessage = (e) => {
  if (e.data && typeof e.data === 'object') commandListeners.forEach((f) => f(e.data))
  else reload()
})
/** Commands between windows, e.g. { type: 'show', id } from the configuration to the display */
export function sendCommand(cmd) {
  commandListeners.forEach((f) => f(cmd))
  try { channel?.postMessage(cmd) } catch { /* ignore */ }
}
export function onCommand(f) { commandListeners.add(f); return () => commandListeners.delete(f) }
try { window.addEventListener('storage', (e) => e.key === KEY && reload()) } catch { /* ignore */ }

export function setState(fn) {
  state = { ...state, ...fn(state) }
  persist(); emit()
}
export const getState = () => state
export const setConfig = (patch) => setState((s) => ({ config: { ...s.config, ...(typeof patch === 'function' ? patch(s.config) : patch) } }))

export function useStore() {
  return useSyncExternalStore((l) => { listeners.add(l); return () => listeners.delete(l) }, () => state)
}

export function useDraws() {
  const s = useStore()
  return useMemo(() => ({ lotto: mergeLotto(s.extraLotto), se: mergeSE(s.extraSE) }), [s.extraLotto, s.extraSE])
}

export function addLottoDraws(draws) {
  setState((s) => {
    const m = new Map(s.extraLotto.map((d) => [d.date, d]))
    draws.forEach((d) => m.set(d.date, d))
    return { extraLotto: [...m.values()].sort((a, b) => (a.date < b.date ? -1 : 1)) }
  })
}
export function addSEDraws(draws) {
  setState((s) => {
    const m = new Map(s.extraSE.map((d) => [d.date, d]))
    draws.forEach((d) => m.set(d.date, d))
    return { extraSE: [...m.values()].sort((a, b) => (a.date < b.date ? -1 : 1)) }
  })
}
export const removeLotto = (date) => setState((s) => ({ extraLotto: s.extraLotto.filter((d) => d.date !== date) }))
export const removeSE = (date) => setState((s) => ({ extraSE: s.extraSE.filter((d) => d.date !== date) }))

/* ---- custom screens ---- */
const uid = () => 'c_' + Math.random().toString(36).slice(2, 9) + Date.now().toString(36).slice(-3)
export function addCustom(data, dur = 14) {
  const id = uid()
  setState((s) => ({ config: { ...s.config, custom: { ...s.config.custom, [id]: data }, scenes: [{ id, custom: true, on: true, dur }, ...s.config.scenes] } }))
  return id
}
export function updateCustom(id, patch) {
  setState((s) => ({ config: { ...s.config, custom: { ...s.config.custom, [id]: { ...s.config.custom[id], ...patch } } } }))
}
export function removeCustom(id) {
  const img = state.config.custom[id]?.imageId
  setState((s) => {
    const custom = { ...s.config.custom }; delete custom[id]
    return { config: { ...s.config, custom, scenes: s.config.scenes.filter((x) => x.id !== id) } }
  })
  if (img && !Object.values(state.config.custom).some((c) => c.imageId === img)) deleteImage(img)
}
export function duplicateCustom(id) {
  const src = state.config.custom[id]
  const entry = state.config.scenes.find((x) => x.id === id)
  return addCustom({ ...src, name: `${src.name || src.title || 'Schermata'} (copia)` }, entry?.dur)
}

export async function exportBackup() {
  let images = {}
  try { images = await allImages() } catch { /* no images */ }
  return JSON.stringify({ ...state, images }, null, 1)
}
export async function importBackup(text) {
  const s = JSON.parse(text)
  if (!s.config) throw new Error('File non valido')
  const { images, ...rest } = s
  for (const [k, v] of Object.entries(images || {})) await putImage(k, v)
  state = { ...DEFAULT_STATE, ...rest }
  persist(); state = load(); emit()
}
export function resetAll() { state = DEFAULT_STATE; persist(); emit() }
