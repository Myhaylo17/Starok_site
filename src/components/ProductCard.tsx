import { motion } from 'framer-motion'
import { memo, useState } from 'react'
import type { Product } from '../types'
import { useCartQty } from '../store/cart'
import { ui } from '../store/ui'
import { quantityPhrase } from '../utils/units'
import { AddToCartButton } from './AddToCartButton'
import { BinLabel, CoatingSwatch, Price, ProductPhoto, StrengthMark, kindLine, sizeTitle } from './primitives'
import { QtyStepper } from './QtyStepper'
import { formatNumber } from '../utils/format'

const EASE = [0.23, 1, 0.32, 1] as const

function InCartNote({ product }: { product: Product }) {
  const q = useCartQty(product.id)
  if (!q) return null
  return (
    <p className="tnum text-[13px] font-medium text-bin" role="status">
      У кошику: {quantityPhrase(product, q)}
    </p>
  )
}

/** Складський лоток: фото на білому, етикетка з типорозміром, ціна за одиницю, кількість і кнопка */
export const ProductCard = memo(function ProductCard({ product, index }: { product: Product; index: number }) {
  const [qty, setQty] = useState(1)
  const open = () => ui.openQuickView(product.id)

  return (
    <motion.article
      layout="position"
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0, transition: { duration: 0.32, ease: EASE, delay: Math.min(index, 8) * 0.03 } }}
      exit={{ opacity: 0, scale: 0.97, transition: { duration: 0.16 } }}
      className="bin group grid grid-cols-[92px_minmax(0,1fr)] gap-2 p-2 sm:grid-cols-1"
      aria-labelledby={`p-${product.id}`}
    >
      <button
        type="button"
        onClick={open}
        className="relative row-span-1 flex aspect-square items-center justify-center overflow-hidden rounded-[8px] bg-label sm:aspect-[4/3] sm:rounded-[6px]"
        aria-label={`Деталі: ${product.name}`}
      >
        <ProductPhoto product={product} className="h-[86%] w-[86%] transition-transform duration-500 ease-[var(--ease-out-snap)] group-hover:scale-[1.04]" />
        <span className="absolute right-2 bottom-2 hidden rounded-[5px] bg-oxide/85 px-2 py-1 text-[12px] font-medium text-white opacity-0 transition-opacity duration-200 group-hover:opacity-100 sm:block">
          Деталі
        </span>
      </button>

      <div className="flex min-w-0 flex-col gap-2">
        <BinLabel product={product} />
        <h3 id={`p-${product.id}`} className="px-1 text-[14px] leading-snug text-zinc-700">
          <button type="button" onClick={open} className="text-left underline-offset-4 hover:text-bin hover:underline" title={product.name}>
            {kindLine(product)}
          </button>
        </h3>
      </div>

      <div className="col-span-2 flex flex-col gap-3 px-1 pt-1 pb-1 sm:col-span-1">
        <div className="flex items-end justify-between gap-3">
          <Price product={product} />
          {product.packInfo && !product.packInfo.startsWith('1 кг') && <p className="text-right text-[12px] leading-tight text-zinc-600">{product.packInfo}</p>}
        </div>
        <div className="flex items-center gap-2">
          <QtyStepper value={qty} onChange={setQty} unit={product.unit} label={product.name} size="sm" />
          <AddToCartButton product={product} qty={qty} className="h-10 flex-1 px-3.5" />
        </div>
        <InCartNote product={product} />
      </div>
    </motion.article>
  )
})

/** Рядок специфікації — режим «Таблиця» для закупівельника */
export const ProductRow = memo(function ProductRow({ product }: { product: Product }) {
  const [qty, setQty] = useState(1)
  const inCart = useCartQty(product.id)
  return (
    <tr className={`group transition-colors ${inCart ? 'bg-mustard-wash/50' : 'hover:bg-zinc-50'}`}>
      <td className="py-2 pr-2 pl-3">
        <button type="button" onClick={() => ui.openQuickView(product.id)} className="flex size-12 items-center justify-center rounded-[6px] bg-label" aria-label={`Деталі: ${product.name}`}>
          <ProductPhoto product={product} sizes="sm" className="size-10" />
        </button>
      </td>
      <td className="py-2 pr-3">
        <button type="button" onClick={() => ui.openQuickView(product.id)} className="text-left">
          <span className="size-type block text-[16px] whitespace-nowrap">{sizeTitle(product)}</span>
          <span className="block max-w-[34ch] text-[13px] leading-snug text-zinc-600">{kindLine(product)}</span>
        </button>
      </td>
      <td className="hidden py-2 pr-3 text-[14px] whitespace-nowrap md:table-cell">{product.standard ?? <span className="text-zinc-400">—</span>}</td>
      <td className="hidden py-2 pr-3 lg:table-cell">{product.strengthClass ? <StrengthMark value={product.strengthClass} size="sm" /> : <span className="text-zinc-400">—</span>}</td>
      <td className="hidden py-2 pr-3 text-[14px] whitespace-nowrap xl:table-cell">
        <CoatingSwatch coating={product.coating} />
      </td>
      <td className="py-2 pr-3 text-right whitespace-nowrap">
        <span className="tnum block text-[16px] font-semibold">{formatNumber(product.price)} ₴</span>
        <span className="block text-[13px] text-zinc-600">за {product.unit}</span>
      </td>
      <td className="py-2 pr-3">
        <div className="flex items-center justify-end gap-2">
          <QtyStepper value={qty} onChange={setQty} unit={product.unit} label={product.name} size="sm" />
          <AddToCartButton product={product} qty={qty} className="h-10 px-3.5" />
        </div>
      </td>
    </tr>
  )
})
