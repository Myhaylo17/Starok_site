import { AnimatePresence, motion } from 'framer-motion'
import { ShoppingBag, Trash2 } from 'lucide-react'
import { useMemo } from 'react'
import { Drawer, CloseButton } from './Overlay'
import { QtyStepper } from './QtyStepper'
import { ProductPhoto, kindLine, sizeTitle } from './primitives'
import { cartActions, cartTotal, resolveLines, useCartItems, type CartLine } from '../store/cart'
import { ui, useUI } from '../store/ui'
import { scrollToCatalog } from '../store/catalog'
import { formatNumber, formatPrice, POSITION_FORMS, pluralUk } from '../utils/format'
import { quantityPhrase } from '../utils/units'

function removeWithUndo(l: CartLine) {
  cartActions.remove(l.product.id)
  ui.toast({
    tone: 'info',
    title: `${sizeTitle(l.product)} прибрано з кошика`,
    action: { label: 'Повернути', run: () => cartActions.add(l.product.id, l.qty) },
  })
}

function Line({ l }: { l: CartLine }) {
  return (
    <motion.li
      layout
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, x: 24, transition: { duration: 0.18 } }}
      transition={{ duration: 0.26, ease: [0.23, 1, 0.32, 1] }}
      className="card grid grid-cols-[64px_minmax(0,1fr)] gap-3 p-3"
    >
      <button type="button" onClick={() => ui.openQuickView(l.product.id)} className="flex size-16 items-center justify-center rounded-[8px] bg-label" style={{ boxShadow: 'var(--inset)' }} aria-label={`Деталі: ${l.product.name}`}>
        <ProductPhoto product={l.product} sizes="sm" className="size-14" />
      </button>
      <div className="min-w-0">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <p className="size-type text-[16px]">{sizeTitle(l.product)}</p>
            <p className="truncate text-[13px] text-zinc-600">
              {[l.product.standard, kindLine(l.product)].filter(Boolean).join(', ')}
            </p>
          </div>
          <button type="button" onClick={() => removeWithUndo(l)} className="btn-icon -mt-1.5 -mr-1.5 size-10 text-zinc-500 hover:text-err" aria-label={`Прибрати з кошика: ${l.product.name}`}>
            <Trash2 className="size-4" />
          </button>
        </div>
        <div className="mt-2 flex flex-wrap items-end justify-between gap-2">
          <QtyStepper value={l.qty} onChange={(v) => cartActions.setQty(l.product.id, v)} unit={l.product.unit} label={l.product.name} size="sm" />
          <div className="text-right">
            <p className="tnum text-[16px] font-semibold">{formatPrice(l.sum)}</p>
            <p className="tnum text-[12.5px] text-zinc-600">
              {quantityPhrase(l.product, l.qty)}, {formatNumber(l.product.price)} ₴ за {l.product.unit}
            </p>
          </div>
        </div>
      </div>
    </motion.li>
  )
}

export function CartDrawer() {
  const open = useUI((s) => s.cartOpen)
  const items = useCartItems()
  const lines = useMemo(() => resolveLines(items), [items])
  const total = cartTotal(lines)

  return (
    <Drawer open={open} onClose={ui.closeCart} label="Кошик">
      <div className="flex items-center justify-between px-5 pt-4 pb-3">
        <h2 className="font-display text-[22px] font-semibold tracking-[-0.03em]">
          Кошик{' '}
          {lines.length > 0 && (
            <span className="tnum text-[15px] font-medium tracking-normal text-zinc-600">
              {lines.length} {pluralUk(lines.length, POSITION_FORMS)}
            </span>
          )}
        </h2>
        <CloseButton onClose={ui.closeCart} />
      </div>

      {lines.length === 0 ? (
        <div className="flex flex-1 flex-col items-center justify-center px-8 pb-16 text-center">
          <span className="flex size-16 items-center justify-center rounded-full bg-zinc-100">
            <ShoppingBag className="size-7 text-zinc-500" />
          </span>
          <p className="mt-5 font-display text-[19px] font-semibold tracking-[-0.03em]">У кошику поки порожньо</p>
          <p className="mt-2 max-w-[32ch] text-[15px] text-zinc-600">Знайдіть потрібний розмір у каталозі й натисніть «В кошик».</p>
          <button
            type="button"
            className="btn btn-primary mt-6"
            data-autofocus
            onClick={() => {
              ui.closeCart()
              scrollToCatalog()
            }}
          >
            Перейти до каталогу
          </button>
        </div>
      ) : (
        <>
          <ul className="scroll-thin flex-1 space-y-2 overflow-y-auto overscroll-contain px-4 pb-4">
            <AnimatePresence initial={false}>
              {lines.map((l) => (
                <Line key={l.product.id} l={l} />
              ))}
            </AnimatePresence>
          </ul>
          <div className="border-t bg-label px-5 pt-4 pb-[max(1.25rem,env(safe-area-inset-bottom))]" style={{ borderColor: 'var(--line)' }}>
            <div className="flex items-baseline justify-between">
              <span className="text-[15px] text-zinc-700">Разом за товари</span>
              <span className="tnum text-[26px] font-semibold tracking-[-0.01em]">{formatPrice(total)}</span>
            </div>
            <p className="mt-1 text-[13.5px] text-zinc-600">Доставка за тарифом перевізника. Вагу й суму менеджер підтвердить телефоном до відправлення.</p>
            <button type="button" className="btn btn-primary mt-4 h-12 w-full text-[16px]" onClick={ui.openCheckout}>
              Оформити замовлення
            </button>
            <button type="button" className="btn btn-quiet mt-3 w-full" onClick={ui.closeCart}>
              Продовжити покупки
            </button>
          </div>
        </>
      )}
    </Drawer>
  )
}
