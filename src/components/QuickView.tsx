import { useMemo, useState, type ReactNode } from 'react'
import { Modal } from './Overlay'
import { AddToCartButton } from './AddToCartButton'
import { QtyStepper } from './QtyStepper'
import { BinLabel, CoatingSwatch, Price, ProductPhoto, StrengthMark, sizeTitle } from './primitives'
import { CATEGORY_LABEL, PRODUCTS, PRODUCT_BY_ID } from '../data/products'
import { ui, useUI } from '../store/ui'
import { useCartQty } from '../store/cart'
import { formatPrice } from '../utils/format'
import { quantityPhrase } from '../utils/units'
import type { Product } from '../types'

/** Інші розміри того самого виробу (однаковий опис і категорія) */
function siblingsOf(p: Product): Product[] {
  return PRODUCTS.filter((x) => x.category === p.category && x.description === p.description).sort((a, b) => a.price - b.price)
}

function Body({ product }: { product: Product }) {
  const [qty, setQty] = useState(1)
  const inCart = useCartQty(product.id)
  const siblings = useMemo(() => siblingsOf(product), [product])

  const specs: [string, ReactNode][] = [
    ['Артикул', <span className="tnum">{product.sku}</span>],
    ['Категорія', CATEGORY_LABEL[product.category]],
    ...(product.standard ? [['Стандарт', product.standard] as [string, ReactNode]] : []),
    ...(product.size ? [['Типорозмір', <span className="size-type text-[15px]">{product.size}</span>] as [string, ReactNode]] : []),
    ...(product.strengthClass ? [['Клас міцності', <StrengthMark value={product.strengthClass} size="sm" />] as [string, ReactNode]] : []),
    ['Покриття', <CoatingSwatch coating={product.coating} />],
    ...(product.packInfo ? [['Фасування', product.packInfo] as [string, ReactNode]] : []),
    ['Продається', `за ${product.unit === 'м' ? 'метр' : product.unit}`],
  ]

  return (
    <div className="grid md:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)]">
      <div className="bg-zinc-100 p-4 sm:p-6">
        <div className="flex aspect-square items-center justify-center rounded-[12px] bg-label">
          <ProductPhoto product={product} className="h-[82%] w-[82%]" />
        </div>
        <div className="mt-3">
          <BinLabel product={product} size="lg" />
        </div>
      </div>

      <div className="flex flex-col p-5 sm:p-8">
        <h2 className="pr-12 text-[20px] leading-snug font-semibold">{product.name}</h2>
        <p className="mt-3 text-[15px] leading-relaxed text-zinc-700">{product.description}</p>

        {siblings.length > 1 && (
          <div className="mt-5">
            <p className="text-[14px] font-medium">Інші розміри</p>
            <div className="mt-2 flex flex-wrap gap-1.5" role="radiogroup" aria-label="Інші розміри">
              {siblings.map((s) => {
                const on = s.id === product.id
                return (
                  <button
                    key={s.id}
                    type="button"
                    role="radio"
                    aria-checked={on}
                    onClick={() => ui.openQuickView(s.id)}
                    className={`size-type h-10 rounded-ctl px-3 text-[14px] transition-[background-color,box-shadow,color] duration-150 ${on ? 'bg-oxide text-white' : 'bg-zinc-100 hover:bg-zinc-150'}`}
                    style={on ? undefined : { boxShadow: 'var(--inset)' }}
                  >
                    {sizeTitle(s)}
                  </button>
                )
              })}
            </div>
          </div>
        )}

        <dl className="mt-6 divide-y divide-[var(--line)] border-y text-[14.5px]" style={{ borderColor: 'var(--line)' }}>
          {specs.map(([k, v]) => (
            <div key={k} className="flex min-h-11 items-center justify-between gap-4 py-1.5">
              <dt className="text-zinc-600">{k}</dt>
              <dd className="text-right font-medium">{v}</dd>
            </div>
          ))}
        </dl>

        <div className="mt-6">
          <Price product={product} size="lg" />
        </div>
        <div className="mt-4 flex flex-wrap items-center gap-2">
          <QtyStepper value={qty} onChange={setQty} unit={product.unit} label={product.name} />
          <AddToCartButton product={product} qty={qty} className="h-11 min-w-40 flex-1" />
        </div>
        <p className="tnum mt-3 text-[14px] text-zinc-700" aria-live="polite">
          {quantityPhrase(product, qty)} за {formatPrice(product.price * qty)}
          {inCart > 0 && <span className="text-bin">. У кошику вже {quantityPhrase(product, inCart)}</span>}
        </p>
        {inCart > 0 && (
          <button type="button" className="btn btn-secondary mt-4 self-start" onClick={ui.openCheckout}>
            Перейти до оформлення
          </button>
        )}
      </div>
    </div>
  )
}

export function QuickView() {
  const id = useUI((s) => s.quickViewId)
  const product = id !== null ? PRODUCT_BY_ID.get(id) : undefined
  return (
    <Modal open={Boolean(product)} onClose={ui.closeQuickView} label={product ? `Товар: ${product.name}` : 'Товар'} size="lg">
      {product && <Body key={product.id} product={product} />}
    </Modal>
  )
}
