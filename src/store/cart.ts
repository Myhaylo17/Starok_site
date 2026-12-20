import type { CartItem, Product } from '../types'
import { PRODUCT_BY_ID } from '../data/products'
import { createStore, useStore } from './createStore'
import { round2 } from '../utils/format'

const STORAGE_KEY = 'starok_cart_v2'
export const MAX_QTY = 9999

function load(): CartItem[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return []
    const parsed: unknown = JSON.parse(raw)
    if (!Array.isArray(parsed)) return []
    return parsed.filter(
      (i): i is CartItem =>
        typeof i === 'object' &&
        i !== null &&
        typeof (i as CartItem).productId === 'number' &&
        typeof (i as CartItem).qty === 'number' &&
        PRODUCT_BY_ID.has((i as CartItem).productId),
    )
  } catch {
    return []
  }
}

export const cartStore = createStore<CartItem[]>(load(), (items) => {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(items))
  } catch {
    /* сховище недоступне — кошик живе в пам’яті */
  }
})

// Синхронізація між вкладками
if (typeof window !== 'undefined') {
  window.addEventListener('storage', (e) => {
    if (e.key === STORAGE_KEY) cartStore.set(load())
  })
}

const clampQty = (q: number) => Math.max(1, Math.min(MAX_QTY, Math.floor(q) || 1))

export const cartActions = {
  add(productId: number, qty = 1) {
    cartStore.set((items) => {
      const existing = items.find((i) => i.productId === productId)
      if (existing) {
        return items.map((i) => (i.productId === productId ? { ...i, qty: clampQty(i.qty + qty) } : i))
      }
      return [...items, { productId, qty: clampQty(qty) }]
    })
  },
  setQty(productId: number, qty: number) {
    cartStore.set((items) => items.map((i) => (i.productId === productId ? { ...i, qty: clampQty(qty) } : i)))
  },
  remove(productId: number) {
    cartStore.set((items) => items.filter((i) => i.productId !== productId))
  },
  clear() {
    cartStore.set([])
  },
}

export interface CartLine {
  product: Product
  qty: number
  sum: number
}

export function resolveLines(items: readonly CartItem[]): CartLine[] {
  const lines: CartLine[] = []
  for (const i of items) {
    const product = PRODUCT_BY_ID.get(i.productId)
    if (product) lines.push({ product, qty: i.qty, sum: round2(product.price * i.qty) })
  }
  return lines
}

export const useCartItems = () => useStore(cartStore, (s) => s)
export const useCartQty = (productId: number) =>
  useStore(cartStore, (s) => s.find((i) => i.productId === productId)?.qty ?? 0)
export const useCartCount = () => useStore(cartStore, (s) => s.length)

export function cartTotal(lines: readonly CartLine[]): number {
  return round2(lines.reduce((acc, l) => acc + l.sum, 0))
}
