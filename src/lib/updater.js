import { unzipSync, strFromU8 } from 'fflate'
import { getState, setState, addLottoDraws, addSEDraws } from './store.js'
import { parseLottoArchive, parseSEArchive, mergeLotto, mergeSE } from './data.js'
import { lastExpectedDraw } from './dates.js'

async function fetchLotto(url, after) {
  const res = await fetch(url, { cache: 'no-store' })
  if (!res.ok) throw new Error(`Lotto: HTTP ${res.status}`)
  let text
  if (url.toLowerCase().endsWith('.zip')) {
    const files = unzipSync(new Uint8Array(await res.arrayBuffer()))
    const name = Object.keys(files).find((f) => f.endsWith('.txt')) || Object.keys(files)[0]
    text = strFromU8(files[name])
  } else text = await res.text()
  return parseLottoArchive(text, after)
}

async function fetchSE(url, after) {
  const res = await fetch(url, { cache: 'no-store' })
  if (!res.ok) throw new Error(`SuperEnalotto: HTTP ${res.status}`)
  return parseSEArchive(await res.json(), after)
}

/** Download new draws. Returns a short Italian message. */
export async function updateNow() {
  const { config, extraLotto, extraSE } = getState()
  const lastL = mergeLotto(extraLotto).at(-1).date
  const lastS = mergeSE(extraSE).at(-1).date
  const msgs = []
  let ok = true
  try {
    const l = await fetchLotto(config.autoUpdate.lottoUrl, lastL)
    if (l.length) addLottoDraws(l)
    msgs.push(l.length ? `Lotto: ${l.length} nuove estrazioni` : 'Lotto: già aggiornato')
  } catch (e) { ok = false; msgs.push(`Lotto non raggiungibile (${e.message})`) }
  try {
    const s = await fetchSE(config.autoUpdate.seUrl, lastS)
    if (s.length) addSEDraws(s)
    msgs.push(s.length ? `SuperEnalotto: ${s.length} nuovi concorsi` : 'SuperEnalotto: già aggiornato')
  } catch (e) { ok = false; msgs.push(`SuperEnalotto non raggiungibile (${e.message})`) }
  const log = { at: new Date().toISOString(), ok, msg: msgs.join(' · ') }
  setState(() => ({ updateLog: log }))
  return log
}

/** Background loop: checks only when a draw is missing. */
export function startAutoUpdate() {
  let stopped = false
  let timer
  const tick = async () => {
    if (stopped) return
    const { config, extraLotto, extraSE } = getState()
    if (config.autoUpdate.on) {
      const expected = lastExpectedDraw()
      const lastL = mergeLotto(extraLotto).at(-1).date
      const lastS = mergeSE(extraSE).at(-1).date
      if (expected && (lastL < expected || lastS < expected)) await updateNow().catch(() => {})
    }
    timer = setTimeout(tick, Math.max(5, config.autoUpdate.everyMin) * 60000)
  }
  timer = setTimeout(tick, 4000)
  return () => { stopped = true; clearTimeout(timer) }
}
