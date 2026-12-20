import type { Order } from '../types'
import type { OrderStorage } from '../services/orderService'
import { createStore, useStore } from './createStore'

export interface Toast {
  id: number
  title: string
  description?: string
  tone: 'success' | 'info' | 'error'
  action?: { label: string; run: () => void }
}

export type ViewMode = 'bins' | 'table'

interface UIState {
  cartOpen: boolean
  checkoutOpen: boolean
  quickViewId: number | null
  mobileMenuOpen: boolean
  confirmedOrder: Order | null
  /** Шлях до файлу, куди сервер записав замовлення */
  confirmedStorage: OrderStorage | null
  toasts: Toast[]
  /** Лічильник «поштовхів» кошика: кожне додавання змушує іконку кошика відреагувати */
  cartBump: number
  view: ViewMode
}

const VIEW_KEY = 'starok_view'
const initialView = (): ViewMode => {
  try {
    return localStorage.getItem(VIEW_KEY) === 'table' ? 'table' : 'bins'
  } catch {
    return 'bins'
  }
}

export const uiStore = createStore<UIState>({
  cartOpen: false,
  checkoutOpen: false,
  quickViewId: null,
  mobileMenuOpen: false,
  confirmedOrder: null,
  confirmedStorage: null,
  toasts: [],
  cartBump: 0,
  view: initialView(),
})

let toastSeq = 0

export const ui = {
  openCart: () => uiStore.set((s) => ({ ...s, cartOpen: true, mobileMenuOpen: false, toasts: [] })),
  closeCart: () => uiStore.set((s) => ({ ...s, cartOpen: false })),
  openCheckout: () => uiStore.set((s) => ({ ...s, cartOpen: false, quickViewId: null, checkoutOpen: true, confirmedOrder: null, toasts: [] })),
  clearToasts: () => uiStore.set((s) => (s.toasts.length ? { ...s, toasts: [] } : s)),
  closeCheckout: () => uiStore.set((s) => ({ ...s, checkoutOpen: false, confirmedOrder: null, confirmedStorage: null })),
  confirmOrder: (order: Order, storage: OrderStorage | null) => uiStore.set((s) => ({ ...s, confirmedOrder: order, confirmedStorage: storage })),
  openQuickView: (id: number) => uiStore.set((s) => ({ ...s, quickViewId: id })),
  closeQuickView: () => uiStore.set((s) => ({ ...s, quickViewId: null })),
  toggleMobileMenu: (open?: boolean) => uiStore.set((s) => ({ ...s, mobileMenuOpen: open ?? !s.mobileMenuOpen })),
  bumpCart: () => uiStore.set((s) => ({ ...s, cartBump: s.cartBump + 1 })),
  setView: (view: ViewMode) => {
    try {
      localStorage.setItem(VIEW_KEY, view)
    } catch {
      /* ignore */
    }
    uiStore.set((s) => ({ ...s, view }))
  },
  toast(t: Omit<Toast, 'id'>) {
    const id = ++toastSeq
    uiStore.set((s) => ({ ...s, toasts: [...s.toasts.slice(-2), { ...t, id }] }))
    window.setTimeout(() => ui.dismissToast(id), t.action ? 5000 : 3200)
  },
  dismissToast: (id: number) => uiStore.set((s) => ({ ...s, toasts: s.toasts.filter((t) => t.id !== id) })),
}

export const useUI = <T,>(selector: (s: UIState) => T): T => useStore(uiStore, selector)
