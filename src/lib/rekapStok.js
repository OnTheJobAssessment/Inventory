import jsPDF from 'jspdf'
import autoTable from 'jspdf-autotable'

// Sama seperti di kartuStok.js - ganti kalau nama perusahaan berbeda.
const COMPANY_NAME = 'PT. FASTRATA BUANA'

/**
 * Cetak Rekap Stok dalam bentuk PDF: satu tabel berisi stok TERAKHIR semua
 * item POSM (bukan riwayat transaksi seperti Kartu Stok). Kop suratnya
 * mengikuti gaya yang sama dengan Kartu Stok supaya konsisten.
 *
 * @param {object} params
 * @param {string} params.warehouseLabel - nama gudang, atau "Semua Gudang"
 * @param {Array<{kode_posm:string, nama:string, kategori?:string, satuan:string, jumlah:number, gudang?:string}>} params.rows
 * @param {boolean} [params.showGudangColumn] - tampilkan kolom Gudang (kalau rekap gabungan beberapa gudang)
 * @param {'download'|'view'} [params.mode]
 * @param {Window|null} [params.targetWindow]
 */
export function generateRekapStokPdf({ warehouseLabel, rows, showGudangColumn = false, mode = 'download', targetWindow = null }) {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' })

  const todayStr = new Date().toLocaleDateString('id-ID', {
    day: '2-digit',
    month: 'long',
    year: 'numeric',
  })

  doc.setFont('helvetica', 'bold')
  doc.setFontSize(11)
  doc.text(COMPANY_NAME, 14, 15)
  doc.setFont('helvetica', 'normal')
  doc.setFontSize(10)
  doc.text(`Gudang : ${warehouseLabel}`, 14, 21)
  doc.text(`Tanggal Rekap : ${todayStr}`, 14, 27)

  doc.setFont('helvetica', 'bold')
  doc.setFontSize(15)
  doc.text('REKAP STOK POSM', 105, 37, { align: 'center' })

  const head = showGudangColumn
    ? [['No', 'Kode', 'Nama Item', 'Kategori', 'Gudang', 'Stok', 'Satuan']]
    : [['No', 'Kode', 'Nama Item', 'Kategori', 'Stok', 'Satuan']]

  const body = rows.map((r, i) => {
    const line = [String(i + 1), r.kode_posm, r.nama, r.kategori || '-']
    if (showGudangColumn) line.push(r.gudang || '-')
    line.push(String(r.jumlah), r.satuan)
    return line
  })

  autoTable(doc, {
    startY: 42,
    head,
    body: body.length ? body : [[{ content: 'Belum ada data stok.', colSpan: showGudangColumn ? 7 : 6 }]],
    theme: 'grid',
    styles: {
      fontSize: 8.5,
      cellPadding: 2,
      lineColor: [0, 0, 0],
      lineWidth: 0.1,
      textColor: [0, 0, 0],
    },
    headStyles: {
      fillColor: [235, 235, 235],
      textColor: [0, 0, 0],
      fontStyle: 'bold',
      halign: 'center',
      lineColor: [0, 0, 0],
      lineWidth: 0.1,
    },
    columnStyles: {
      0: { cellWidth: 10, halign: 'center' },
      1: { cellWidth: 28 },
      2: { halign: 'left' },
      [showGudangColumn ? 5 : 4]: { halign: 'right', cellWidth: 18 },
    },
    margin: { left: 14, right: 14 },
  })

  const safeLabel = warehouseLabel.replace(/[^a-z0-9]+/gi, '-')
  const dateSlug = new Date().toISOString().slice(0, 10)
  const filename = `Rekap-Stok_${safeLabel}_${dateSlug}.pdf`

  if (mode === 'view') {
    const blobUrl = doc.output('bloburl')
    if (targetWindow) {
      targetWindow.location.href = blobUrl
    } else {
      window.open(blobUrl, '_blank')
    }
  } else {
    doc.save(filename)
  }
}
