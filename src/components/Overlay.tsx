import { AnimatePresence, motion } from 'framer-motion'
import { X } from 'lucide-react'
import { useEffect, useRef, type ReactNode } from 'react'
import { useOverlay } from '../hooks/useLockBody'

interface BaseProps {
  open: boolean
  onClose: () => void
  label: string
  children: ReactNode
}

const FOCUSABLE = 'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'

/** Фокус усередині оверлею, Tab по колу, повернення фокусу на тригер після закриття */
function useFocusTrap(open: boolean) {
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (!open) return
    const prev = document.activeElement as HTMLElement | null
    const el = ref.current
    const t = window.setTimeout(() => {
      const first = el?.querySelector<HTMLElement>('[data-autofocus]') ?? el?.querySelector<HTMLElement>(FOCUSABLE)
      first?.focus({ preventScroll: true })
    }, 40)
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Tab' || !el) return
      const nodes = [...el.querySelectorAll<HTMLElement>(FOCUSABLE)].filter((n) => n.offsetParent !== null)
      if (!nodes.length) return
      const first = nodes[0]!
      const last = nodes[nodes.length - 1]!
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault()
        last.focus()
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault()
        first.focus()
      }
    }
    document.addEventListener('keydown', onKey)
    return () => {
      window.clearTimeout(t)
      document.removeEventListener('keydown', onKey)
      prev?.focus?.({ preventScroll: true })
    }
  }, [open])
  return ref
}

const EASE = [0.23, 1, 0.32, 1] as const

function Scrim({ onClose }: { onClose: () => void }) {
  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1, transition: { duration: 0.24 } }}
      exit={{ opacity: 0, transition: { duration: 0.18 } }}
      className="absolute inset-0 bg-oxide/55 backdrop-blur-[2px]"
      onClick={onClose}
    />
  )
}

export function CloseButton({ onClose, className = '' }: { onClose: () => void; className?: string }) {
  return (
    <button type="button" onClick={onClose} className={`btn-icon ${className}`} aria-label="Закрити">
      <X className="size-5" />
    </button>
  )
}

/** Модалка: по центру на десктопі, шторка знизу на телефоні */
export function Modal({ open, onClose, label, children, size = 'md' }: BaseProps & { size?: 'md' | 'lg' | 'xl' }) {
  useOverlay(open, onClose)
  const ref = useFocusTrap(open)
  const width = size === 'xl' ? 'sm:max-w-[1080px]' : size === 'lg' ? 'sm:max-w-[860px]' : 'sm:max-w-[560px]'
  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-[70] flex items-end justify-center sm:items-center sm:p-6">
          <Scrim onClose={onClose} />
          <motion.div
            ref={ref}
            role="dialog"
            aria-modal="true"
            aria-label={label}
            initial={{ opacity: 0, y: 32, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1, transition: { duration: 0.34, ease: EASE } }}
            exit={{ opacity: 0, y: 20, scale: 0.98, transition: { duration: 0.2, ease: [0.4, 0, 1, 1] } }}
            className={`relative flex max-h-[94dvh] w-full ${width} flex-col overflow-hidden rounded-t-sheet bg-zinc-50 sm:rounded-sheet`}
            style={{ boxShadow: 'var(--lift-3)' }}
          >
            <CloseButton onClose={onClose} className="absolute top-3 right-3 z-10 bg-zinc-50/90 backdrop-blur" />
            <div className="scroll-thin overflow-y-auto overscroll-contain">{children}</div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  )
}

/** Шторка: справа (кошик) або знизу (фільтри на телефоні) */
export function Drawer({ open, onClose, label, children, side = 'right' }: BaseProps & { side?: 'right' | 'bottom' }) {
  useOverlay(open, onClose)
  const ref = useFocusTrap(open)
  const right = side === 'right'
  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-[65]">
          <Scrim onClose={onClose} />
          <motion.aside
            ref={ref}
            role="dialog"
            aria-modal="true"
            aria-label={label}
            initial={right ? { x: '100%' } : { y: '100%' }}
            animate={right ? { x: 0, transition: { duration: 0.36, ease: EASE } } : { y: 0, transition: { duration: 0.36, ease: EASE } }}
            exit={right ? { x: '100%', transition: { duration: 0.22, ease: [0.4, 0, 1, 1] } } : { y: '100%', transition: { duration: 0.22, ease: [0.4, 0, 1, 1] } }}
            className={
              right
                ? 'absolute top-0 right-0 flex h-dvh w-full max-w-[480px] flex-col bg-zinc-50 sm:rounded-l-sheet'
                : 'absolute inset-x-0 bottom-0 flex max-h-[90dvh] flex-col rounded-t-sheet bg-zinc-50'
            }
            style={{ boxShadow: 'var(--lift-3)' }}
          >
            {children}
          </motion.aside>
        </div>
      )}
    </AnimatePresence>
  )
}
