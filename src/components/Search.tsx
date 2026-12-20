import { AnimatePresence, motion } from 'framer-motion'
import { CornerDownLeft, Plus, Search as SearchIcon, X } from 'lucide-react'
import { useCallback, useDeferredValue, useEffect, useId, useMemo, useRef, useState, type KeyboardEvent as ReactKeyboardEvent } from 'react'
import { CATEGORY_LABEL } from '../data/products'
import { cartActions } from '../store/cart'
import { catalog, scrollToCatalog, useCatalog } from '../store/catalog'
import { ui } from '../store/ui'
import { highlightParts, searchProducts } from '../utils/catalog'
import { formatNumber, formatPrice } from '../utils/format'
import type { Product } from '../types'
import { ProductPhoto, StrengthMark, sizeTitle } from './primitives'

export const POPULAR = ['DIN 933', 'М10', '10.9', 'Шпилька 1000', 'Саморіз 4,2', 'Тарлеп']

function Highlight({ text, query }: { text: string; query: string }) {
  const parts = useMemo(() => highlightParts(text, query), [text, query])
  return (
    <>
      {parts.map((p, i) => (p.hit ? <mark key={i}>{p.text}</mark> : <span key={i}>{p.text}</span>))}
    </>
  )
}

function addOne(p: Product) {
  cartActions.add(p.id, 1)
  ui.bumpCart()
  ui.toast({ tone: 'success', title: 'Додано до кошика', description: `${sizeTitle(p)}: 1 ${p.unit}, ${formatPrice(p.price)}`, action: { label: 'Відкрити кошик', run: ui.openCart } })
}

/**
 * Пошук з підказками. Ctrl K або «/» — фокус (лише екземпляр з hotkey);
 * ↑/↓ — вибір; Enter — відкрити товар; Shift Enter — всі результати в каталозі; Esc — закрити.
 */
export function SearchBox({ variant = 'header', hotkey = false }: { variant?: 'header' | 'hero'; hotkey?: boolean }) {
  const [value, setValue] = useState('')
  const [open, setOpen] = useState(false)
  const [active, setActive] = useState(-1)
  const query = useDeferredValue(value)
  const wrapRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)
  const listId = useId()
  const hero = variant === 'hero'

  const { items, total } = useMemo(() => searchProducts(query, 6), [query])
  const hasQuery = query.trim().length > 0

  useEffect(() => setActive(items.length ? 0 : -1), [query, items.length])

  const catalogQuery = useCatalog((s) => s.query)
  useEffect(() => {
    if (catalogQuery === '') setValue('')
  }, [catalogQuery])

  useEffect(() => {
    if (!hotkey) return
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement | null
      const typing = t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.isContentEditable)
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        inputRef.current?.focus()
        inputRef.current?.select()
      } else if (e.key === '/' && !typing) {
        e.preventDefault()
        inputRef.current?.focus()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [hotkey])

  useEffect(() => {
    if (!open) return
    const onDown = (e: PointerEvent) => {
      if (!wrapRef.current?.contains(e.target as Node)) setOpen(false)
    }
    const onEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && document.activeElement !== inputRef.current) setOpen(false)
    }
    document.addEventListener('pointerdown', onDown)
    document.addEventListener('keydown', onEsc)
    return () => {
      document.removeEventListener('pointerdown', onDown)
      document.removeEventListener('keydown', onEsc)
    }
  }, [open])

  const close = useCallback(() => {
    setOpen(false)
    inputRef.current?.blur()
  }, [])

  const showAll = (q = value) => {
    catalog.resetAll()
    catalog.set({ query: q.trim() })
    close()
    scrollToCatalog()
  }
  const openProduct = (p: Product) => {
    ui.openQuickView(p.id)
    close()
  }

  const onKeyDown = (e: ReactKeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Escape') {
      e.preventDefault()
      if (value && open) setValue('')
      else close()
      return
    }
    if (!open) setOpen(true)
    if (e.key === 'ArrowDown') {
      e.preventDefault()
      setActive((a) => Math.min(items.length - 1, a + 1))
    } else if (e.key === 'ArrowUp') {
      e.preventDefault()
      setActive((a) => Math.max(-1, a - 1))
    } else if (e.key === 'Enter') {
      e.preventDefault()
      const p = active >= 0 ? items[active] : undefined
      if (p && !e.shiftKey) openProduct(p)
      else if (hasQuery) showAll()
    }
  }

  // Підказки під порожнім полем лише в хедері; у Hero приклади стоять під полем постійно
  const showPanel = open && (hasQuery || !hero)

  return (
    <div ref={wrapRef} className="relative w-full">
      <div role="search" className="relative">
        <SearchIcon className={`pointer-events-none absolute top-1/2 -translate-y-1/2 text-zinc-500 ${hero ? 'left-5 size-6' : 'left-3.5 size-[18px]'}`} strokeWidth={2.2} />
        <input
          ref={inputRef}
          type="search"
          value={value}
          onChange={(e) => {
            setValue(e.target.value)
            setOpen(true)
          }}
          onFocus={() => setOpen(true)}
          onKeyDown={onKeyDown}
          placeholder={hero ? 'М10×100, DIN 975, 10.9…' : 'Пошук: DIN 933, М10×100…'}
          aria-label="Пошук по каталогу"
          role="combobox"
          aria-expanded={showPanel}
          aria-controls={listId}
          aria-autocomplete="list"
          aria-activedescendant={showPanel && items[active] ? `${listId}-${items[active].id}` : undefined}
          autoComplete="off"
          spellCheck={false}
          className={
            hero
              ? 'h-16 w-full rounded-[12px] bg-label pr-28 pl-14 text-[17px] text-oxide placeholder:text-zinc-600 outline-none transition-shadow duration-200 sm:text-[18px]'
              : 'h-11 w-full rounded-ctl bg-zinc-100 pr-20 pl-10 text-[15px] text-oxide placeholder:text-zinc-600 outline-none transition-[box-shadow,background-color] duration-200 focus:bg-label'
          }
          style={{ boxShadow: hero ? 'var(--lift-2)' : 'var(--inset)' }}
          onFocusCapture={(e) => (e.currentTarget.style.boxShadow = 'inset 0 0 0 1.5px var(--color-bin), 0 0 0 4px rgb(36 72 200 / 0.14)')}
          onBlurCapture={(e) => (e.currentTarget.style.boxShadow = hero ? 'var(--lift-2)' : 'var(--inset)')}
        />
        <div className={`absolute top-1/2 flex -translate-y-1/2 items-center gap-1.5 ${hero ? 'right-2.5' : 'right-2'}`}>
          {value ? (
            <button
              type="button"
              onClick={() => {
                setValue('')
                inputRef.current?.focus()
              }}
              className="rounded-[6px] p-2 text-zinc-500 hover:bg-zinc-100 hover:text-oxide"
              aria-label="Очистити пошук"
            >
              <X className="size-4" />
            </button>
          ) : (
            hotkey && (
              <span className="hidden sm:flex" aria-hidden="true">
                <kbd className="kbd">Ctrl K</kbd>
              </span>
            )
          )}
          {hero && (
            <button type="button" onClick={() => (hasQuery ? showAll() : inputRef.current?.focus())} className="btn btn-primary h-12 px-5">
              Знайти
            </button>
          )}
        </div>
      </div>

      <AnimatePresence>
        {showPanel && (
          <motion.div
            initial={{ opacity: 0, y: -6, scale: 0.99 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -4, transition: { duration: 0.12 } }}
            transition={{ duration: 0.18, ease: [0.23, 1, 0.32, 1] }}
            style={{ transformOrigin: 'top center', boxShadow: 'var(--lift-3)' }}
            className={`absolute top-[calc(100%+8px)] right-0 left-0 z-50 overflow-hidden rounded-[14px] bg-label text-left ${hero ? '' : 'lg:min-w-[620px]'}`}
          >
            {!hasQuery ? (
              <div className="p-4">
                <p className="text-[13px] font-medium text-zinc-600">Часто шукають</p>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {POPULAR.map((t) => (
                    <button
                      key={t}
                      type="button"
                      onClick={() => {
                        setValue(t)
                        inputRef.current?.focus()
                      }}
                      className="h-9 rounded-ctl bg-zinc-100 px-3 text-[14px] font-medium text-oxide transition-colors hover:bg-bin-wash hover:text-bin-deep"
                    >
                      {t}
                    </button>
                  ))}
                </div>
                <p className="mt-4 hidden items-center gap-2 text-[12.5px] text-zinc-600 sm:flex">
                  <span className="kbd">↑</span>
                  <span className="kbd">↓</span> вибір
                  <span className="kbd ml-2">Enter</span> відкрити
                  <span className="kbd ml-2">Esc</span> закрити
                </p>
              </div>
            ) : items.length === 0 ? (
              <div className="p-5">
                <p className="text-[15px] font-semibold">Нічого не знайдено за «{query}»</p>
                <p className="mt-1 text-[14px] text-zinc-600">
                  Спробуйте діаметр (М10), стандарт (DIN 975) або клас (10.9). Онлайн показана частина складу; якщо потрібної позиції немає, напишіть нам у Telegram або Viber.
                </p>
              </div>
            ) : (
              <ul id={listId} role="listbox" aria-label="Результати пошуку" className="scroll-thin max-h-[min(60dvh,500px)] overflow-y-auto p-1.5">
                {items.map((p, i) => (
                  <li
                    key={p.id}
                    id={`${listId}-${p.id}`}
                    role="option"
                    aria-selected={i === active}
                    onMouseMove={() => i !== active && setActive(i)}
                    className={`flex items-center gap-3 rounded-[10px] p-2 transition-colors duration-100 ${i === active ? 'bg-zinc-100' : ''}`}
                  >
                    <button type="button" tabIndex={-1} onClick={() => openProduct(p)} className="flex min-w-0 flex-1 items-center gap-3 text-left">
                      <span className="flex size-14 shrink-0 items-center justify-center rounded-[8px] bg-label" style={{ boxShadow: 'var(--lift-1)' }}>
                        <ProductPhoto product={p} sizes="sm" className="size-12" />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="size-type block text-[16px]">
                          <Highlight text={sizeTitle(p)} query={query} />
                        </span>
                        <span className="mt-0.5 line-clamp-1 text-[13px] text-zinc-600">
                          <Highlight text={`${p.standard ? `${p.standard}, ` : ''}${CATEGORY_LABEL[p.category].toLowerCase()}`} query={query} />
                        </span>
                      </span>
                      {p.strengthClass && (
                        <span className="hidden sm:block">
                          <StrengthMark value={p.strengthClass} size="sm" />
                        </span>
                      )}
                      <span className="shrink-0 text-right">
                        <span className="tnum block text-[15px] font-semibold">{formatNumber(p.price)} ₴</span>
                        <span className="block text-[12.5px] text-zinc-600">за {p.unit}</span>
                      </span>
                    </button>
                    <button type="button" tabIndex={-1} onClick={() => addOne(p)} className="btn-icon size-10 shrink-0 bg-mustard text-oxide hover:bg-mustard-deep hover:text-white" aria-label={`Додати в кошик: ${p.name}`}>
                      <Plus className="size-4" strokeWidth={2.6} />
                    </button>
                  </li>
                ))}
              </ul>
            )}
            {hasQuery && items.length > 0 && (
              <button type="button" onClick={() => showAll()} className="flex w-full items-center justify-between gap-3 border-t px-4 py-3 text-left text-[14px] font-semibold text-bin hover:bg-bin-wash" style={{ borderColor: 'var(--line)' }}>
                <span>
                  Усі результати в каталозі <span className="tnum text-zinc-600">({total})</span>
                </span>
                <span className="hidden items-center gap-1 text-[12px] font-medium text-zinc-600 sm:flex">
                  Shift <CornerDownLeft className="size-3.5" />
                </span>
              </button>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
