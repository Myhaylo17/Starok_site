import { AnimatePresence, motion } from 'framer-motion'
import { Check, ChevronDown, LayoutGrid, PackageSearch, RotateCcw, Rows3, SlidersHorizontal, X } from 'lucide-react'
import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react'
import { CATEGORIES, CATEGORY_LABEL, PRODUCTS } from '../data/products'
import { CONTACTS } from '../data/company'
import { ProductCard, ProductRow } from '../components/ProductCard'
import { CoatingSwatch } from '../components/primitives'
import { Drawer, CloseButton } from '../components/Overlay'
import { TelegramIcon } from '../components/ContactIcons'
import { catalog, useCatalog } from '../store/catalog'
import { ui, useUI, type ViewMode } from '../store/ui'
import { activeFilterCount, applyFilters, buildFacets } from '../utils/catalog'
import { PRODUCT_FORMS, pluralUk } from '../utils/format'
import type { CatalogFilters, CategoryFilter, MultiFilterKey, SortMode } from '../types'
import { useDebounce } from '../hooks/useDebounce'

const PAGE = 12

const SORTS: { value: SortMode; label: string }[] = [
  { value: 'default', label: 'Спершу найточніші' },
  { value: 'price-asc', label: 'Спершу дешевші' },
  { value: 'price-desc', label: 'Спершу дорожчі' },
  { value: 'name-asc', label: 'За назвою, А–Я' },
  { value: 'name-desc', label: 'За назвою, Я–А' },
]

/* ── Категорії: один раз на сторінці, як фасади лотків на стелажі ───────────── */
function CategoryIndex({ filters }: { filters: CatalogFilters }) {
  const counts = useMemo(() => {
    const base = applyFilters(PRODUCTS, filters, true)
    const map = new Map<CategoryFilter, number>([['all', base.length]])
    for (const p of base) map.set(p.category, (map.get(p.category) ?? 0) + 1)
    return map
  }, [filters])
  const tabs: { id: CategoryFilter; label: string; hint: string }[] = [{ id: 'all', label: 'Усі товари', hint: 'Весь онлайн-асортимент' }, ...CATEGORIES]

  return (
    <div className="no-scrollbar -mx-4 overflow-x-auto px-4 sm:mx-0 sm:px-0">
      <div role="radiogroup" aria-label="Категорія" className="flex min-w-max gap-2 sm:grid sm:min-w-0 sm:grid-cols-4 lg:grid-cols-8">
        {tabs.map((t) => {
          const active = filters.category === t.id
          const count = counts.get(t.id) ?? 0
          return (
            <button
              key={t.id}
              role="radio"
              type="button"
              aria-checked={active}
              onClick={() => catalog.setCategory(t.id)}
              title={t.hint}
              className={`group relative flex w-[148px] flex-col items-start rounded-[12px] px-3.5 pt-3 pb-3 text-left transition-[background-color,box-shadow,transform] duration-200 active:scale-[0.98] sm:w-auto ${
                active ? 'bg-oxide text-white' : 'bg-label text-oxide hover:bg-white'
              } ${count === 0 && !active ? 'opacity-55' : ''}`}
              style={{ boxShadow: active ? 'none' : 'var(--lift-1)' }}
            >
              <span className="font-display text-[15px] font-semibold tracking-[-0.03em]">{t.label}</span>
              <span className={`tnum mt-0.5 text-[13px] ${active ? 'text-white/70' : 'text-zinc-600'}`}>
                {count} {pluralUk(count, ['позиція', 'позиції', 'позицій'])}
              </span>
            </button>
          )
        })}
      </div>
    </div>
  )
}

/* ── Фільтри ──────────────────────────────────────────── */
function Group({ title, children, count }: { title: string; children: ReactNode; count?: number }) {
  return (
    <fieldset className="border-t px-4 py-4" style={{ borderColor: 'var(--line)' }}>
      <legend className="float-left mb-3 flex w-full items-center justify-between text-[14px] font-semibold">
        {title}
        {count ? <span className="tnum rounded-full bg-mustard px-2 py-0.5 text-[12px] font-semibold text-oxide">{count}</span> : null}
      </legend>
      <div className="clear-both">{children}</div>
    </fieldset>
  )
}

/** Клітинка-перемикач: діаметри, класи, стандарти — як таблиця розмірів */
function Cell({ checked, onChange, children }: { checked: boolean; onChange: () => void; children: ReactNode }) {
  return (
    <label
      className={`relative flex h-10 cursor-pointer items-center justify-center gap-1 rounded-ctl px-1.5 text-[14px] font-medium transition-[background-color,box-shadow,color] duration-150 select-none has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-mustard-ink ${
        checked ? 'bg-mustard-wash text-oxide' : 'bg-zinc-100 text-oxide hover:bg-zinc-150'
      }`}
      style={{ boxShadow: checked ? 'inset 0 0 0 1.5px var(--color-mustard-deep)' : 'var(--inset)' }}
    >
      <input type="checkbox" className="sr-only" checked={checked} onChange={onChange} />
      {children}
    </label>
  )
}

function Row({ checked, onChange, children }: { checked: boolean; onChange: () => void; children: ReactNode }) {
  return (
    <label className="group flex min-h-10 cursor-pointer items-center gap-2.5 rounded-ctl px-1 text-[14px] select-none hover:bg-zinc-100 has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-mustard-ink">
      <input type="checkbox" className="sr-only" checked={checked} onChange={onChange} />
      <span className={`flex size-5 shrink-0 items-center justify-center rounded-[5px] transition-colors ${checked ? 'bg-mustard text-oxide' : 'bg-label'}`} style={{ boxShadow: checked ? 'none' : 'inset 0 0 0 1.5px var(--color-zinc-400)' }}>
        {checked && <Check className="size-3.5" strokeWidth={3.2} />}
      </span>
      {children}
    </label>
  )
}

function PriceRange({ filters, range }: { filters: CatalogFilters; range: [number, number] }) {
  const [min, setMin] = useState(filters.priceMin?.toString() ?? '')
  const [max, setMax] = useState(filters.priceMax?.toString() ?? '')
  const dMin = useDebounce(min, 350)
  const dMax = useDebounce(max, 350)

  useEffect(() => {
    setMin(filters.priceMin?.toString() ?? '')
    setMax(filters.priceMax?.toString() ?? '')
  }, [filters.priceMin, filters.priceMax])

  useEffect(() => {
    const toNum = (v: string) => (v.trim() === '' || Number.isNaN(Number(v)) ? null : Number(v))
    const nextMin = toNum(dMin)
    const nextMax = toNum(dMax)
    if (nextMin !== filters.priceMin || nextMax !== filters.priceMax) catalog.set({ priceMin: nextMin, priceMax: nextMax })
  }, [dMin, dMax])

  return (
    <div className="grid grid-cols-2 gap-2">
      <label>
        <span className="mb-1 block text-[13px] text-zinc-600">Від, ₴</span>
        <input inputMode="decimal" className="field tnum h-10 text-[15px]" placeholder={String(range[0])} value={min} onChange={(e) => setMin(e.target.value.replace(/[^\d.]/g, ''))} />
      </label>
      <label>
        <span className="mb-1 block text-[13px] text-zinc-600">До, ₴</span>
        <input inputMode="decimal" className="field tnum h-10 text-[15px]" placeholder={String(range[1])} value={max} onChange={(e) => setMax(e.target.value.replace(/[^\d.]/g, ''))} />
      </label>
    </div>
  )
}

function FilterPanel({ filters, onClose }: { filters: CatalogFilters; onClose?: () => void }) {
  const scope = useMemo(() => (filters.category === 'all' ? PRODUCTS : PRODUCTS.filter((p) => p.category === filters.category)), [filters.category])
  const facets = useMemo(() => buildFacets(scope), [scope])
  const total = activeFilterCount(filters)
  const sel = (key: MultiFilterKey) => (filters[key] as string[]).length

  return (
    <div>
      <div className="flex h-14 items-center justify-between px-4">
        <span className="flex items-center gap-2 text-[16px] font-semibold">
          <SlidersHorizontal className="size-4 text-zinc-500" />
          Фільтри
        </span>
        <button type="button" onClick={catalog.resetFilters} disabled={total === 0} className="flex h-9 items-center gap-1.5 rounded-ctl px-2 text-[14px] font-medium text-bin hover:bg-bin-wash disabled:invisible">
          <RotateCcw className="size-3.5" />
          Скинути
        </button>
        {onClose && <CloseButton onClose={onClose} className="-mr-2" />}
      </div>

      {facets.diameters.length > 0 && (
        <Group title="Діаметр різьби" count={sel('diameters')}>
          <div className="grid grid-cols-4 gap-1.5">
            {facets.diameters.map((d) => (
              <Cell key={d} checked={filters.diameters.includes(d)} onChange={() => catalog.toggle('diameters', d)}>
                <span className="tnum">{d}</span>
              </Cell>
            ))}
          </div>
        </Group>
      )}

      {facets.standards.length > 0 && (
        <Group title="Стандарт" count={sel('standards')}>
          <div className="grid grid-cols-2 gap-1.5">
            {facets.standards.map((s) => (
              <Cell key={s} checked={filters.standards.includes(s)} onChange={() => catalog.toggle('standards', s)}>
                <span className="tnum">{s}</span>
              </Cell>
            ))}
          </div>
        </Group>
      )}

      {facets.strengthClasses.length > 0 && (
        <Group title="Клас міцності" count={sel('strengthClasses')}>
          <div className="grid grid-cols-3 gap-1.5">
            {facets.strengthClasses.map((c) => (
              <Cell key={c} checked={filters.strengthClasses.includes(c)} onChange={() => catalog.toggle('strengthClasses', c)}>
                <span className="tnum">{c}</span>
              </Cell>
            ))}
          </div>
        </Group>
      )}

      {facets.coatings.length > 0 && (
        <Group title="Покриття" count={sel('coatings')}>
          {facets.coatings.map((c) => (
            <Row key={c} checked={filters.coatings.includes(c)} onChange={() => catalog.toggle('coatings', c)}>
              <CoatingSwatch coating={c} />
            </Row>
          ))}
        </Group>
      )}

      <Group title="Як продається" count={sel('units')}>
        {facets.units.map((u) => (
          <Row key={u} checked={filters.units.includes(u)} onChange={() => catalog.toggle('units', u)}>
            за {u === 'м' ? 'метр' : u}
          </Row>
        ))}
      </Group>

      <Group title="Ціна за одиницю" count={(filters.priceMin !== null ? 1 : 0) + (filters.priceMax !== null ? 1 : 0)}>
        <PriceRange filters={filters} range={facets.priceRange} />
      </Group>
    </div>
  )
}

interface Chip {
  key: string
  label: string
  remove: () => void
}

function activeChips(f: CatalogFilters): Chip[] {
  const chips: Chip[] = []
  if (f.query.trim()) chips.push({ key: 'q', label: `«${f.query.trim()}»`, remove: () => catalog.set({ query: '' }) })
  if (f.category !== 'all') chips.push({ key: 'cat', label: CATEGORY_LABEL[f.category], remove: () => catalog.setCategory('all') })
  const multi: [MultiFilterKey, (v: string) => string][] = [
    ['diameters', (v) => v],
    ['standards', (v) => v],
    ['strengthClasses', (v) => `клас ${v}`],
    ['coatings', (v) => v],
    ['units', (v) => `за ${v}`],
  ]
  for (const [key, fmt] of multi) for (const v of f[key] as string[]) chips.push({ key: `${key}-${v}`, label: fmt(v), remove: () => catalog.toggle(key, v as never) })
  if (f.priceMin !== null || f.priceMax !== null) chips.push({ key: 'price', label: `${f.priceMin ?? 0}–${f.priceMax ?? '∞'} ₴`, remove: () => catalog.set({ priceMin: null, priceMax: null }) })
  return chips
}

function ViewToggle({ view }: { view: ViewMode }) {
  const opts: { v: ViewMode; label: string; icon: typeof Rows3 }[] = [
    { v: 'bins', label: 'Картки', icon: LayoutGrid },
    { v: 'table', label: 'Таблиця', icon: Rows3 },
  ]
  return (
    <div role="radiogroup" aria-label="Вигляд каталогу" className="hidden rounded-[10px] bg-zinc-100 p-0.5 md:flex" style={{ boxShadow: 'var(--inset)' }}>
      {opts.map((o) => (
        <button
          key={o.v}
          type="button"
          role="radio"
          aria-checked={view === o.v}
          onClick={() => ui.setView(o.v)}
          className={`flex h-10 items-center gap-1.5 rounded-ctl px-3 text-[14px] font-medium transition-[background-color,color] duration-150 ${view === o.v ? 'bg-label text-oxide' : 'text-zinc-600 hover:text-oxide'}`}
          style={view === o.v ? { boxShadow: 'var(--lift-1)' } : undefined}
        >
          <o.icon className="size-4" />
          {o.label}
        </button>
      ))}
    </div>
  )
}

function EmptyState() {
  return (
    <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="card flex flex-col items-center px-6 py-14 text-center">
      <PackageSearch className="size-10 text-zinc-500" strokeWidth={1.5} />
      <h3 className="mt-5 font-display text-[22px] font-semibold tracking-[-0.03em]">Такої позиції онлайн немає</h3>
      <p className="mt-2 max-w-[50ch] text-[15px] text-zinc-600">
        На сайті показана частина складу, а всього там понад 5000 позицій. Скиньте фільтри або напишіть, що шукаєте, і менеджер перевірить наявність.
      </p>
      <div className="mt-6 flex flex-wrap justify-center gap-2">
        <button type="button" className="btn btn-secondary" onClick={catalog.resetAll}>
          <RotateCcw className="size-4" />
          Скинути фільтри
        </button>
        <a className="btn btn-primary" href={CONTACTS.telegram} target="_blank" rel="noopener noreferrer">
          <TelegramIcon />
          Запитати в Telegram
        </a>
      </div>
    </motion.div>
  )
}

export function Catalog() {
  const filters = useCatalog((s) => s)
  const view = useUI((s) => s.view)
  const [limit, setLimit] = useState(PAGE)
  const [mobileFilters, setMobileFilters] = useState(false)
  const closeMobileFilters = useCallback(() => setMobileFilters(false), [])

  const list = useMemo(() => applyFilters(PRODUCTS, filters), [filters])
  const visible = list.slice(0, limit)
  const filterCount = activeFilterCount(filters)
  const chips = activeChips(filters)

  useEffect(() => setLimit(PAGE), [filters])

  return (
    <section id="catalog" className="relative bg-zinc-100 py-16 lg:py-24" aria-labelledby="catalog-title">
      <div className="wrap">
        <div className="flex flex-wrap items-end justify-between gap-x-8 gap-y-3">
          <h2 id="catalog-title" className="h-section">
            Каталог
          </h2>
          <p className="max-w-[56ch] text-[15px] text-zinc-600">
            Онлайн {PRODUCTS.length} {pluralUk(PRODUCTS.length, ['позиція', 'позиції', 'позицій'])}, на складі понад 5000. Шукайте за діаметром, стандартом або класом міцності.
          </p>
        </div>

        <div className="mt-8">
          <CategoryIndex filters={filters} />
        </div>

        <div className="mt-6 grid gap-6 lg:grid-cols-[264px_minmax(0,1fr)]">
          <aside className="hidden lg:block" aria-label="Фільтри каталогу">
            <div className="card scroll-thin sticky top-[calc(var(--header-h)+16px)] max-h-[calc(100dvh-var(--header-h)-32px)] overflow-y-auto">
              <FilterPanel filters={filters} />
            </div>
          </aside>

          <div className="min-w-0">
            <div className="mb-4 flex flex-wrap items-center gap-2">
              <button type="button" className="btn btn-secondary lg:hidden" onClick={() => {
                  ui.clearToasts()
                  setMobileFilters(true)
                }}>
                <SlidersHorizontal className="size-4" />
                Фільтри
                {filterCount > 0 && <span className="tnum rounded-full bg-mustard px-2 py-0.5 text-[12px] text-oxide">{filterCount}</span>}
              </button>
              <p className="mr-auto text-[15px] text-zinc-700" aria-live="polite">
                Знайдено <span className="tnum font-semibold text-oxide">{list.length}</span> {pluralUk(list.length, PRODUCT_FORMS)}
              </p>
              <label className="relative flex items-center">
                <span className="sr-only">Порядок</span>
                <select
                  value={filters.sort}
                  onChange={(e) => catalog.set({ sort: e.target.value as SortMode })}
                  className="h-11 appearance-none rounded-ctl bg-label pr-9 pl-3.5 text-[14px] font-medium text-oxide outline-none focus-visible:outline-2 focus-visible:outline-mustard-ink"
                  style={{ boxShadow: 'var(--lift-1)' }}
                >
                  {SORTS.map((s) => (
                    <option key={s.value} value={s.value}>
                      {s.label}
                    </option>
                  ))}
                </select>
                <ChevronDown className="pointer-events-none absolute right-3 size-4 text-zinc-500" />
              </label>
              <ViewToggle view={view} />
            </div>

            <AnimatePresence initial={false}>
              {chips.length > 0 && (
                <motion.div initial={{ opacity: 0, y: -4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="mb-4 flex flex-wrap items-center gap-1.5" aria-label="Активні фільтри">
                  {chips.map((c) => (
                    <button key={c.key} type="button" onClick={c.remove} className="flex h-9 items-center gap-1.5 rounded-ctl bg-mustard-wash pr-2 pl-3 text-[14px] font-medium text-oxide transition-colors hover:bg-[#d9e1fa]" aria-label={`Прибрати фільтр ${c.label}`}>
                      {c.label}
                      <X className="size-3.5" strokeWidth={2.6} />
                    </button>
                  ))}
                  <button type="button" onClick={catalog.resetAll} className="h-9 px-2 text-[14px] font-semibold text-zinc-700 underline-offset-4 hover:underline">
                    Скинути все
                  </button>
                </motion.div>
              )}
            </AnimatePresence>

            {list.length === 0 ? (
              <EmptyState />
            ) : view === 'table' ? (
              <div className="card overflow-hidden">
                <table className="w-full border-collapse text-left">
                  <caption className="sr-only">Специфікація товарів</caption>
                  <thead className="bg-zinc-50 text-[13px] text-zinc-600">
                    <tr>
                      <th scope="col" className="py-3 pl-3 font-medium">
                        <span className="sr-only">Фото</span>
                      </th>
                      <th scope="col" className="py-3 pr-3 font-medium">Розмір і тип</th>
                      <th scope="col" className="hidden py-3 pr-3 font-medium md:table-cell">Стандарт</th>
                      <th scope="col" className="hidden py-3 pr-3 font-medium lg:table-cell">Клас</th>
                      <th scope="col" className="hidden py-3 pr-3 font-medium xl:table-cell">Покриття</th>
                      <th scope="col" className="py-3 pr-3 text-right font-medium">Ціна</th>
                      <th scope="col" className="py-3 pr-3 text-right font-medium">Кількість</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--line)]">
                    {visible.map((p) => (
                      <ProductRow key={p.id} product={p} />
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
                <AnimatePresence mode="popLayout" initial={false}>
                  {visible.map((p, i) => (
                    <ProductCard key={p.id} product={p} index={i} />
                  ))}
                </AnimatePresence>
              </div>
            )}

            {list.length > limit && (
              <div className="mt-8 flex flex-col items-center gap-3">
                <p className="tnum text-[14px] text-zinc-600">
                  Показано {visible.length} з {list.length}
                </p>
                <button type="button" className="btn btn-dark h-12 px-7" onClick={() => setLimit((l) => l + PAGE)}>
                  Показати ще {Math.min(PAGE, list.length - limit)}
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      <Drawer open={mobileFilters} onClose={closeMobileFilters} label="Фільтри" side="bottom">
        <div className="scroll-thin overflow-y-auto overscroll-contain pt-2 pb-2">
          <FilterPanel filters={filters} onClose={closeMobileFilters} />
        </div>
        <div className="border-t p-4 pb-[max(1rem,env(safe-area-inset-bottom))]" style={{ borderColor: 'var(--line)' }}>
          <button type="button" className="btn btn-primary h-12 w-full" onClick={closeMobileFilters}>
            Показати {list.length} {pluralUk(list.length, PRODUCT_FORMS)}
          </button>
        </div>
      </Drawer>
    </section>
  )
}
