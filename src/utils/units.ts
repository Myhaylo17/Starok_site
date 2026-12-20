import type { Product } from '../types'
import { formatNumber } from './format'

/** Скільки штук в одиниці продажу — лише з наявних даних (unit, packInfo). */
export function piecesPerUnit(p: Product): number | null {
  if (p.unit === 'шт') return 1
  if (p.unit === '100 шт') return 100
  if (p.unit === 'кг') {
    const m = p.packInfo?.match(/^1\s*кг\s*≈\s*(\d+)\s*шт/)
    return m ? Number(m[1]) : null
  }
  return null
}

/** «≈ 1,09 ₴ за шт» для товарів, які продаються не поштучно */
export function perPieceHint(p: Product): string | null {
  if (p.unit === 'шт' || p.unit === 'м') return null
  const n = piecesPerUnit(p)
  if (!n) return null
  return `≈ ${formatNumber(p.price / n)} ₴ за шт`
}

/** Пояснення одиниці продажу простими словами */
export const UNIT_PHRASE: Record<Product['unit'], string> = {
  кг: 'за кг',
  '100 шт': 'за 100 шт',
  шт: 'за шт',
  м: 'за метр',
}

/** Скільки фізично отримає клієнт: «3 кг ≈ 297 шт», «2 × 100 шт = 200 шт» */
export function quantityPhrase(p: Product, qty: number): string {
  if (p.unit === 'кг') {
    const n = piecesPerUnit(p)
    return n ? `${qty} кг ≈ ${qty * n} шт` : `${qty} кг`
  }
  if (p.unit === '100 шт') return `${qty * 100} шт`
  if (p.unit === 'м') return `${qty} м`
  return `${qty} шт`
}
