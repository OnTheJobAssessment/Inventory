import { useEffect, useRef, useState } from 'react'

/**
 * Dropdown pencarian item POSM (combobox). Tertutup secara default,
 * menampilkan item yang sedang dipilih. Klik/fokus untuk membuka daftar
 * dan mengetik pencarian; pilih salah satu untuk menutup dropdown lagi.
 */
export default function ItemPicker({ items, value, onChange, placeholder = 'Cari nama atau kode POSM...' }) {
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState('')
  const containerRef = useRef(null)

  const selectedItem = items.find((it) => String(it.id) === String(value))

  useEffect(() => {
    function handleClickOutside(e) {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setOpen(false)
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  const filtered = items.filter(
    (it) =>
      it.nama.toLowerCase().includes(query.toLowerCase()) ||
      it.kode_posm.toLowerCase().includes(query.toLowerCase())
  )

  function handleSelect(it) {
    onChange(String(it.id))
    setQuery('')
    setOpen(false)
  }

  return (
    <div className="relative" ref={containerRef}>
      <input
        className="input"
        placeholder={placeholder}
        value={open ? query : selectedItem ? `${selectedItem.kode_posm} — ${selectedItem.nama}` : ''}
        onFocus={() => {
          setOpen(true)
          setQuery('')
        }}
        onChange={(e) => setQuery(e.target.value)}
      />

      {open && (
        <div className="absolute z-20 mt-1 w-full max-h-60 overflow-y-auto rounded-lg border border-black/10 bg-white shadow-lg">
          {filtered.length === 0 ? (
            <p className="text-sm text-black/40 px-3 py-2.5">Tidak ada item cocok.</p>
          ) : (
            filtered.map((it) => (
              <button
                key={it.id}
                type="button"
                className={`w-full text-left text-sm px-3 py-2.5 hover:bg-black/[0.04] transition-colors ${
                  String(it.id) === String(value) ? 'bg-brand-50 text-brand-700' : ''
                }`}
                onClick={() => handleSelect(it)}
              >
                <span className="font-mono text-xs text-black/40 mr-2">{it.kode_posm}</span>
                {it.nama}
              </button>
            ))
          )}
        </div>
      )}
    </div>
  )
}
