import { AnimatePresence, motion } from 'framer-motion'
import { useMemo } from 'react'
import { cartTotal, resolveLines, useCartItems } from '../store/cart'
import { ui, useUI } from '../store/ui'
import { formatPrice, POSITION_FORMS, pluralUk } from '../utils/format'

/** Нижня панель на телефоні: сума завжди під пальцем, один тап до оформлення */
export function MobileCartBar() {
  const items = useCartItems()
  const total = useMemo(() => cartTotal(resolveLines(items)), [items])
  const hidden = useUI((s) => s.cartOpen || s.checkoutOpen || s.quickViewId !== null)
  const show = items.length > 0 && !hidden

  return (
    <AnimatePresence>
      {show && (
        <motion.div
          initial={{ y: '110%' }}
          animate={{ y: 0 }}
          exit={{ y: '110%' }}
          transition={{ duration: 0.3, ease: [0.23, 1, 0.32, 1] }}
          className="fixed inset-x-0 bottom-0 z-40 px-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] md:hidden"
        >
          <div className="flex items-center gap-3 rounded-[16px] bg-oxide p-2 pl-4 text-white" style={{ boxShadow: 'var(--lift-3)' }}>
            <button type="button" onClick={ui.openCart} className="min-w-0 flex-1 text-left" aria-label="Відкрити кошик">
              <span className="tnum block text-[17px] font-semibold">{formatPrice(total)}</span>
              <span className="tnum block text-[13px] text-white/65">
                {items.length} {pluralUk(items.length, POSITION_FORMS)} у кошику
              </span>
            </button>
            <button type="button" onClick={ui.openCheckout} className="btn btn-primary h-12">
              Оформити
            </button>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
