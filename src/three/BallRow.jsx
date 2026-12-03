import { useEffect, useRef } from 'react'
import * as THREE from 'three'
import { makeBallMaterial, getEnv } from './ballTexture.js'

const bounce = (x) => {
  const n1 = 7.5625, d1 = 2.75
  if (x < 1 / d1) return n1 * x * x
  if (x < 2 / d1) return n1 * (x -= 1.5 / d1) * x + 0.75
  if (x < 2.5 / d1) return n1 * (x -= 2.25 / d1) * x + 0.9375
  return n1 * (x -= 2.625 / d1) * x + 0.984375
}
const easeOut = (x) => 1 - Math.pow(1 - x, 3)

/**
 * A row of real 3D balls that drop in one at a time and spin to show their number.
 * items: [{ n, kind }] ; ball centres sit at (i + .5) / items.length of the width, so HTML labels can line up.
 */
export default function BallRow({ items, delay = 0.25, step = 0.32, quality = 'alta', className = '' }) {
  const ref = useRef(null)
  const sig = items.map((i) => `${i.n}${i.kind}`).join('|')

  useEffect(() => {
    const el = ref.current
    if (!el) return
    const N = items.length
    let renderer
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true })
    } catch { return }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, quality === 'bassa' ? 1 : 2))
    renderer.toneMapping = THREE.ACESFilmicToneMapping
    el.appendChild(renderer.domElement)
    const scene = new THREE.Scene()
    scene.environment = getEnv(renderer)
    const cam = new THREE.OrthographicCamera(-N / 2, N / 2, 0.6, -0.6, 0.1, 20)
    cam.position.set(0, 0, 8)
    const l1 = new THREE.DirectionalLight(0xffffff, 1.6); l1.position.set(-2, 3, 4)
    const l2 = new THREE.PointLight(0xffd9a0, 6, 10); l2.position.set(2, -1, 3)
    scene.add(l1, l2, new THREE.AmbientLight(0xffffff, 0.35))

    const geo = new THREE.SphereGeometry(0.43, 64, 48)
    const shadowGeo = new THREE.CircleGeometry(0.36, 32)
    const shadowMat = new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.28 })
    const balls = items.map((it, i) => {
      const m = new THREE.Mesh(geo, makeBallMaterial(it.n, it.kind))
      m.position.set(-N / 2 + i + 0.5, 3, 0)
      const sh = new THREE.Mesh(shadowGeo, shadowMat.clone())
      sh.scale.set(1, 0.18, 1)
      sh.position.set(m.position.x, -0.5, -1)
      scene.add(m, sh)
      return { m, sh, spin: (Math.random() > 0.5 ? 1 : -1) * (4 + Math.random() * 2) * Math.PI }
    })

    const resize = () => {
      const w = el.clientWidth, h = el.clientHeight
      renderer.setSize(w, h, false)
      renderer.domElement.style.width = '100%'
      renderer.domElement.style.height = '100%'
      const half = (h / w) * N / 2
      cam.top = half; cam.bottom = -half
      cam.updateProjectionMatrix()
    }
    const ro = new ResizeObserver(resize)
    ro.observe(el); resize()

    const t0 = performance.now()
    let raf
    const loop = () => {
      raf = requestAnimationFrame(loop)
      const t = (performance.now() - t0) / 1000
      balls.forEach(({ m, sh, spin }, i) => {
        const p = Math.min(Math.max((t - delay - i * step) / 1.1, 0), 1)
        m.position.y = (1 - bounce(p)) * 2.4
        m.rotation.y = (1 - easeOut(Math.min(p * 1.15, 1))) * spin + (p >= 1 ? Math.sin(t * 1.3 + i) * 0.12 : 0)
        m.rotation.x = (1 - easeOut(p)) * 1.4 + (p >= 1 ? Math.cos(t * 1.1 + i) * 0.06 : 0)
        m.visible = t > delay + i * step - 0.05
        sh.material.opacity = 0.32 * bounce(p)
      })
      renderer.render(scene, cam)
    }
    loop()
    return () => {
      cancelAnimationFrame(raf)
      ro.disconnect()
      balls.forEach(({ m, sh }) => { m.material.dispose(); sh.material.dispose() })
      geo.dispose(); shadowGeo.dispose()
      renderer.dispose()
      renderer.forceContextLoss?.()
      el.removeChild(renderer.domElement)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sig, quality])

  return <div ref={ref} className={className} />
}
