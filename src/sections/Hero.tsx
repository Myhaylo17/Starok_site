import { Boxes, Combine } from 'lucide-react'
import { useMemo, useState } from 'react'
import { PRODUCTS } from '../data/products'
import { SearchBox, POPULAR } from '../components/Search'
import { CoatingSwatch } from '../components/primitives'
import { catalog, scrollToCatalog } from '../store/catalog'
import { HeroVisual } from '../three/HeroVisual'
import type { Coating } from '../types'

const FINISHES: { value: Coating; hint: string }[] = [
  { value: 'Цинк', hint: 'Сріблясте оцинкування для сухих і помірно вологих місць' },
  { value: 'Жовтий цинк', hint: 'Хроматований цинк з золотистим відтінком, стійкіший до корозії' },
  { value: 'Оксидоване', hint: 'Чорне оксидування, типове для високоміцних болтів 10.9' },
]

function quickSearch(q: string) {
  catalog.resetAll()
  catalog.set({ query: q })
  scrollToCatalog()
}

export function Hero() {
  const [finish, setFinish] = useState<Coating>('Цинк')
  const [exploded, setExploded] = useState(false)
  const counts = useMemo(() => {
    const m = new Map<Coating, number>()
    for (const p of PRODUCTS) if (p.coating) m.set(p.coating, (m.get(p.coating) ?? 0) + 1)
    return m
  }, [])
  const current = FINISHES.find((f) => f.value === finish)!

  return (
    <section id="top" className="relative overflow-hidden" aria-labelledby="hero-title">
      <div className="wrap grid items-center gap-8 pt-6 pb-14 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:gap-6 lg:pt-10 lg:pb-24">
        <div className="relative z-10">
          <h1 id="hero-title" className="h-display max-w-[12ch] text-[clamp(2.5rem,1.5rem+4vw,4.75rem)]">
            Знайдіть кріплення за розміром
          </h1>
          <p className="mt-6 max-w-[54ch] text-[18px] leading-relaxed text-zinc-700">
            Болти, гайки, шпильки, саморізи й такелаж за стандартами DIN. Ціна вказана за одиницю продажу, а де відома фасовка, поруч є ціна за штуку. Продаємо з 2014 року,
            вроздріб і гуртом, відправляємо Новою Поштою за 1–3 дні.
          </p>

          <div className="mt-8 max-w-[620px]">
            <SearchBox variant="hero" />
            <div className="mt-3 flex flex-wrap items-center gap-1.5">
              <span className="mr-1 text-[14px] text-zinc-600">Наприклад:</span>
              {POPULAR.slice(0, 5).map((t) => (
                <button key={t} type="button" onClick={() => quickSearch(t)} className="h-9 rounded-ctl px-2.5 text-[14px] font-medium text-bin transition-colors hover:bg-bin-wash">
                  {t}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* 3D-огляд: обертання, покриття, розбирання вузла */}
        <div className="relative">
          <div className="relative h-[380px] overflow-hidden rounded-sheet bg-zinc-100 sm:h-[460px] lg:h-[580px]" style={{ boxShadow: 'var(--inset)' }}>
            <HeroVisual finish={finish} exploded={exploded} />
            <p className="pointer-events-none absolute top-4 left-4 rounded-[6px] bg-white/80 px-2.5 py-1.5 text-[13px] text-zinc-700 backdrop-blur">
              Болт DIN 933 М10 з шайбою і гайкою. Потягніть, щоб обернути
            </p>
          </div>

          <div className="mt-3 grid gap-3 sm:grid-cols-[1fr_auto] sm:items-start">
            <fieldset>
              <legend className="sr-only">Покриття</legend>
              <div className="grid grid-cols-3 gap-1 rounded-[12px] bg-zinc-100 p-1 sm:inline-grid" style={{ boxShadow: 'var(--inset)' }}>
                {FINISHES.map((f) => {
                  const on = f.value === finish
                  return (
                    <label
                      key={f.value}
                      className={`relative flex h-11 cursor-pointer items-center justify-center rounded-ctl px-2.5 text-[14px] whitespace-nowrap sm:px-3 font-medium transition-[background-color,color,box-shadow] duration-200 has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-mustard-ink ${on ? 'bg-label text-oxide' : 'text-zinc-600 hover:text-oxide'}`}
                      style={on ? { boxShadow: 'var(--lift-1)' } : undefined}
                    >
                      <input type="radio" name="finish" value={f.value} checked={on} onChange={() => setFinish(f.value)} className="sr-only" />
                      <CoatingSwatch coating={f.value} />
                    </label>
                  )
                })}
              </div>
              <p className="mt-2 max-w-[48ch] text-[14px] text-zinc-600" aria-live="polite">
                {current.hint}.{' '}
                <button
                  type="button"
                  className="font-semibold text-bin underline-offset-4 hover:underline"
                  onClick={() => {
                    catalog.resetAll()
                    catalog.set({ coatings: [finish] })
                    scrollToCatalog()
                  }}
                >
                  Показати {counts.get(finish) ?? 0} позицій з цим покриттям
                </button>
              </p>
            </fieldset>
            <button type="button" className="btn btn-secondary h-12" aria-pressed={exploded} onClick={() => setExploded((v) => !v)}>
              {exploded ? <Combine className="size-4" /> : <Boxes className="size-4" />}
              {exploded ? 'Зібрати вузол' : 'Розібрати вузол'}
            </button>
          </div>
        </div>
      </div>
    </section>
  )
}
