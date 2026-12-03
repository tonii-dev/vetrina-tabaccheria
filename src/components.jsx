import { motion } from 'framer-motion'
import { useEffect, useState } from 'react'

export function Ball({ n, kind = '', size = 64, delay = 0, className = '', pop = true }) {
  const style = { width: size, height: size, fontSize: size * 0.4 }
  if (!pop) return <span className={`ball ${kind} ${className}`} style={style}>{n}</span>
  return (
    <motion.span
      className={`ball ${kind} ${className}`}
      style={style}
      initial={{ scale: 0, rotate: -120, opacity: 0 }}
      animate={{ scale: 1, rotate: 0, opacity: 1 }}
      transition={{ type: 'spring', stiffness: 260, damping: 16, delay }}
    >
      {n}
    </motion.span>
  )
}

export const fade = (delay = 0, y = 24) => ({
  initial: { opacity: 0, y },
  animate: { opacity: 1, y: 0 },
  transition: { duration: 0.7, ease: [0.2, 0.8, 0.2, 1], delay },
})

/** Number that counts up to `value` */
export function CountUp({ value, duration = 2.2, format = (v) => v }) {
  const [v, setV] = useState(0)
  useEffect(() => {
    let raf
    const t0 = performance.now()
    const tick = () => {
      const p = Math.min((performance.now() - t0) / (duration * 1000), 1)
      const e = 1 - Math.pow(1 - p, 4)
      setV(Math.round(value * e))
      if (p < 1) raf = requestAnimationFrame(tick)
    }
    tick()
    return () => cancelAnimationFrame(raf)
  }, [value, duration])
  return <>{format(v)}</>
}

export function SceneTitle({ kicker, title, right }) {
  return (
    <div className="flex items-end justify-between gap-10 mb-6">
      <div>
        {kicker && <motion.div {...fade(0)} className="text-[24px] text-white/60 font-medium mb-1">{kicker}</motion.div>}
        <motion.h1 {...fade(0.08)} className="font-cond font-extrabold text-[68px] leading-[0.95] tracking-tight">{title}</motion.h1>
      </div>
      {right && <motion.div {...fade(0.2)}>{right}</motion.div>}
    </div>
  )
}

/** Horizontal bar: current delay against the all-time record */
export function DelayBar({ value, record, color = '#ff4a3d', delay = 0, height = 14 }) {
  const pct = record ? Math.min(100, (value / record) * 100) : 0
  return (
    <div className="relative w-full rounded-full bg-white/8" style={{ height }}>
      <motion.div
        className="absolute inset-y-0 left-0 rounded-full"
        style={{ background: `linear-gradient(90deg, ${color}55, ${color})`, boxShadow: `0 0 18px ${color}66` }}
        initial={{ width: 0 }}
        animate={{ width: `${pct}%` }}
        transition={{ duration: 1.4, ease: [0.2, 0.8, 0.2, 1], delay }}
      />
    </div>
  )
}
