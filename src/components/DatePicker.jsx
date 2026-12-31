import { useState } from 'react'
import Sheet from './Sheet'
import { ymd } from '../lib/date'

export default function DatePicker({ label, value, onChange }) {
  const [open, setOpen] = useState(false)
  const [month, setMonth] = useState(value)
  const [y, m] = month.split('-').map(Number)
  const blanks = new Date(y, m - 1, 1).getDay()
  const days = new Date(y, m, 0).getDate()
  const move = (n) => setMonth(ymd(new Date(y, m - 1 + n, 1)))
  const fmt = (s, o) => new Date(`${s}T00:00`).toLocaleDateString('id-ID', o)
  return (
    <div>
      <span className="label">{label}</span>
      <button type="button" className="input text-left" onClick={() => { setMonth(value); setOpen(true) }}>{fmt(value, { dateStyle: 'long' })}</button>
      {open && (
        <Sheet title={label} onClose={() => setOpen(false)}>
          <div className="flex justify-between items-center mb-2">
            <button type="button" className="btn-secondary" onClick={() => move(-1)} aria-label="Bulan sebelumnya">‹</button>
            <b>{fmt(month, { month: 'long', year: 'numeric' })}</b>
            <button type="button" className="btn-secondary" onClick={() => move(1)} aria-label="Bulan berikutnya">›</button>
          </div>
          <div className="grid grid-cols-7 gap-1 text-center text-sm">
            {['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'].map((d) => <span key={d} className="text-xs text-black/50">{d}</span>)}
            {Array.from({ length: blanks }, (_, i) => <span key={`b${i}`} />)}
            {Array.from({ length: days }, (_, i) => {
              const d = ymd(new Date(y, m - 1, i + 1))
              return <button type="button" key={d} onClick={() => { onChange(d); setOpen(false) }} className={`h-10 rounded-xl ${d === value ? 'bg-brand-600 text-white' : 'hover:bg-brand-50'}`}>{i + 1}</button>
            })}
          </div>
        </Sheet>
      )}
    </div>
  )
}
