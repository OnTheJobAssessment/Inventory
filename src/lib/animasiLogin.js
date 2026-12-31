// Animasi tombol Masuk dan Keluar: mengecil jadi lingkaran, lalu centang (layar hijau menutup
// dan menyusut ke menu navigasi) atau X (kembali jadi tombol).
const HIJAU = '#2f9e5b', TUA = '#285640', D = 56
const gerak = (el, frames, duration, opsi) =>
  el.animate(frames, { duration, easing: 'cubic-bezier(.65,0,.25,1)', fill: 'forwards', ...opsi }).finished
const jeda = (ms) => new Promise((r) => setTimeout(r, ms))
const ikon = (d) => `<svg viewBox="0 0 24 24" width="30" height="30" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="${d}" pathLength="1" stroke-dasharray="1"/></svg>`

// halaman Login: hijau mengerucut jadi kartu, lalu putih mengalir dari kanan ke kiri
async function bukaLogin(bg) {
  const batas = Date.now() + 4000
  while (!document.querySelector('.lg-card') && Date.now() < batas) await jeda(50)
  await jeda(350) // tunggu kartu selesai membesar supaya ukurannya tetap
  const kartu = document.querySelector('.lg-card')
  if (!kartu) return gerak(bg, [{ opacity: 1 }, { opacity: 0 }], 400)
  const m = kartu.getBoundingClientRect()
  await gerak(bg, [
    { clipPath: 'inset(0px 0px 0px 0px round 0px)' },
    { clipPath: `inset(${m.top}px ${innerWidth - m.right}px ${innerHeight - m.bottom}px ${m.left}px round 32px)` },
  ], 700)
  const air = kartu.querySelector('.lg-liquid')
  if (air) {
    // salinan bentuk putih yang asli, jadi ujung animasinya pas dengan halamannya
    const putih = bg.parentElement.appendChild(document.createElement('div'))
    putih.style.cssText = `position:absolute;overflow:hidden;border-radius:32px;left:${m.left}px;top:${m.top}px;width:${m.width}px;height:${m.height}px`
    putih.appendChild(air.cloneNode(true))
    await gerak(putih.firstChild, [
      { transform: 'translateX(100%) scaleX(1.5)' },
      { transform: 'translateX(0%) scaleX(1)' },
    ], 850)
  }
  await gerak(bg.parentElement, [{ opacity: 1 }, { opacity: 0 }], 350)
}

const diam = () => document.hidden || window.matchMedia('(prefers-reduced-motion: reduce)').matches

// buka halaman Login tanpa klik: pertama membuka web, atau logout otomatis (pindah diisi)
export async function bukaHalamanLogin(pindah) {
  if (diam() || document.querySelector('[data-transisi]')) return pindah?.()
  const lapisan = document.body.appendChild(document.createElement('div'))
  lapisan.dataset.transisi = ''
  lapisan.style.cssText = 'position:fixed;inset:0;z-index:300'
  const bg = lapisan.appendChild(document.createElement('div'))
  bg.style.cssText = `position:absolute;inset:0;background:${TUA}`
  try {
    if (pindah) {
      await gerak(bg, [{ opacity: 0 }, { opacity: 1 }], 400)
      await pindah()
    }
    await bukaLogin(bg)
  } finally {
    lapisan.remove()
  }
}

async function keMenu(bg) {
  // tunggu halaman tujuan dan menunya tampil (paling lama 4 detik)
  const cari = () => [...document.querySelectorAll('.nav-air, [aria-label="Buka menu"]')].find((e) => e.getClientRects().length)
  const batas = Date.now() + 4000
  while (!cari() && Date.now() < batas) await jeda(50)
  const menu = cari()
  if (!menu) return gerak(bg, [{ opacity: 1 }, { opacity: 0 }], 400)
  const W = innerWidth, H = innerHeight, m = menu.getBoundingClientRect()
  const samping = document.querySelector('aside')?.getBoundingClientRect()
  const desktop = samping?.width > 0
  // desktop: putih berhenti di tepi menu samping. HP: berhenti di bawah bar atas yang hijau
  const sisi = desktop ? samping.width : 0
  const atas = desktop ? 0 : menu.parentElement.getBoundingClientRect().bottom
  const r = m.height / 2, tengah = m.top + r
  const ys = Array.from({ length: 41 }, (_, i) => atas + (i / 40) * (H - atas))
  if (desktop) ys.push(...Array.from({ length: 17 }, (_, i) => m.top + (i / 16) * m.height), m.top - 0.1, m.bottom + 0.1)
  ys.sort((x, y) => x - y)
  // bentuk akhir: tepi halaman, plus tonjolan membulat tepat di tombol menu aktif
  const akhir = (y) => desktop && y >= m.top && y <= m.bottom
    ? m.left + r - Math.sqrt(Math.max(0, r * r - (y - tengah) ** 2)) : sisi

  const putih = bg.parentElement.appendChild(document.createElement('div'))
  putih.style.cssText = 'position:absolute;inset:0;background:#f1f8f4'
  await gerak(putih, Array.from({ length: 41 }, (_, f) => {
    const t = f / 40
    const titik = ys.map((y) => {
      // baris sejajar menu jalan lebih dulu, jadi ombaknya menunjuk ke navigasi
      const tunda = 0.35 * (1 - Math.exp(-(((y - tengah) / (H * 0.35)) ** 2)))
      const p = Math.min(1, Math.max(0, (t - tunda) / 0.65))
      return `${W + (akhir(y) - W) * p * p * (3 - 2 * p)}px ${y}px`
    })
    return { clipPath: `polygon(${W}px ${atas}px, ${titik.join(', ')}, ${W}px ${H}px)` }
  }), 1000, { easing: 'linear' })

  // bentuknya sudah sama dengan halaman asli, tinggal memunculkan isinya
  await gerak(bg.parentElement, [{ opacity: 1 }, { opacity: 0 }], 450)
}

export function animasiLogin(tombol, tujuan = keMenu, keluar = false) {
  const warna = keluar ? '#dc2626' : HIJAU
  if (!tombol || document.hidden || window.matchMedia('(prefers-reduced-motion: reduce)').matches)
    return { benar: async (pindah) => pindah(), salah: async () => {} }
  const r = tombol.getBoundingClientRect()
  const cx = r.left + r.width / 2, cy = r.top + r.height / 2
  const lapisan = document.createElement('div') // juga menahan klik selama animasi
  lapisan.style.cssText = 'position:fixed;inset:0;z-index:300'
  const bulat = lapisan.appendChild(document.createElement('div'))
  bulat.style.cssText = `position:absolute;display:flex;align-items:center;justify-content:center;border-radius:999px;background:${warna};left:${r.left}px;top:${r.top}px;width:${r.width}px;height:${r.height}px`
  lapisan.dataset.transisi = ''
  document.body.appendChild(lapisan)
  tombol.style.visibility = 'hidden'

  const awal = { left: `${r.left}px`, top: `${r.top}px`, width: `${r.width}px`, height: `${r.height}px` }
  const kecil = { left: `${cx - D / 2}px`, top: `${cy - D / 2}px`, width: `${D}px`, height: `${D}px` }
  const mengecil = gerak(bulat, [awal, kecil], 350).then(() => {
    bulat.innerHTML = '<span class="h-6 w-6 rounded-full border-[3px] border-white/40 border-t-white animate-spin"></span>'
  })
  const gambar = (d) => {
    bulat.innerHTML = ikon(d)
    return gerak(bulat.querySelector('path'), [{ strokeDashoffset: 1 }, { strokeDashoffset: 0 }], 350)
  }
  const selesai = () => { lapisan.remove(); tombol.style.visibility = '' }

  return {
    async benar(pindah) {
      await mengecil
      // logout: pintu dengan panah keluar; login: centang
      await gambar(keluar ? 'M10 4H5v16h5M9 12h10M15 8l4 4-4 4' : 'M5 12.5l4.5 4.5L19 7.5')
      if (keluar) await gerak(bulat.firstChild, [0, -3, 6, 0].map((x) => ({ transform: `translateX(${x}px)` })), 400)
      await jeda(200)
      const skala = (2 * Math.hypot(Math.max(cx, innerWidth - cx), Math.max(cy, innerHeight - cy))) / D
      gerak(bulat.firstChild, [{ opacity: 1 }, { opacity: 0 }], 200)
      await gerak(bulat, [{ transform: 'scale(1)', backgroundColor: warna }, { transform: `scale(${skala})`, backgroundColor: keluar ? '#991b1b' : TUA }], 600)
      const bg = document.createElement('div')
      bg.style.cssText = `position:absolute;inset:0;background:${keluar ? '#991b1b' : TUA}`
      lapisan.replaceChildren(bg)
      if (keluar) {
        // sesi ditutup (merah), lalu hijau Login tumbuh dari tengah sebagai lapisan baru,
        // tanpa mencampur merah dan hijau yang hasilnya cokelat keruh
        await jeda(150)
        const hijau = lapisan.appendChild(document.createElement('div'))
        hijau.style.cssText = `position:absolute;inset:0;background:${TUA}`
        await gerak(hijau, [{ clipPath: 'circle(0% at 50% 50%)' }, { clipPath: 'circle(75% at 50% 50%)' }], 650)
        bg.style.background = TUA
        hijau.remove()
      }
      try {
        await pindah() // halaman diganti di balik layar hijau
        await tujuan(bg)
      } finally {
        selesai()
      }
    },
    async salah() {
      await mengecil
      bulat.style.background = '#dc2626'
      await gambar('M7 7l10 10M17 7L7 17')
      await gerak(bulat, [0, -10, 10, -7, 7, 0].map((x) => ({ transform: `translateX(${x}px)` })), 400)
      await jeda(250)
      bulat.innerHTML = ''
      await gerak(bulat, [kecil, awal], 300)
      selesai()
    },
  }
}

export const animasiLogout = (tombol) => animasiLogin(tombol, bukaLogin, true)
