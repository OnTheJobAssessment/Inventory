import { useEffect, useRef } from 'react'

// Bentuk cairan: dua posisi diam, gerak di antaranya dihitung sebagai ombak (tanpa keyframe)
const N = -12
const F = 357
const REST = [148,170,195,209,213,212,208,201,195,190,187,186,186]
const END = [195,173,153,140,133,131,135,141,150,156,158,158,157]
const DURATION = 1.5

const ease = (x) => { const c = Math.min(1, Math.max(0, x)); return c * c * c * (c * (c * 6 - 15) + 10) }

// u: 0 = sisi login, 1 = sisi seberang
function wave(u) {
  const amp = 22 * Math.sin(Math.PI * u) ** 2
  const edge = (from, to) => from.map((v, i) => {
    const p = ease((u - (i / 12) * 0.18) / 0.82) // baris atas jalan lebih dulu
    return v + (to[i] - v) * p + amp * Math.sin(2 * Math.PI * (i / 12 * 1.1 - u * 1.4))
  })
  return [edge(REST, Array(13).fill(N)), edge(Array(13).fill(F), END)]
}

// Layar HP: lengkungan diam dibuat lebih dangkal supaya tidak menimpa form
const flat = (v) => (v <= 130 ? v : v <= 213 ? 130 + (v - 130) * 0.3 : 155 + (v - 213) * (202 / 144))

export function toPath(edge, anchor, swap) {
  const p = (x, y) => (swap ? `${y} ${x}` : `${x} ${y}`)
  const pts = edge.map((x, i) => [x, (i * 214) / 12])
  let d = `M${p(anchor, -12)} L${p(pts[0][0], -12)} L${p(...pts[0])}`
  for (let i = 0; i < pts.length - 1; i++) {
    const a = pts[Math.max(0, i - 1)], b = pts[i], c = pts[i + 1], e = pts[Math.min(pts.length - 1, i + 2)]
    d += ` C${p(b[0] + (c[0] - a[0]) / 6, b[1] + (c[1] - a[1]) / 6)} ${p(c[0] - (e[0] - b[0]) / 6, c[1] - (e[1] - b[1]) / 6)} ${p(...c)}`
  }
  return `${d} L${p(pts[12][0], 226)} L${p(anchor, 226)}Z`
}

// flipped: sisi tujuan. vertical: true untuk layar HP (cairan bergerak atas-bawah)
export default function LiquidShape({ flipped, vertical }) {
  const a = useRef(null)
  const b = useRef(null)
  const pos = useRef(flipped ? 1 : 0) // posisi terakhir, supaya klik di tengah gerak tidak melompat

  useEffect(() => {
    const draw = (u) => {
      pos.current = u
      let [left, right] = wave(u)
      if (vertical) {
        left = left.map(flat)
        right = right.map((v) => 345 - flat(345 - v))
      }
      a.current.setAttribute('d', toPath(left, -12, vertical))
      b.current.setAttribute('d', toPath(right, 357, vertical))
    }
    const from = pos.current
    const to = flipped ? 1 : 0
    if (from === to || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      draw(to)
      return
    }
    let frame
    let start
    const tick = (now) => {
      start ??= now
      const t = Math.min(1, (now - start) / 1000 / DURATION)
      draw(from + (to - from) * t)
      if (t < 1) frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
  }, [flipped, vertical])

  return (
    <svg className="lg-liquid" viewBox={vertical ? '0 0 214 345' : '0 0 345 214'} preserveAspectRatio="none" aria-hidden="true">
      <path ref={a} />
      <path ref={b} />
    </svg>
  )
}
