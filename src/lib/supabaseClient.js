import { createClient } from '@supabase/supabase-js'

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY

if (!supabaseUrl || !supabaseAnonKey) {
  // Ini akan muncul di console browser kalau env var belum diisi.
  console.error(
    'Supabase env var belum diisi. Cek file .env (lokal) atau Environment Variables di Vercel (production).'
  )
}

export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
  auth: {
    // Sengaja pakai sessionStorage, bukan default localStorage - supaya
    // sesi login otomatis hilang begitu browser DITUTUP TOTAL (bukan cuma
    // pindah tab/refresh). Kalau masih pakai localStorage, orang yang lupa
    // logout bisa tetap "login" berhari-hari kemudian di device yang sama.
    storage: window.sessionStorage,
    persistSession: true,
    autoRefreshToken: true,
  },
})
