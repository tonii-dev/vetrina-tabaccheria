import { WHEELS } from './constants.js'
import { SEED } from './data.js'

/**
 * Lotto statistics per wheel.
 * rit[n]   = draws since n last came out on that wheel (0 = out in the last draw)
 * max[n]   = longest absence on record (full archive since 1939, kept up to date)
 * freq[n]  = times out in the last `win` draws
 */
export function lottoStats(draws, win = 100) {
  const out = {}
  const len = draws.length
  for (const w of WHEELS) {
    const base = SEED.lottoBase[w]
    const max = SEED.lottoMax[w].slice()
    const last = new Array(91).fill(-1)
    const freq = new Array(91).fill(0)
    let k = 0 // index among draws where this wheel exists
    const idx = []
    draws.forEach((d, i) => {
      const nums = d.w[w]
      if (!nums) return
      for (const n of nums) {
        const gap = last[n] >= 0 ? k - last[n] - 1 : base[n - 1] + k
        if (gap > max[n - 1]) max[n - 1] = gap
        last[n] = k
        if (i >= len - win) freq[n]++
      }
      idx.push(i)
      k++
    })
    const rit = new Array(91).fill(0)
    for (let n = 1; n <= 90; n++) {
      rit[n] = last[n] >= 0 ? k - 1 - last[n] : base[n - 1] + k
      if (rit[n] > max[n - 1]) max[n - 1] = rit[n]
    }
    // cadenze (last digit) delay
    const cad = new Array(10).fill(null)
    for (let back = 0; back < idx.length && cad.some((c) => c === null); back++) {
      const nums = draws[idx[idx.length - 1 - back]].w[w]
      for (const n of nums) if (cad[n % 10] === null) cad[n % 10] = back
    }
    out[w] = { rit, max: [0, ...max], freq, cad: cad.map((c) => c ?? idx.length) }
  }
  return out
}

export function topRitardatari(stats, count = 10) {
  const all = []
  for (const w of WHEELS) for (let n = 1; n <= 90; n++) all.push({ w, n, rit: stats[w].rit[n], max: stats[w].max[n] })
  return all.sort((a, b) => b.rit - a.rit).slice(0, count)
}

export function topFrequenti(stats, count = 10) {
  const all = []
  for (const w of WHEELS) for (let n = 1; n <= 90; n++) all.push({ w, n, freq: stats[w].freq[n] })
  return all.sort((a, b) => b.freq - a.freq || a.n - b.n).slice(0, count)
}

/** Sum of frequencies of each number across all wheels */
export function heat(stats) {
  const h = new Array(91).fill(0)
  for (const w of WHEELS) for (let n = 1; n <= 90; n++) h[n] += stats[w].freq[n]
  return h
}

/** 10eLotto serale: first two numbers of each of the 10 wheels (Nazionale excluded);
 * duplicates are replaced by the 3rd, then 4th, then 5th numbers starting from Bari. */
export function diecieLotto(draw) {
  const wheels = WHEELS.filter((w) => w !== 'RN')
  const set = []
  const pushAll = (pos) => {
    for (const w of wheels) {
      const n = draw.w[w]?.[pos]
      if (n && !set.includes(n) && set.length < 20) set.push(n)
    }
  }
  for (const w of wheels) for (const pos of [0, 1]) {
    const n = draw.w[w]?.[pos]
    if (n && !set.includes(n)) set.push(n)
  }
  for (const pos of [2, 3, 4]) if (set.length < 20) pushAll(pos)
  const oro = draw.w.BA?.[0]
  const doppio = draw.w.BA?.slice(0, 2)
  return { nums: set.slice(0, 20).sort((a, b) => a - b), oro, doppio }
}

export function seStats(draws, win = 0) {
  const len = draws.length
  const from = win ? Math.max(0, len - win) : 0
  const last = new Array(91).fill(-1), lastJ = new Array(91).fill(-1), lastS = new Array(91).fill(-1)
  const freq = new Array(91).fill(0)
  const max = [0, ...SEED.seMax]
  draws.forEach((d, i) => {
    for (const n of d.nums) {
      if (last[n] >= 0 && i - last[n] - 1 > max[n]) max[n] = i - last[n] - 1
      last[n] = i
      if (i >= from) freq[n]++
    }
    lastJ[d.jolly] = i
    lastS[d.ss] = i
  })
  const rit = last.map((l) => (l >= 0 ? len - 1 - l : len))
  const ritJ = lastJ.map((l) => (l >= 0 ? len - 1 - l : len))
  const ritS = lastS.map((l) => (l >= 0 ? len - 1 - l : len))
  for (let n = 1; n <= 90; n++) if (rit[n] > max[n]) max[n] = rit[n]
  const rank = (arr, c, desc = true) =>
    Array.from({ length: 90 }, (_, i) => ({ n: i + 1, v: arr[i + 1] }))
      .sort((a, b) => (desc ? b.v - a.v : a.v - b.v) || a.n - b.n)
      .slice(0, c)
  return {
    rit, max, freq, ritJ, ritS,
    topRit: rank(rit, 8),
    topFreq: rank(freq, 8),
    topRitJ: rank(ritJ, 3),
    topRitS: rank(ritS, 3),
    count: len - from,
  }
}

/** Deterministic "number of the day" */
export function numeroDelGiorno(date = new Date()) {
  const m = date.getMonth() + 1, d = date.getDate()
  if (m === 12 && d >= 24 && d <= 26) return 25
  let h = date.getFullYear() * 372 + m * 31 + d
  h = ((h * 2654435761) >>> 0) % 90
  return h + 1
}
