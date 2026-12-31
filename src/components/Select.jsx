import { Children, useState } from 'react'
import Sheet from './Sheet'

// Pengganti <select> bawaan; API sama (value, onChange(e), <option>).
export default function Select({ value, onChange, children, className = 'input', disabled, title = 'Pilih' }) {
  const [open, setOpen] = useState(false)
  const [q, setQ] = useState('')
  const options = Children.toArray(children).map((o) => ({ value: String(o.props.value), label: [o.props.children].flat().join('') }))
  const current = options.find((o) => o.value === String(value))
  const close = () => { setOpen(false); setQ('') }
  return (
    <>
      <button type="button" disabled={disabled} onClick={() => setOpen(true)} className={`${className} flex justify-between gap-2 text-left disabled:opacity-50`}>
        <span className="truncate">{current?.label ?? title}</span><span aria-hidden>▾</span>
      </button>
      {open && (
        <Sheet title={title} onClose={close}>
          {options.length > 6 && <input autoFocus className="input mb-2" placeholder="Cari..." value={q} onChange={(e) => setQ(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && e.preventDefault()} />}
          {options.filter((o) => o.label.toLowerCase().includes(q.toLowerCase())).map((o) => (
            <button type="button" key={o.value} onClick={() => { onChange({ target: { value: o.value } }); close() }}
              className={`block w-full text-left text-sm rounded-xl px-3 py-3 ${o.value === String(value) ? 'bg-brand-600 text-white' : 'hover:bg-brand-50'}`}>{o.label}</button>
          ))}
        </Sheet>
      )}
    </>
  )
}
