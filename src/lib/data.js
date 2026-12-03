import seed from '../data/seed.js'
import { WHEELS } from './constants.js'

const toIso = (s) => `${s.slice(0, 4)}-${s.slice(4, 6)}-${s.slice(6, 8)}`
const two = (s, i) => +s.slice(i, i + 2)

function decodeLotto(str) {
  return str.split(',').map((s) => {
    const w = {}
    WHEELS.forEach((k, wi) => {
      const nums = []
      for (let j = 0; j < 5; j++) nums.push(two(s, 8 + wi * 10 + j * 2))
      if (nums[0]) w[k] = nums
    })
    return { date: toIso(s), w }
  })
}

function decodeSE(str) {
  return str.split(',').map((s) => {
    const nums = []
    for (let j = 0; j < 6; j++) nums.push(two(s, 11 + j * 2))
    return { date: toIso(s), n: +s.slice(8, 11), nums, jolly: two(s, 23), ss: two(s, 25) }
  })
}

export const SEED = {
  lotto: decodeLotto(seed.lotto),
  se: decodeSE(seed.se),
  lottoBase: seed.lottoBase,
  lottoMax: seed.lottoMax,
  seMax: seed.seMax,
  seedDate: seed.seedDate,
  jackpot: seed.jackpot,
}
export const LOTTO_START = SEED.lotto[0].date

/** Merge seed draws with draws added later (manual or downloaded). Later entries win on equal dates. */
export function mergeLotto(extra) {
  const map = new Map(SEED.lotto.map((d) => [d.date, d]))
  for (const d of extra || []) if (d.date >= LOTTO_START) map.set(d.date, d)
  return [...map.values()].sort((a, b) => (a.date < b.date ? -1 : 1))
}
export function mergeSE(extra) {
  const map = new Map(SEED.se.map((d) => [d.date, d]))
  for (const d of extra || []) map.set(d.date, d)
  return [...map.values()].sort((a, b) => (a.date < b.date ? -1 : 1))
}

/** Parse the community archive text (YYYY/MM/DD \t RUOTA \t n1..n5). Returns draws newer than `after`. */
export function parseLottoArchive(text, after) {
  const by = new Map()
  for (const line of text.split(/\r?\n/)) {
    const p = line.trim().split(/\s+/)
    if (p.length < 7) continue
    const date = p[0].replace(/\//g, '-')
    if (date <= after) continue
    const code = p[1].toUpperCase()
    if (!WHEELS.includes(code)) continue
    if (!by.has(date)) by.set(date, { date, w: {} })
    by.get(date).w[code] = p.slice(2, 7).map(Number)
  }
  return [...by.values()].filter((d) => Object.keys(d.w).length >= 10)
}

export function parseSEArchive(json, after) {
  const list = Array.isArray(json) ? json : json.estrazioni || []
  return list
    .filter((e) => e.data > after && Array.isArray(e.numeri) && e.numeri.length === 6)
    .map((e) => ({ date: e.data, n: e.concorso, nums: e.numeri.map(Number), jolly: +e.jolly, ss: +e.superstar }))
}
