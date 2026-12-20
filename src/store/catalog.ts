import type { CatalogFilters, CategoryFilter, MultiFilterKey } from '../types'
import { DEFAULT_FILTERS } from '../utils/catalog'
import { createStore, useStore } from './createStore'

/* ── Синхронізація фільтрів з URL (?q=&cat=&din=&d=&cl=&cov=&unit=&min=&max=&sort=) ──
   Посилання з фільтрами можна надіслати колезі, а оновлення сторінки їх не скидає. */
const URL_KEYS: [keyof CatalogFilters, string][] = [
  ['standards', 'din'],
  ['diameters', 'd'],
  ['strengthClasses', 'cl'],
  ['coatings', 'cov'],
  ['units', 'unit'],
]

function readUrl(): CatalogFilters {
  if (typeof window === 'undefined') return DEFAULT_FILTERS
  const sp = new URLSearchParams(window.location.search)
  const list = (k: string) => sp.get(k)?.split(',').filter(Boolean) ?? []
  const num = (k: string) => {
    const v = sp.get(k)
    return v !== null && v !== '' && !Number.isNaN(Number(v)) ? Number(v) : null
  }
  const f: CatalogFilters = {
    ...DEFAULT_FILTERS,
    query: sp.get('q') ?? '',
    category: (sp.get('cat') as CategoryFilter | null) ?? 'all',
    sort: (sp.get('sort') as CatalogFilters['sort'] | null) ?? 'default',
    priceMin: num('min'),
    priceMax: num('max'),
  }
  for (const [key, param] of URL_KEYS) (f as unknown as Record<string, string[]>)[key] = list(param)
  return f
}

function writeUrl(f: CatalogFilters) {
  const sp = new URLSearchParams(window.location.search)
  const set = (k: string, v: string | null) => (v ? sp.set(k, v) : sp.delete(k))
  set('q', f.query.trim() || null)
  set('cat', f.category !== 'all' ? f.category : null)
  set('sort', f.sort !== 'default' ? f.sort : null)
  set('min', f.priceMin !== null ? String(f.priceMin) : null)
  set('max', f.priceMax !== null ? String(f.priceMax) : null)
  for (const [key, param] of URL_KEYS) set(param, (f[key] as string[]).join(',') || null)
  const qs = sp.toString()
  window.history.replaceState(window.history.state, '', `${window.location.pathname}${qs ? `?${qs}` : ''}${window.location.hash}`)
}

export const catalogStore = createStore<CatalogFilters>(readUrl(), writeUrl)

export const catalog = {
  set: (patch: Partial<CatalogFilters>) => catalogStore.set((s) => ({ ...s, ...patch })),
  setCategory: (category: CategoryFilter) => catalogStore.set((s) => ({ ...s, category })),
  toggle<K extends MultiFilterKey>(key: K, value: CatalogFilters[K][number]) {
    catalogStore.set((s) => {
      const arr = s[key] as Array<CatalogFilters[K][number]>
      const next = arr.includes(value) ? arr.filter((v) => v !== value) : [...arr, value]
      return { ...s, [key]: next }
    })
  },
  resetFilters: () =>
    catalogStore.set((s) => ({ ...DEFAULT_FILTERS, sort: s.sort })),
  resetAll: () => catalogStore.set(DEFAULT_FILTERS),
}

export const useCatalog = <T,>(selector: (s: CatalogFilters) => T): T => useStore(catalogStore, selector)

export function scrollToCatalog() {
  document.getElementById('catalog')?.scrollIntoView({ behavior: 'smooth', block: 'start' })
}

export function openCategory(id: CategoryFilter) {
  catalog.resetAll()
  catalog.setCategory(id)
  scrollToCatalog()
}

export function openStandard(standard: string) {
  catalog.resetAll()
  catalog.set({ standards: [standard] })
  scrollToCatalog()
}
