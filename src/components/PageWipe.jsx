import { useEffect, useRef } from 'react'
import { KEYS, BACK, sample, toPath, none, N, F } from './LiquidShape'

// Transisi antar halaman: cairan yang sama dengan halaman login melintas sekali.
const SPEED = 1.6 // makin besar makin cepat

const pad = (keys, from, to) => [
  [0, ...from],
  ...keys.slice(1).map(([t, l, r]) => [t - 0.2, l, r]),
  [1.8, ...to],
]
const EMPTY = [none(N), none(F)]
const FORWARD = pad(KEYS, EMPTY, EMPTY)
const REVERSE = pad(BACK, EMPTY, EMPTY)

export default function PageWipe({ back }) {
  const a = useRef(null)
  const b = useRef(null)

  useEffect(() => {
    let frame
    let start
    const tick = (now) => {
      start ??= now
      const t = ((now - start) / 1000) * SPEED
      const [left, right] = sample(back ? REVERSE : FORWARD, Math.min(t, 1.8))
      a.current.setAttribute('d', toPath(left, -12, false))
      b.current.setAttribute('d', toPath(right, 357, false))
      if (t < 1.8) frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
  }, [back])

  return (
    <svg className="page-wipe no-print" viewBox="0 0 345 214" preserveAspectRatio="none" aria-hidden="true">
      <path ref={a} />
      <path ref={b} />
    </svg>
  )
}
