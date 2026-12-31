import { flushSync } from 'react-dom'
import { useLocation, useNavigate } from 'react-router-dom'

// Pindah halaman dengan View Transitions API. Isi halaman bergerak searah dengan
// penanda menu (lihat index.css). Tanpa dukungan browser atau dengan
// "reduce motion", halaman langsung berganti.
export default function useLiquidNavigate() {
  const navigate = useNavigate()
  const { pathname } = useLocation()

  return (to) => {
    if (to === pathname) return
    if (!document.startViewTransition || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      navigate(to)
      return
    }
    // menu tujuan di atas menu aktif = halaman masuk dari atas, selain itu dari bawah
    const menu = [...document.querySelectorAll('nav a')]
    const posisi = (path) => menu.findIndex((a) => a.getAttribute('href') === path)
    document.documentElement.dataset.arah = posisi(to) < posisi(pathname) ? 'naik' : 'turun'
    document.startViewTransition(() => flushSync(() => navigate(to)))
  }
}
