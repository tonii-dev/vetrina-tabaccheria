import { useEffect, useState } from 'react'
import Display from './Display.jsx'
import Config from './Config.jsx'

const route = () => (location.hash.replace('#', '') === 'config' ? 'config' : 'vetrina')

export default function App() {
  const [r, setR] = useState(route)
  const [ready, setReady] = useState(false)
  useEffect(() => {
    const f = () => setR(route())
    window.addEventListener('hashchange', f)
    // ball textures are drawn on canvas: wait for the display font first
    Promise.race([
      Promise.all([document.fonts.load('800 100px "Archivo Variable"'), document.fonts.load('400 16px "Inter Tight Variable"')]),
      new Promise((res) => setTimeout(res, 1500)),
    ]).finally(() => setReady(true))
    return () => window.removeEventListener('hashchange', f)
  }, [])
  if (!ready) return <div className="h-full grid place-items-center text-white/50">Caricamento…</div>
  return r === 'config' ? <Config /> : <Display />
}
