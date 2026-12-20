import { useState } from 'react'
import type { Coating, Product } from '../types'
import { formatNumber } from '../utils/format'
import { UNIT_PHRASE, perPieceHint } from '../utils/units'

/** Маркування класу міцності, як вибите на головці болта */
export function StrengthMark({ value, size = 'md' }: { value: string; size?: 'sm' | 'md' }) {
  const box = size === 'sm' ? 'size-8 text-[9.5px]' : 'size-10 text-[11px]'
  return (
    <span
      className={`inline-flex shrink-0 items-center justify-center rounded-full font-display font-semibold tracking-[-0.02em] text-oxide ${box}`}
      style={{ boxShadow: 'inset 0 0 0 1.5px var(--color-oxide), inset 0 0 0 4px var(--color-label), inset 0 0 0 5px rgb(26 29 32 / 0.18)' }}
      title={`Клас міцності ${value}`}
    >
      <span className="sr-only">Клас міцності </span>
      {value}
    </span>
  )
}

const METAL: Record<Coating | 'none', string> = {
  Цинк: 'var(--metal-zinc)',
  'Жовтий цинк': 'var(--metal-yellow)',
  Оксидоване: 'var(--metal-oxide)',
  none: 'var(--metal-plain)',
}

/** Зразок покриття: кружечок металу + назва */
export function CoatingSwatch({ coating, withLabel = true, className = '' }: { coating?: Coating; withLabel?: boolean; className?: string }) {
  return (
    <span className={`inline-flex items-center gap-1.5 ${className}`}>
      <span className="size-3.5 shrink-0 rounded-full" style={{ background: METAL[coating ?? 'none'], boxShadow: 'inset 0 0 0 1px rgb(26 29 32 / 0.25)' }} aria-hidden="true" />
      {withLabel && <span>{coating ?? 'Не вказано'}</span>}
    </span>
  )
}

/** Типорозмір як головний текст. Для товарів без розміру — короткий стандарт/назва. */
export function sizeTitle(p: Product): string {
  return p.size ?? p.standard ?? p.name
}

/** Опис під типорозміром: стандарт або категорія-уточнення з назви */
const kindCache = new WeakMap<Product, string>()

export function kindLine(p: Product): string {
  const hit = kindCache.get(p)
  if (hit) return hit
  // Назва без стандарту й розміру: «Болт з шестигранною головкою»
  const stripped = p.name
    .replace(/DIN\s?\d+\s?[A-Z]?/gi, '')
    .replace(/[МM]?\d+([,.]\d+)?\s*[хx×]\s*\d+([,.]\d+)?(\/\d+)?/g, '')
    .replace(/\([^)]*\d[^)]*\)/g, '')
    .replace(/,?\s*кл\.?\s*\d+[.,]\d+/gi, '')
    .replace(/,?\s*(оц\.?|оксид|ж\/ц|О)\s*$/i, '')
    .replace(/\s+\d+\s*$/, '')
    .replace(/"([^"]+)"/g, '«$1»')
    .replace(/\s{2,}/g, ' ')
    .replace(/[\s,]+$/g, '')
    .trim()
  const kind = stripped.length > 3 ? stripped : p.name
  const out = kind.charAt(0).toUpperCase() + kind.slice(1).toLowerCase().replace(/din/g, 'DIN').replace(/torx/g, 'TORX').replace(/м(\d)/g, 'М$1')
  kindCache.set(p, out)
  return out
}

/** Етикетка лотка: розмір великим шрифтом, стандарт і покриття, вибитий клас */
export function BinLabel({ product, size = 'md' }: { product: Product; size?: 'sm' | 'md' | 'lg' }) {
  const title = sizeTitle(product)
  const titleCls = size === 'lg' ? 'text-[34px] sm:text-[40px]' : size === 'sm' ? 'text-[17px]' : title.length > 9 ? 'text-[19px]' : 'text-[23px]'
  return (
    <div className={`label-slot flex items-center gap-3 ${size === 'sm' ? 'px-3 py-2' : 'px-3.5 py-3'}`}>
      <div className="min-w-0 flex-1">
        <p className={`size-type truncate ${titleCls}`} translate="no">
          {title}
        </p>
        <p className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-0.5 text-[13px] font-medium text-zinc-600">
          {product.standard && <span className="text-oxide">{product.standard}</span>}
          {product.coating && <CoatingSwatch coating={product.coating} />}
          {!product.standard && !product.coating && <span>{product.packInfo ?? `продається за ${product.unit === 'м' ? 'метр' : product.unit}`}</span>}
        </p>
      </div>
      {product.strengthClass && <StrengthMark value={product.strengthClass} size={size === 'sm' ? 'sm' : 'md'} />}
    </div>
  )
}

/** Ціна за одиницю продажу + підказка «≈ за шт» */
export function Price({ product, size = 'md' }: { product: Product; size?: 'md' | 'lg' }) {
  const hint = perPieceHint(product)
  return (
    <div className="min-w-0">
      <p className="flex items-baseline gap-1.5 whitespace-nowrap">
        <span className={`tnum font-semibold tracking-[-0.01em] ${size === 'lg' ? 'text-[30px]' : 'text-[21px]'}`}>{formatNumber(product.price)}&nbsp;₴</span>
        <span className="text-[14px] text-zinc-600">{UNIT_PHRASE[product.unit]}</span>
      </p>
      {hint && <p className="tnum text-[13px] text-zinc-600">{hint}</p>}
    </div>
  )
}

/** Фото товару на білому, з резервом місця (без CLS) і заглушкою */
export function ProductPhoto({ product, className = '', sizes = 'lg' }: { product: Product; className?: string; sizes?: 'sm' | 'lg' }) {
  const [failed, setFailed] = useState(false)
  const [loaded, setLoaded] = useState(false)
  if (failed) {
    return (
      <span className={`flex items-center justify-center text-zinc-400 ${className}`}>
        <svg viewBox="0 0 48 48" className={sizes === 'sm' ? 'size-7' : 'size-14'} aria-hidden="true">
          <path d="M24 6l15.6 9v18L24 42 8.4 33V15z" fill="none" stroke="currentColor" strokeWidth="2" />
          <circle cx="24" cy="24" r="6" fill="none" stroke="currentColor" strokeWidth="2" />
        </svg>
      </span>
    )
  }
  return (
    <img
      src={product.image}
      alt={sizes === 'sm' ? '' : product.name}
      width={sizes === 'sm' ? 96 : 480}
      height={sizes === 'sm' ? 96 : 480}
      loading="lazy"
      decoding="async"
      onLoad={() => setLoaded(true)}
      onError={() => setFailed(true)}
      className={`object-contain mix-blend-multiply transition-opacity duration-300 ${loaded ? 'opacity-100' : 'opacity-0'} ${className}`}
    />
  )
}
