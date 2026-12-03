import * as THREE from 'three'
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js'

export const BALL_COLORS = {
  lotto: { base: '#e0302a', band: '#ffffff', ink: '#16100f' },
  se:    { base: '#0f9d6b', band: '#ffffff', ink: '#08261b' },
  jolly: { base: '#6d4aff', band: '#ffffff', ink: '#1b1140' },
  ss:    { base: '#f4b400', band: '#fff8e6', ink: '#3b2500' },
  ivory: { base: '#f3eee6', band: '#e0302a', ink: '#ffffff' },
  oro:   { base: '#d9a21b', band: '#fff3cf', ink: '#3b2500' },
}

const cache = new Map()

/** Equirectangular texture: coloured ball with a white disc carrying the number, front (u=.25) and back (u=.75). */
export function ballTexture(n, kind = 'lotto') {
  const key = `${n}-${kind}`
  if (cache.has(key)) return cache.get(key)
  const c = BALL_COLORS[kind] || BALL_COLORS.lotto
  const W = 1024, H = 512
  const cv = document.createElement('canvas')
  cv.width = W; cv.height = H
  const g = cv.getContext('2d')
  g.fillStyle = c.base
  g.fillRect(0, 0, W, H)
  // subtle equator stripes for a "machine ball" look
  g.fillStyle = 'rgba(255,255,255,0.10)'
  g.fillRect(0, H * 0.47, W, H * 0.06)
  for (const cx of [W * 0.25, W * 0.75]) {
    g.beginPath()
    g.fillStyle = c.band
    g.ellipse(cx, H / 2, 118, 150, 0, 0, Math.PI * 2)
    g.fill()
    g.fillStyle = c.ink
    g.font = `800 ${String(n).length > 1 ? 150 : 170}px "Archivo Variable", "Archivo", system-ui, sans-serif`
    g.textAlign = 'center'
    g.textBaseline = 'middle'
    g.fillText(String(n), cx, H / 2 + 8)
    if (n === 6 || n === 9) g.fillRect(cx - 34, H / 2 + 82, 68, 10)
  }
  const tex = new THREE.CanvasTexture(cv)
  tex.colorSpace = THREE.SRGBColorSpace
  tex.anisotropy = 8
  cache.set(key, tex)
  return tex
}

export function makeBallMaterial(n, kind) {
  return new THREE.MeshPhysicalMaterial({
    map: ballTexture(n, kind),
    roughness: 0.18,
    metalness: 0.0,
    clearcoat: 1,
    clearcoatRoughness: 0.06,
    sheen: 0.2,
  })
}

const envs = new WeakMap()
export function getEnv(renderer) {
  if (envs.has(renderer)) return envs.get(renderer)
  const pm = new THREE.PMREMGenerator(renderer)
  const t = pm.fromScene(new RoomEnvironment(), 0.04).texture
  pm.dispose()
  envs.set(renderer, t)
  return t
}
