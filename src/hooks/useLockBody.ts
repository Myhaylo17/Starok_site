import { useEffect } from 'react'

/** Блокує прокрутку body та закриває по Escape, поки активний оверлей. */
export function useOverlay(active: boolean, onClose: () => void): void {
  useEffect(() => {
    if (!active) return
    const prev = document.body.style.overflow
    const scrollbar = window.innerWidth - document.documentElement.clientWidth
    document.body.style.overflow = 'hidden'
    document.body.style.paddingRight = scrollbar > 0 ? `${scrollbar}px` : ''
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => {
      document.body.style.overflow = prev
      document.body.style.paddingRight = ''
      window.removeEventListener('keydown', onKey)
    }
  }, [active, onClose])
}
