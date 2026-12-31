import { useEffect } from 'react'
import { createPortal } from 'react-dom'

export default function Sheet({ title, onClose, children }) {
  useEffect(() => {
    const esc = (e) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', esc)
    return () => window.removeEventListener('keydown', esc)
  }, [onClose])
  return createPortal(
    <div className="no-print fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-ink/40" onClick={onClose}>
      <div role="dialog" aria-modal="true" aria-label={title} onClick={(e) => e.stopPropagation()}
        className="w-full sm:max-w-sm max-h-[80vh] overflow-y-auto rounded-t-3xl sm:rounded-3xl bg-white p-4 pb-8 shadow-2xl">
        <div className="flex justify-between items-center mb-3">
          <p className="font-display font-bold">{title}</p>
          <button type="button" onClick={onClose} aria-label="Tutup" className="h-10 w-10 rounded-full bg-brand-50">✕</button>
        </div>
        {children}
      </div>
    </div>, document.body)
}
