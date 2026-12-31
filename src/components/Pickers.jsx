import { Children, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'

const BULAN = ['Januari','Februari','Maret','April','Mei','Juni','Juli','Agustus','September','Oktober','November','Desember']
const item = 'rounded-lg px-2 py-2 text-sm text-left hover:bg-brand-100 focus:outline-none focus:ring-2 focus:ring-brand-500/40'
const aktif = ' bg-brand-300 font-semibold'

// panel melayang di body supaya tidak terpotong tabel atau kartu
function Pop({ anchor, width, close, children }) {
  const ref = useRef(null)
  const [pos, setPos] = useState({ top: 0, left: 0, visibility: 'hidden' })
  useLayoutEffect(() => {
    const a = anchor.current.getBoundingClientRect()
    const w = Math.min(Math.max(width ?? a.width, 180), window.innerWidth - 16)
    const h = ref.current.offsetHeight
    const top = a.bottom + h + 8 > window.innerHeight && a.top > h + 8 ? a.top - h - 4 : a.bottom + 4
    setPos({ top, left: Math.max(8, Math.min(a.left, window.innerWidth - w - 8)), width: w })
    ref.current.style.visibility = 'visible'
    ;(ref.current.querySelector('input,[aria-selected="true"]') ?? ref.current.querySelector('button'))?.focus({ preventScroll: true })
  }, [])
  useEffect(() => {
    const luar = (e) => !ref.current.contains(e.target) && !anchor.current.contains(e.target) && close()
    const gulir = (e) => !ref.current.contains(e.target) && close()
    document.addEventListener('pointerdown', luar)
    window.addEventListener('scroll', gulir, true)
    return () => { document.removeEventListener('pointerdown', luar); window.removeEventListener('scroll', gulir, true) }
  }, [close])
  const tombol = (e) => {
    if (e.key === 'Escape' || e.key === 'Tab') { e.preventDefault(); close(); anchor.current.focus() }
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault()
      const b = [...ref.current.querySelectorAll('button:not(:disabled)')]
      const i = b.indexOf(document.activeElement) + (e.key === 'ArrowDown' ? 1 : -1)
      b[(i + b.length) % b.length]?.focus()
    }
  }
  return createPortal(
    <div ref={ref} style={pos} onKeyDown={tombol} className="card fixed z-[100] p-2">{children}</div>, document.body)
}

function Daftar({ options, value, pilih, cari }) {
  const [q, setQ] = useState('')
  const hasil = options.filter((o) => o.label.toLowerCase().includes(q.toLowerCase()))
  return (
    <>
      {cari && <input className="input mb-2" placeholder="Cari..." aria-label="Cari pilihan" value={q} onChange={(e) => setQ(e.target.value)} />}
      <div role="listbox" className="max-h-56 overflow-y-auto flex flex-col gap-0.5">
        {hasil.map((o) => (
          <button type="button" role="option" key={o.value} aria-selected={o.value === value}
            className={item + (o.value === value ? aktif : '')} onClick={() => pilih(o.value)}>{o.label}</button>
        ))}
        {!hasil.length && <p className="px-2 py-2 text-sm text-black/40">Tidak ditemukan.</p>}
      </div>
    </>
  )
}

// dipakai sama seperti <select>: <option> sebagai anak, onChange membaca e.target.value
export function Select({ value, onChange, children, className = 'input', disabled, size, ...rest }) {
  const [open, setOpen] = useState(false)
  const ref = useRef(null)
  const options = Children.toArray(children).filter(Boolean).map((c) => ({
    value: String(c.props.value ?? ''), label: [c.props.children].flat().join(''),
  }))
  const v = String(value ?? '')
  const pilih = (x) => { onChange({ target: { value: x } }); if (!size) { setOpen(false); ref.current.focus() } }
  if (size) return <div className="card p-2"><Daftar options={options} value={v} pilih={pilih} /></div>
  return (
    <>
      <button {...rest} ref={ref} type="button" disabled={disabled} aria-haspopup="listbox" aria-expanded={open}
        className={`${className} flex items-center justify-between gap-2 text-left disabled:opacity-50`} onClick={() => setOpen(!open)}>
        <span className="truncate">{(options.find((o) => o.value === v) ?? options[0])?.label}</span>
        <span aria-hidden="true">▾</span>
      </button>
      {open && !disabled && (
        <Pop anchor={ref} close={() => setOpen(false)}>
          <Daftar options={options} value={v} pilih={pilih} cari={options.length > 8} />
        </Pop>
      )}
    </>
  )
}

const iso = (y, m, d) => `${y}-${String(m + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`

const tampil = (t) => t.split('-').reverse().join('/')

// satu tombol untuk rentang: klik tanggal awal, lalu tanggal akhir. onChange(dari, sampai)
export function DateRange({ dari, sampai, onChange, className = 'input', clearable, placeholder = 'Pilih rentang tanggal', ...rest }) {
  const [mulai, setMulai] = useState('')
  const [sorot, setSorot] = useState('')
  const [open, setOpen] = useState(false)
  const [mode, setMode] = useState('hari')
  const [view, setView] = useState({ y: 2000, m: 0 })
  const ref = useRef(null)
  const now = new Date()
  const hariIni = iso(now.getFullYear(), now.getMonth(), now.getDate())
  const buka = () => {
    const [y, m] = (dari || hariIni).split('-').map(Number)
    setView({ y, m: m - 1 }); setMode('hari'); setMulai(''); setSorot(''); setOpen(!open)
  }
  const selesai = (a, b) => { onChange(a, b); setOpen(false); ref.current.focus() }
  const pilih = (t) => (mulai ? selesai(...[mulai, t].sort()) : setMulai(t))
  const [a, b] = mulai ? [mulai, sorot || mulai].sort() : [dari, sampai]
  const geser = (n) => { const d = new Date(view.y, view.m + n, 1); setView({ y: d.getFullYear(), m: d.getMonth() }) }
  const awal = Math.min(2020, view.y)
  const tahun = Array.from({ length: Math.max(now.getFullYear() + 5, view.y) - awal + 1 }, (_, i) => awal + i)
  const kosong = (new Date(view.y, view.m, 1).getDay() + 6) % 7
  const jumlah = new Date(view.y, view.m + 1, 0).getDate()
  return (
    <>
      <button {...rest} ref={ref} type="button" aria-haspopup="dialog" aria-expanded={open} onClick={buka}
        className={`${className} text-left whitespace-nowrap`}>
        {dari || sampai ? `${dari ? tampil(dari) : 'Awal'} - ${sampai ? tampil(sampai) : 'Sekarang'}` : <span className="text-black/40">{placeholder}</span>}
      </button>
      {open && (
        <Pop anchor={ref} width={288} close={() => setOpen(false)}>
          <div className="flex items-center gap-1 mb-2">
            <button type="button" aria-label="Bulan sebelumnya" className={item} onClick={() => geser(-1)}>‹</button>
            <button type="button" className={`${item} flex-1 !text-center font-semibold`} onClick={() => setMode(mode === 'bulan' ? 'hari' : 'bulan')}>{BULAN[view.m]} ▾</button>
            <button type="button" className={`${item} font-semibold`} onClick={() => setMode(mode === 'tahun' ? 'hari' : 'tahun')}>{view.y} ▾</button>
            <button type="button" aria-label="Bulan berikutnya" className={item} onClick={() => geser(1)}>›</button>
          </div>
          {mode === 'bulan' && (
            <div className="grid grid-cols-3 gap-1">
              {BULAN.map((b, i) => <button type="button" key={b} className={item + ' !text-center' + (i === view.m ? aktif : '')}
                onClick={() => { setView({ ...view, m: i }); setMode('hari') }}>{b}</button>)}
            </div>
          )}
          {mode === 'tahun' && (
            <div className="grid grid-cols-4 gap-1 max-h-56 overflow-y-auto">
              {tahun.map((y) => <button type="button" key={y} className={item + ' !text-center' + (y === view.y ? aktif : '')}
                onClick={() => { setView({ ...view, y }); setMode('bulan') }}>{y}</button>)}
            </div>
          )}
          {mode === 'hari' && (
            <div className="grid grid-cols-7 gap-0.5 text-center">
              {['Sn','Sl','Rb','Km','Jm','Sb','Mg'].map((h) => <span key={h} className="text-xs text-black/40 py-1">{h}</span>)}
              {Array.from({ length: kosong }, (_, i) => <span key={i} />)}
              {Array.from({ length: jumlah }, (_, i) => {
                const t = iso(view.y, view.m, i + 1)
                const ujung = t === a || t === b
                return <button type="button" key={t} aria-selected={ujung} onMouseEnter={() => setSorot(t)}
                  className={`${item} !px-0 !text-center` + (ujung ? aktif : a && b && t > a && t < b ? ' bg-brand-100' : t === hariIni ? ' ring-1 ring-brand-500' : '')}
                  onClick={() => pilih(t)}>{i + 1}</button>
              })}
            </div>
          )}
          <p className="text-xs text-black/40 mt-2" role="status">{mulai ? `Mulai ${tampil(mulai)}. Pilih tanggal akhir.` : 'Pilih tanggal awal.'}</p>
          <div className="flex justify-between">
            <button type="button" className={item} onClick={() => selesai(hariIni, hariIni)}>Hari ini</button>
            <button type="button" className={item} onClick={() => selesai(hariIni.slice(0, 8) + '01', hariIni)}>Bulan ini</button>
            {clearable && <button type="button" className={item} onClick={() => selesai('', '')}>Hapus</button>}
          </div>
        </Pop>
      )}
    </>
  )
}
