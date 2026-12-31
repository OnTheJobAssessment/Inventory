import { Select, DateRange } from '../components/Pickers'
import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabaseClient'
import { useAuth } from '../context/AuthContext'

const tipeLabel = {
  masuk: { text: 'Masuk', className: 'bg-brand-50 text-brand-700' },
  keluar: { text: 'Keluar', className: 'bg-amber-50 text-amber-700' },
  transfer: { text: 'Transfer', className: 'bg-blue-50 text-blue-700' },
  adjustment: { text: 'Adjustment', className: 'bg-black/5 text-black/60' },
}

export default function History() {
  const { profile, isAdmin } = useAuth()
  const [movements, setMovements] = useState([])
  const [filterTipe, setFilterTipe] = useState('semua')
  const [loading, setLoading] = useState(true)
  const [f, setF] = useState({ dari: '', sampai: '', gudang: '', item: '' })
  const [batal, setBatal] = useState(false)
  const [items, setItems] = useState([])
  const [gudang, setGudang] = useState([])
  const [dipilih, setDipilih] = useState(null)
  const [alasan, setAlasan] = useState('')
  const [pesan, setPesan] = useState('')
  const [proses, setProses] = useState(false)
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value })

  useEffect(() => {
    supabase.from('posm_items').select('id, nama, kode_posm').order('nama').then(({ data }) => setItems(data ?? []))
    supabase.from('warehouses').select('id, nama_gudang').order('nama_gudang').then(({ data }) => setGudang(data ?? []))
  }, [])

  useEffect(() => {
    loadHistory()
  }, [profile, filterTipe, f, batal])

  async function loadHistory() {
    if (!profile) return
    setLoading(true)

    let query = supabase
      .from(batal ? 'stock_movements_batal' : 'stock_movements')
      .select(`
        id, tipe, jumlah, keterangan, created_at, nomor_bukti, created_by_nama,
        ${batal ? 'alasan, dibatalkan_oleh, dibatalkan_at,' : ''}
        posm_items(nama, kode_posm),
        warehouses:warehouse_id(nama_gudang),
        tujuan:warehouse_tujuan_id(nama_gudang)
      `)
      .order('created_at', { ascending: false })
      .limit(500)

    // tanggal mengikuti WIB, sama dengan Rekap
    if (f.dari) query = query.gte('created_at', `${f.dari}T00:00:00+07:00`)
    if (f.sampai) query = query.lte('created_at', `${f.sampai}T23:59:59.999999+07:00`)
    if (f.item) query = query.eq('posm_item_id', f.item)
    if (f.gudang) query = query.or(`warehouse_id.eq.${f.gudang},warehouse_tujuan_id.eq.${f.gudang}`)

    if (!isAdmin) query = query.or(`warehouse_id.eq.${profile.warehouse_id},warehouse_tujuan_id.eq.${profile.warehouse_id}`)
    if (filterTipe !== 'semua') query = query.eq('tipe', filterTipe)

    const { data, error } = await query
    if (error) setPesan(error.message)
    setMovements(data ?? [])
    setLoading(false)
  }

  async function batalkan() {
    setProses(true)
    const { error } = await supabase.rpc('batalkan_mutasi', { p_id: dipilih.id, p_alasan: alasan })
    setProses(false)
    setPesan(error ? error.message : 'Transaksi dibatalkan.')
    if (error) return
    setDipilih(null)
    loadHistory()
  }

  return (
    <div>
      <div className="mb-6">
        <h1 className="font-display font-bold text-2xl">Riwayat Transaksi</h1>
        <p className="text-black/45 text-sm mt-1">Maksimal 500 transaksi terbaru sesuai filter.</p>
      </div>

      <div className="mb-4 flex flex-wrap gap-2 items-center">
        <DateRange clearable aria-label="Rentang tanggal" className="input max-w-[16rem]" dari={f.dari} sampai={f.sampai} onChange={(dari, sampai) => setF({ ...f, dari, sampai })} />
        {isAdmin && (
          <Select className="input max-w-xs" value={f.gudang} onChange={set('gudang')}>
            <option value="">Semua Gudang</option>
            {gudang.map((g) => <option key={g.id} value={g.id}>{g.nama_gudang}</option>)}
          </Select>
        )}
        <Select className="input max-w-xs" value={f.item} onChange={set('item')}>
          <option value="">Semua Item</option>
          {items.map((i) => <option key={i.id} value={i.id}>{i.kode_posm} - {i.nama}</option>)}
        </Select>
        <Select className="input max-w-xs" value={filterTipe} onChange={(e) => setFilterTipe(e.target.value)}>
          <option value="semua">Semua Jenis</option>
          <option value="masuk">Stok Masuk</option>
          <option value="keluar">Stok Keluar</option>
          <option value="transfer">Transfer</option>
          <option value="adjustment">Adjustment</option>
        </Select>
        <label className="text-sm flex items-center gap-2">
          <input type="checkbox" checked={batal} onChange={(e) => { setBatal(e.target.checked); setDipilih(null) }} />
          Lihat yang dibatalkan
        </label>
      </div>

      {pesan && <p role="status" className="mb-3 text-sm text-amber-700">{pesan}</p>}

      {dipilih && (
        <div className="card p-4 mb-4">
          <p className="text-sm mb-2">
            Batalkan {tipeLabel[dipilih.tipe]?.text} <b>{dipilih.posm_items?.nama}</b>, jumlah {dipilih.jumlah}
          </p>
          <input className="input mb-2" placeholder="Alasan pembatalan (wajib)" value={alasan} onChange={(e) => setAlasan(e.target.value)} />
          <div className="flex gap-2">
            <button className="btn-danger" disabled={proses || !alasan.trim()} onClick={batalkan}>Batalkan transaksi</button>
            <button className="btn-secondary" onClick={() => setDipilih(null)}>Tutup</button>
          </div>
        </div>
      )}

      <div className="card overflow-x-auto">
        <table className="w-full text-sm min-w-[900px]">
          <thead>
            <tr className="bg-black/[0.02] text-left text-xs font-semibold uppercase tracking-wide text-black/40">
              <th className="px-4 py-3">Tanggal</th>
              <th className="px-4 py-3">Item</th>
              <th className="px-4 py-3">Jenis</th>
              <th className="px-4 py-3">Gudang</th>
              <th className="px-4 py-3 text-right">Jumlah</th>
              <th className="px-4 py-3">Keterangan</th>
              <th className="px-4 py-3">No. Bukti</th>
              <th className="px-4 py-3">Penginput</th>
              <th className="px-4 py-3">{batal ? 'Pembatalan' : ''}</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr><td colSpan={9} className="px-4 py-8 text-center text-black/40">Memuat...</td></tr>
            ) : movements.length === 0 ? (
              <tr><td colSpan={9} className="px-4 py-8 text-center text-black/40">Belum ada transaksi.</td></tr>
            ) : (
              movements.map((m) => (
                <tr key={m.id} className="border-t border-black/5">
                  <td className="px-4 py-3 text-black/50 whitespace-nowrap">
                    {new Date(m.created_at).toLocaleString('id-ID', { dateStyle: 'medium', timeStyle: 'short' })}
                  </td>
                  <td className="px-4 py-3 font-medium">{m.posm_items?.nama}</td>
                  <td className="px-4 py-3">
                    <span className={`badge ${tipeLabel[m.tipe]?.className}`}>{tipeLabel[m.tipe]?.text}</span>
                  </td>
                  <td className="px-4 py-3 text-black/50">
                    {m.warehouses?.nama_gudang}
                    {m.tipe === 'transfer' && m.tujuan && (
                      <span className="text-black/30"> → {m.tujuan.nama_gudang}</span>
                    )}
                  </td>
                  <td className="px-4 py-3 text-right font-semibold">{m.jumlah}</td>
                  <td className="px-4 py-3 text-black/40">{m.keterangan || '-'}</td>
                  <td className="px-4 py-3">{m.nomor_bukti || '-'}</td>
                  <td className="px-4 py-3">{m.created_by_nama || '-'}</td>
                  <td className="px-4 py-3">
                    {batal ? (
                      `${m.alasan} (${m.dibatalkan_oleh}, ${new Date(m.dibatalkan_at).toLocaleDateString('id-ID')})`
                    ) : isAdmin && m.tipe !== 'adjustment' && (
                      <button className="btn-danger" onClick={() => { setDipilih(m); setAlasan(''); setPesan('') }}>Batalkan</button>
                    )}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  )
}
