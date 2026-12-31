import { Select, DateRange } from '../components/Pickers'
import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabaseClient'
import { useAuth } from '../context/AuthContext'

const TEXT = [['kode', 'Kode'], ['nama', 'Nama Item'], ['kategori', 'Kategori'], ['satuan', 'Satuan'], ['gudang', 'Gudang']]
const NUM = [['awal', 'Stok Awal'], ['masuk', 'Masuk'], ['trf_masuk', 'Trf Masuk'], ['keluar', 'Keluar'],
  ['trf_keluar', 'Trf Keluar'], ['adj', 'Adj (+/-)'], ['akhir', 'Stok Akhir']]
const COLS = [...TEXT, ...NUM]
const today = () => new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Jakarta' })

export default function Rekap() {
  const { isAdmin } = useAuth()
  const [dari, setDari] = useState(today().slice(0, 8) + '01')
  const [sampai, setSampai] = useState(today())
  const [gudang, setGudang] = useState('')
  const [warehouses, setWarehouses] = useState([])
  const [rows, setRows] = useState([])
  const [search, setSearch] = useState('')
  const [sort, setSort] = useState({ key: 'nama', dir: 1 })
  const [status, setStatus] = useState('Memuat...')

  useEffect(() => {
    supabase.from('warehouses').select('id, nama_gudang').order('nama_gudang')
      .then(({ data }) => setWarehouses(data ?? []))
  }, [])

  useEffect(() => {
    let batal = false
    setRows([])
    if (!dari || !sampai || dari > sampai) { setStatus('Periksa rentang tanggal.'); return }
    setStatus('Memuat...')
    async function load() {
      const all = []
      // Supabase membatasi 1000 baris per permintaan, jadi diambil bertahap
      for (let from = 0; ; from += 1000) {
        const { data, error } = await supabase
          .rpc('rekap_stok', { p_dari: dari, p_sampai: sampai, p_gudang: gudang ? Number(gudang) : null })
          .range(from, from + 999)
        if (batal) return
        if (error) { setStatus('Gagal memuat: ' + error.message); return }
        all.push(...data)
        if (data.length < 1000) break
      }
      setRows(all)
      setStatus(all.length ? '' : 'Tidak ada data pada periode ini.')
    }
    load()
    return () => { batal = true }
  }, [dari, sampai, gudang])

  const q = search.toLowerCase()
  const shown = rows
    .filter((r) => `${r.kode} ${r.nama} ${r.kategori ?? ''}`.toLowerCase().includes(q))
    .sort((a, b) => sort.dir * (typeof a[sort.key] === 'number'
      ? a[sort.key] - b[sort.key]
      : String(a[sort.key] ?? '').localeCompare(String(b[sort.key] ?? ''))))
  const total = (key) => shown.reduce((s, r) => s + Number(r[key]), 0)

  async function exportExcel() {
    const { default: ExcelJS } = await import('exceljs')
    const wb = new ExcelJS.Workbook()
    const ws = wb.addWorksheet('Rekap', { views: [{ state: 'frozen', xSplit: 2, ySplit: 2 }] })
    ws.addRow([`Rekap Stok POSM, periode ${dari} s/d ${sampai}`]).font = { bold: true }
    ws.addRow(COLS.map((c) => c[1])).font = { bold: true }
    shown.forEach((r) => ws.addRow(COLS.map(([k]) => r[k] ?? '-')))
    const last = shown.length + 2
    const sum = ws.addRow(COLS.map(([k], i) => {
      if (i === 0) return 'TOTAL'
      if (i < TEXT.length) return ''
      const col = ws.getColumn(i + 1).letter
      return { formula: `SUM(${col}3:${col}${last})`, result: total(k) }
    }))
    sum.font = { bold: true }
    ws.columns.forEach((c, i) => { c.width = i === 1 ? 36 : i === 4 ? 22 : 13 })
    ws.autoFilter = { from: { row: 2, column: 1 }, to: { row: last, column: COLS.length } }
    const url = URL.createObjectURL(new Blob([await wb.xlsx.writeBuffer()]))
    const a = Object.assign(document.createElement('a'), { href: url, download: `Rekap-Stok_${dari}_${sampai}.xlsx` })
    a.click()
    setTimeout(() => URL.revokeObjectURL(url), 1000)
  }

  const field = 'border border-black/10 rounded-lg px-3 py-2 text-sm bg-white'
  return (
    <div>
      <h1 className="font-display font-semibold text-2xl mb-4">Rekap Stok</h1>
      <div className="flex flex-wrap gap-2 mb-4">
        <DateRange aria-label="Rentang tanggal" className={field} dari={dari} sampai={sampai} onChange={(a, b) => { setDari(a); setSampai(b) }} />
        {isAdmin && (
          <Select aria-label="Gudang" className={field} value={gudang} onChange={(e) => setGudang(e.target.value)}>
            <option value="">Semua gudang</option>
            {warehouses.map((w) => <option key={w.id} value={w.id}>{w.nama_gudang}</option>)}
          </Select>
        )}
        <input placeholder="Cari kode, nama, kategori" className={field} value={search} onChange={(e) => setSearch(e.target.value)} />
        <button type="button" onClick={exportExcel} disabled={!shown.length}
          className="rounded-lg bg-brand-500 text-white px-4 py-2 text-sm font-medium disabled:opacity-40">
          Download Excel
        </button>
      </div>
      {status && <p className="text-sm text-black/50 mb-3">{status}</p>}
      <div className="sheet">
        <table>
          <thead>
            <tr>
              {COLS.map(([k, label]) => (
                <th key={k} onClick={() => setSort((s) => ({ key: k, dir: s.key === k ? -s.dir : 1 }))}>
                  {label}{sort.key === k ? (sort.dir > 0 ? ' ▲' : ' ▼') : ''}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {shown.map((r) => (
              <tr key={r.kode + r.gudang}>
                {TEXT.map(([k]) => <td key={k}>{r[k] ?? '-'}</td>)}
                {NUM.map(([k]) => <td key={k} className="num">{r[k]}</td>)}
              </tr>
            ))}
          </tbody>
          <tfoot>
            <tr>
              <td colSpan={TEXT.length}>Total</td>
              {NUM.map(([k]) => <td key={k} className="num">{total(k)}</td>)}
            </tr>
          </tfoot>
        </table>
      </div>
    </div>
  )
}
