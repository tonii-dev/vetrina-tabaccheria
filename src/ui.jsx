import { motion } from 'framer-motion'

/* ---------- shared bits ---------- */
export const Card = ({ title, desc, children, className = '' }) => (
  <section className={`bg-white rounded-3xl p-6 shadow-[0_1px_0_rgba(0,0,0,.04),0_10px_30px_-18px_rgba(40,20,10,.35)] ${className}`}>
    {title && <h2 className={`font-cond font-extrabold text-[28px] leading-tight ${desc ? '' : 'mb-4'}`}>{title}</h2>}
    {desc && <p className="text-[15px] text-black/60 mt-1 mb-4 max-w-[70ch]">{desc}</p>}
    {children}
  </section>
)
export const Field = ({ label, hint, children }) => (
  <label className="block">
    <span className="block text-[14px] font-semibold mb-1.5">{label}</span>
    {children}
    {hint && <span className="block text-[13px] text-black/55 mt-1">{hint}</span>}
  </label>
)
export const input = 'w-full rounded-xl border border-black/15 bg-[#fbf9f5] px-4 py-3 text-[16px] outline-none focus:border-[#e0302a] focus:ring-4 focus:ring-[#e0302a]/15'
export const btn = 'rounded-full px-5 py-3 text-[15px] font-semibold transition disabled:opacity-40'
export const btnDark = `${btn} bg-[#17131c] text-white hover:bg-black`
export const btnLight = `${btn} bg-black/5 hover:bg-black/10`

export function Toggle({ on, onChange, label }) {
  return (
    <button type="button" role="switch" aria-checked={on} onClick={() => onChange(!on)}
      className="inline-flex items-center gap-3 min-h-[44px]">
      <span className={`w-12 h-7 rounded-full relative transition ${on ? 'bg-[#0f9d6b]' : 'bg-black/20'}`}>
        <motion.span layout className="absolute top-1 w-5 h-5 rounded-full bg-white shadow" style={{ left: on ? 24 : 4 }} />
      </span>
      {label && <span className="text-[15px]">{label}</span>}
    </button>
  )
}

