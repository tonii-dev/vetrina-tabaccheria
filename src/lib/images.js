// Images for custom screens live in IndexedDB (localStorage is too small for photos).
import { useEffect, useState } from 'react'

const DB = 'vetrina-lotto-img', STORE = 'images'
let dbp = null
function db() {
  if (!dbp) {
    dbp = new Promise((res, rej) => {
      const r = indexedDB.open(DB, 1)
      r.onupgradeneeded = () => r.result.createObjectStore(STORE)
      r.onsuccess = () => res(r.result)
      r.onerror = () => rej(r.error)
    })
  }
  return dbp
}
async function tx(mode, fn) {
  const d = await db()
  return new Promise((res, rej) => {
    const t = d.transaction(STORE, mode)
    const req = fn(t.objectStore(STORE))
    t.oncomplete = () => res(req?.result)
    t.onerror = () => rej(t.error)
  })
}

const mem = new Map()
const subs = new Set()
let bc = null
try { bc = new BroadcastChannel('vetrina-lotto-img'); bc.onmessage = (e) => { mem.delete(e.data); subs.forEach((f) => f(e.data)) } } catch { /* ignore */ }

export async function getImage(id) {
  if (!id) return null
  if (mem.has(id)) return mem.get(id)
  try { const v = await tx('readonly', (s) => s.get(id)); if (v) mem.set(id, v); return v || null } catch { return null }
}
export async function putImage(id, dataUrl) {
  mem.set(id, dataUrl)
  await tx('readwrite', (s) => s.put(dataUrl, id))
  subs.forEach((f) => f(id)); try { bc?.postMessage(id) } catch { /* ignore */ }
}
export async function deleteImage(id) {
  mem.delete(id)
  try { await tx('readwrite', (s) => s.delete(id)) } catch { /* ignore */ }
}
export async function allImages() {
  const d = await db()
  return new Promise((res) => {
    const out = {}
    const c = d.transaction(STORE).objectStore(STORE).openCursor()
    c.onsuccess = () => { const cur = c.result; if (cur) { out[cur.key] = cur.value; cur.continue() } else res(out) }
    c.onerror = () => res(out)
  })
}

export function useImage(id) {
  const [src, setSrc] = useState(() => (id ? mem.get(id) || null : null))
  useEffect(() => {
    let alive = true
    const load = () => getImage(id).then((v) => alive && setSrc(v))
    load()
    const f = (changed) => changed === id && load()
    subs.add(f)
    return () => { alive = false; subs.delete(f) }
  }, [id])
  return src
}

/** Shrink a photo to max 1600px and re-encode as WebP (keeps transparency of cut-out product photos). */
export function compressImage(file, max = 1600) {
  return new Promise((res, rej) => {
    const url = URL.createObjectURL(file)
    const img = new Image()
    img.onload = () => {
      const k = Math.min(1, max / Math.max(img.width, img.height))
      const c = document.createElement('canvas')
      c.width = Math.round(img.width * k); c.height = Math.round(img.height * k)
      c.getContext('2d').drawImage(img, 0, 0, c.width, c.height)
      URL.revokeObjectURL(url)
      let out = c.toDataURL('image/webp', 0.86)
      if (!out.startsWith('data:image/webp')) out = c.toDataURL('image/png')
      res(out)
    }
    img.onerror = () => { URL.revokeObjectURL(url); rej(new Error('Immagine non leggibile')) }
    img.src = url
  })
}
