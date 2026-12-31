// Tirai cairan untuk login dan logout: air naik menutup layar, halaman diganti
// di baliknya, lalu air terus mengalir ke atas. Warnanya sama dengan Login.
const ease = (x) => x * x * x * (x * (x * 6 - 15) + 10)

// tepi ombak pada ketinggian y (0 = atas layar, 100 = bawah)
const tepi = (y, amp, fase) => Array.from({ length: 41 }, (_, i) =>
  `${i * 2.5},${(y + amp * Math.sin((i / 40) * Math.PI * 3 + fase)).toFixed(2)}`)

// isi = 0 kosong, 1 menutup layar, 2 sudah lewat ke atas
function bentuk(isi, fase) {
  const amp = 9 * Math.sin(Math.PI * (isi % 1))
  const atas = isi <= 1 ? 110 - 120 * ease(isi) : -10
  const bawah = isi <= 1 ? 110 : 110 - 120 * ease(isi - 1)
  return `M${tepi(atas, amp, fase).join(' L')} L${tepi(bawah, amp, fase + 1.5).reverse().join(' L')}Z`
}

let aktif = false

// menutup layar, lalu mengembalikan fungsi buka(selesai) untuk mengalirkannya pergi.
// selesai() = tanda halaman tujuan sudah tampil (paling lama ditunggu 4 detik).
export async function tutupTirai() {
  // tab tersembunyi: animasi dijeda browser, jadi jangan sampai logout ikut tertunda
  if (aktif || document.hidden || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return () => {}
  aktif = true
  const NS = 'http://www.w3.org/2000/svg'
  const svg = document.createElementNS(NS, 'svg')
  svg.setAttribute('viewBox', '0 0 100 100')
  svg.setAttribute('preserveAspectRatio', 'none')
  svg.setAttribute('aria-hidden', 'true')
  svg.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;z-index:300'
  const lapis = ['#7fdc97', '#285640'].map((warna) => {
    const p = svg.appendChild(document.createElementNS(NS, 'path'))
    p.setAttribute('fill', warna)
    return p
  })
  document.body.appendChild(svg)

  const jalan = (dari, ke) => new Promise((beres) => {
    let mulai
    const tick = (now) => {
      mulai ??= now
      const t = Math.min(1, (now - mulai) / 750)
      const isi = dari + (ke - dari) * t
      // lapisan muda selalu sedikit di depan lapisan tua
      const depan = ke === 1 ? Math.min(1, isi * 1.18) : 1 + Math.max(0, (isi - 1) * 1.18 - 0.18)
      const belakang = ke === 1 ? isi : 1 + Math.min(1, (isi - 1) * 1.18)
      lapis[0].setAttribute('d', bentuk(depan, t * 5))
      lapis[1].setAttribute('d', bentuk(ke === 1 ? belakang : depan, t * 5 + 0.8))
      if (t < 1) requestAnimationFrame(tick)
      else beres()
    }
    requestAnimationFrame(tick)
  })

  await jalan(0, 1)
  return async (selesai = () => true) => {
    const batas = Date.now() + 4000
    while (!selesai() && Date.now() < batas) await new Promise((r) => setTimeout(r, 50))
    await jalan(1, 2)
    svg.remove()
    aktif = false
  }
}
