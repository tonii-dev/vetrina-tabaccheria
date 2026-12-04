import { useEffect, useRef } from 'react'
import * as THREE from 'three'
import { makeBallMaterial, ballTexture, footballTexture, getEnv } from './ballTexture.js'

const MOODS = {
  lotto: { kinds: ['lotto', 'lotto', 'ivory', 'lotto', 'oro'], a: '#ff4a3d', b: '#ffb347' },
  se:    { kinds: ['se', 'se', 'ivory', 'jolly', 'ss'], a: '#18d48f', b: '#ffd34d' },
  gold:  { kinds: ['oro', 'ss', 'lotto', 'ivory', 'se'], a: '#ffc93c', b: '#ff6a3d' },
  // Polisportiva: footballs among black and gold orbs (the colours of the club)
  calcio: { a: '#e6c36a', b: '#3fd08a' },
}

/** Floating glossy lottery balls behind every scene. `pulse` changes => the balls rush toward the viewer. */
export default function Background({ mood = 'lotto', pulse = 0, quality = 'alta', orb = null }) {
  const ref = useRef(null)
  const api = useRef({})

  useEffect(() => {
    if (quality === 'bassa') return
    const el = ref.current
    const renderer = new THREE.WebGLRenderer({ antialias: quality === 'alta', alpha: true, powerPreference: 'high-performance' })
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, quality === 'alta' ? 1.5 : 1))
    renderer.toneMapping = THREE.ACESFilmicToneMapping
    renderer.toneMappingExposure = 1.05
    el.appendChild(renderer.domElement)

    const scene = new THREE.Scene()
    scene.environment = getEnv(renderer)
    scene.fog = new THREE.Fog(0x07060c, 16, 46)
    const camera = new THREE.PerspectiveCamera(42, 1, 0.1, 100)
    camera.position.set(0, 0, 10)

    const keyA = new THREE.PointLight(0xff4a3d, 60, 40, 1.6); keyA.position.set(-9, 6, 4)
    const keyB = new THREE.PointLight(0xffb347, 45, 40, 1.6); keyB.position.set(10, -5, 2)
    scene.add(keyA, keyB, new THREE.AmbientLight(0xffffff, 0.25))

    const count = quality === 'alta' ? 36 : 20
    const geo = new THREE.SphereGeometry(1, 48, 32)
    const balls = []
    for (let i = 0; i < count; i++) {
      const n = 1 + ((i * 37 + 11) % 90)
      const mesh = new THREE.Mesh(geo, makeBallMaterial(n, MOODS.lotto.kinds[i % 5]))
      const s = 0.5 + Math.random() * 0.6
      mesh.scale.setScalar(s)
      mesh.position.set((Math.random() - 0.5) * 34, (Math.random() - 0.5) * 20, -14 - Math.random() * 28)
      mesh.rotation.set(Math.random() * 6, Math.random() * 6, 0)
      mesh.userData = {
        n, v: new THREE.Vector3((Math.random() - 0.5) * 0.25, 0.15 + Math.random() * 0.25, 0),
        spin: new THREE.Vector3((Math.random() - 0.5) * 0.6, (Math.random() - 0.5) * 0.8, 0),
      }
      scene.add(mesh)
      balls.push(mesh)
    }

    const resize = () => {
      const w = el.clientWidth, h = el.clientHeight
      renderer.setSize(w, h, false)
      renderer.domElement.style.width = '100%'
      renderer.domElement.style.height = '100%'
      camera.aspect = w / h
      camera.updateProjectionMatrix()
    }
    const ro = new ResizeObserver(resize)
    ro.observe(el); resize()

    let rush = 0
    const colA = new THREE.Color(MOODS.lotto.a), colB = new THREE.Color(MOODS.lotto.b)
    api.current = {
      setMood(m, orbColors) {
        if (m === 'custom' && orbColors) {
          // promotions: plain glossy orbs in the theme colours, no lottery numbers
          colA.set(orbColors[0]); colB.set(orbColors[1])
          balls.forEach((b, i) => { b.material.map = null; b.material.color.set(orbColors[i % 2]).multiplyScalar(i % 3 === 0 ? 0.75 : 0.5); b.material.needsUpdate = true })
          return
        }
        if (m === 'calcio') {
          colA.set(MOODS.calcio.a); colB.set(MOODS.calcio.b)
          balls.forEach((b, i) => {
            const k = i % 4
            b.material.map = k < 2 ? footballTexture() : null
            b.material.color.set(k < 2 ? '#ffffff' : k === 2 ? '#c99a2e' : '#1a1720')
            b.material.needsUpdate = true
          })
          return
        }
        const md = MOODS[m] || MOODS.lotto
        colA.set(md.a); colB.set(md.b)
        balls.forEach((b, i) => { b.material.map = ballTexture(b.userData.n, md.kinds[i % 5]); b.material.color.set('#ffffff'); b.material.needsUpdate = true })
      },
      pulse() { rush = 1 },
    }

    const clock = new THREE.Clock()
    let raf
    const loop = () => {
      raf = requestAnimationFrame(loop)
      if (document.hidden) return
      const dt = Math.min(clock.getDelta(), 0.05)
      const t = clock.elapsedTime
      rush *= Math.pow(0.25, dt)
      keyA.color.lerp(colA, dt * 1.5)
      keyB.color.lerp(colB, dt * 1.5)
      for (const b of balls) {
        const u = b.userData
        b.position.x += u.v.x * dt
        b.position.y += u.v.y * dt + Math.sin(t * 0.6 + u.n) * 0.002
        b.position.z += rush * 30 * dt
        b.rotation.x += u.spin.x * dt * (1 + rush * 6)
        b.rotation.y += u.spin.y * dt * (1 + rush * 6)
        if (b.position.y > 13) b.position.y = -13
        if (b.position.x > 19) b.position.x = -19
        if (b.position.x < -19) b.position.x = 19
        if (b.position.z > -8) { b.position.z = -42; b.position.x = (Math.random() - 0.5) * 34 }
      }
      camera.position.x = Math.sin(t * 0.07) * 0.8
      camera.position.y = Math.cos(t * 0.05) * 0.5
      camera.lookAt(0, 0, -10)
      renderer.render(scene, camera)
    }
    loop()

    return () => {
      cancelAnimationFrame(raf)
      ro.disconnect()
      balls.forEach((b) => b.material.dispose())
      geo.dispose()
      renderer.dispose()
      el.removeChild(renderer.domElement)
      api.current = {}
    }
  }, [quality])

  useEffect(() => { api.current.setMood?.(mood, orb) }, [mood, quality, orb?.[0], orb?.[1]])
  useEffect(() => { if (pulse) api.current.pulse?.() }, [pulse])

  return <div ref={ref} className="fixed inset-0 pointer-events-none" aria-hidden />
}
