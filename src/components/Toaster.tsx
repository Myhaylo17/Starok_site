import { AnimatePresence, motion } from 'framer-motion'
import { AlertTriangle, CheckCircle2, Info, X } from 'lucide-react'
import { ui, useUI, type Toast } from '../store/ui'

const ICON = { success: CheckCircle2, info: Info, error: AlertTriangle } as const
const TONE = { success: 'text-[#6fd39a]', info: 'text-[#9fb4ff]', error: 'text-[#ff9b92]' } as const

function ToastAction({ toast, className }: { toast: Toast; className: string }) {
  return (
    <button
      type="button"
      onClick={() => {
        toast.action?.run()
        ui.dismissToast(toast.id)
      }}
      className={`h-9 shrink-0 rounded-ctl px-2.5 text-[13.5px] font-semibold text-mustard hover:bg-white/10 ${className}`}
    >
      {toast.action?.label}
    </button>
  )
}

export function Toaster() {
  const toasts = useUI((s) => s.toasts)
  const barUp = useUI((s) => !s.cartOpen && !s.checkoutOpen)
  return (
    <div
      className={`pointer-events-none fixed left-1/2 z-[90] flex w-[min(94vw,420px)] -translate-x-1/2 flex-col gap-2 md:bottom-6 ${barUp ? 'bottom-[96px]' : 'bottom-4'}`}
      aria-live="polite"
      role="status"
    >
      <AnimatePresence initial={false}>
        {toasts.map((t) => {
          const Icon = ICON[t.tone]
          return (
            <motion.div
              key={t.id}
              layout
              initial={{ opacity: 0, y: 16, scale: 0.97 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 8, scale: 0.97, transition: { duration: 0.16 } }}
              transition={{ duration: 0.26, ease: [0.23, 1, 0.32, 1] }}
              className="pointer-events-auto flex items-start gap-3 rounded-[12px] bg-oxide py-2.5 pr-2 pl-3.5 text-white"
              style={{ boxShadow: 'var(--lift-3)' }}
            >
              <Icon className={`mt-0.5 size-[18px] shrink-0 ${TONE[t.tone]}`} />
              <div className="min-w-0 flex-1 self-center">
                <p className="text-[14px] font-semibold">{t.title}</p>
                {t.description && <p className="tnum mt-0.5 line-clamp-2 text-[13px] text-white/65">{t.description}</p>}
                {/* На вузькому екрані дія під текстом, щоб заголовок не ламався на два рядки */}
                {t.action && <ToastAction toast={t} className="-ml-2.5 sm:hidden" />}
              </div>
              {t.action && <ToastAction toast={t} className="hidden self-center sm:block" />}
              <button type="button" onClick={() => ui.dismissToast(t.id)} className="flex size-9 shrink-0 items-center justify-center rounded-ctl text-white/55 hover:bg-white/10 hover:text-white" aria-label="Закрити сповіщення">
                <X className="size-4" />
              </button>
            </motion.div>
          )
        })}
      </AnimatePresence>
    </div>
  )
}
