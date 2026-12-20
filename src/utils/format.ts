const priceFormatter = new Intl.NumberFormat('uk-UA', {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
})

/** 1736.59 → "1 736,59 ₴" */
export const formatPrice = (value: number): string => `${priceFormatter.format(value)} ₴`

/** Число без валюти, для моноширинних полів */
export const formatNumber = (value: number): string => priceFormatter.format(value)

export const round2 = (value: number): number => Math.round(value * 100) / 100

/** Українська множина: 1 товар, 2 товари, 5 товарів */
export function pluralUk(n: number, forms: readonly [string, string, string]): string {
  const mod10 = n % 10
  const mod100 = n % 100
  if (mod10 === 1 && mod100 !== 11) return forms[0]
  if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) return forms[1]
  return forms[2]
}

export const PRODUCT_FORMS = ['товар', 'товари', 'товарів'] as const
export const POSITION_FORMS = ['позиція', 'позиції', 'позицій'] as const

export const formatDateTime = (iso: string): string =>
  new Date(iso).toLocaleString('uk-UA', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
