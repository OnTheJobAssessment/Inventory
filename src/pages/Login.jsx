import { animasiLogin, bukaHalamanLogin } from '../lib/animasiLogin'
import { useEffect, useState, useLayoutEffect } from 'react'
import { Navigate, useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import LiquidShape from '../components/LiquidShape'
import './Login.css'

export default function Login() {
  const { signIn, user, loading } = useAuth()
  const navigate = useNavigate()
  const [tahan, setTahan] = useState(false) // tunda redirect sampai layar tertutup
  useLayoutEffect(() => {
    if (!loading && !user) bukaHalamanLogin()
  }, [loading])
  const location = useLocation()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  // flipped = tujuan animasi, shown = isi yang sedang tampil, phase = enter | out | in
  const [flipped, setFlipped] = useState(false)
  const [shown, setShown] = useState(false)
  const [phase, setPhase] = useState('enter')
  const [vertical, setVertical] = useState(() => window.matchMedia('(max-width: 860px)').matches)

  useEffect(() => {
    const mq = window.matchMedia('(max-width: 860px)')
    const onChange = () => setVertical(mq.matches)
    mq.addEventListener('change', onChange)
    return () => mq.removeEventListener('change', onChange)
  }, [])

  // Isi pindah sisi saat cairan sedang lewat di tengah
  useEffect(() => {
    if (flipped === shown) return undefined
    const timer = setTimeout(() => {
      setShown(flipped)
      setPhase('in')
    }, 800)
    return () => clearTimeout(timer)
  }, [flipped, shown])

  function toggle() {
    if (flipped !== shown) return
    setPhase('out')
    setFlipped(!flipped)
  }

  // Kalau user diarahkan ke sini oleh ProtectedRoute (mis. habis scan QR
  // barcode yang link-nya ke /scan?kode=...), balikin ke sana setelah login.
  const from = location.state?.from
  const redirectTo = from ? `${from.pathname}${from.search ?? ''}` : '/'

  if (!loading && user && !tahan) {
    return <Navigate to={redirectTo} replace />
  }

  async function handleSubmit(e) {
    e.preventDefault()
    setError('')
    setSubmitting(true)
    setTahan(true)
    const anim = animasiLogin(e.nativeEvent.submitter ?? e.target.querySelector('[type="submit"], button:not([type])'))
    const { error } = await signIn(email, password).catch((e) => ({ error: e }))
    setSubmitting(false)
    if (error) {
      setError('Email atau password salah.')
      await anim.salah()
      setTahan(false)
      return
    }
    await anim.benar(() => navigate(redirectTo, { replace: true }))
  }

  // Jeda tiap elemen (detik): saat halaman dibuka, saat keluar, saat masuk lagi
  const t = (enter, out, back) => ({
    '--d': `${phase === 'enter' ? enter : phase === 'out' ? out : back}s`,
  })

  return (
    <div className="lg-page">
      {[1, 2, 3, 4].map((n) => (
        <span key={n} className={`lg-ball lg-bg${n}`} aria-hidden="true" />
      ))}

      <div className={`lg-card lg-${phase} ${shown ? 'lg-flipped' : ''}`}>
        <div className="lg-veil" />
        <LiquidShape flipped={flipped} vertical={vertical} />

        <div className="lg-art">
          <div className="lg-item lg-brand" style={t(0.55, 0.45, 0.45)}>
            <strong>POSM Inventory</strong>
            <span>Manajemen stok materi promosi</span>
          </div>
          <div className="lg-scene" aria-hidden="true">
            <div className="lg-item lg-globe" style={t(0.5, 0.75, 0.1)} />
            <div className="lg-item lg-main" style={t(0.65, 0.8, 0.2)}><span className="lg-ball" /></div>
            <div className="lg-item lg-pair" style={t(0.8, 0.7, 0.3)}><span className="lg-ball" /><span className="lg-ball" /></div>
            <div className="lg-item lg-gift" style={t(0.95, 0.65, 0.35)}><span className="lg-ball" /></div>
          </div>
          <small className="lg-item lg-copy" style={t(1.2, 0.45, 0.45)}>© {new Date().getFullYear()} POSM Inventory</small>
        </div>

        <div className="lg-side">
          {!shown ? (
            <form onSubmit={handleSubmit} key="login">
              <h1 className="lg-item" style={t(0.7, 0.05, 0.1)}>Login</h1>
              {location.state?.reason === 'idle' && (
                <p className="lg-item lg-note" style={t(0.75, 0.08, 0.13)}>
                  Kamu keluar otomatis karena tidak ada aktivitas selama 30 menit. Silakan login kembali.
                </p>
              )}
              <label className="lg-item" style={t(0.8, 0.1, 0.17)}>
                Email
                <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="nama@perusahaan.com" />
              </label>
              <label className="lg-item" style={t(0.9, 0.15, 0.24)}>
                Password
                <input type="password" required value={password} onChange={(e) => setPassword(e.target.value)} placeholder="••••••••" />
              </label>
              {error && <p className="lg-note lg-error" role="alert">{error}</p>}
              <button type="submit" disabled={submitting} className="lg-item lg-btn" style={t(1, 0.22, 0.31)}>
                {submitting ? 'Memproses...' : 'Masuk'}
              </button>
              <button type="button" className="lg-item lg-link" style={t(1.1, 0.28, 0.38)} onClick={toggle}>
                Belum punya akun?
              </button>
            </form>
          ) : (
            <div className="lg-help" key="help">
              <h1 className="lg-item" style={t(0, 0.05, 0.1)}>Minta akun</h1>
              <p className="lg-item" style={t(0, 0.1, 0.17)}>Akun dibuat oleh admin. Hubungi admin untuk dibuatkan akun.</p>
              <button type="button" className="lg-item lg-btn" style={t(0, 0.22, 0.31)} onClick={toggle}>
                Kembali ke login
              </button>
            </div>
          )}
          <small className="lg-item lg-foot" style={t(1.2, 0.4, 0.38)}>Butuh bantuan? Hubungi admin.</small>
        </div>
      </div>
    </div>
  )
}
