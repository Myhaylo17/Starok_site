import { PRODUCT_BY_ID } from '../data/products'
import { kindLine, sizeTitle } from '../components/primitives'
import { formatNumber } from '../utils/format'
import { UNIT_PHRASE, perPieceHint } from '../utils/units'

const STEPS = [
  { title: 'Ви оформлюєте замовлення', text: 'Через кошик на сайті. Реєстрація не потрібна, достатньо імені й телефону.' },
  { title: 'Менеджер телефонує', text: 'Підтверджує наявність, точну вагу або кількість і остаточну суму. До дзвінка ви нічого не платите.' },
  { title: 'Комплектуємо на складі', text: 'Відвантажуємо після підтвердження. Для ФОП і ТОВ готуємо рахунок і видаткову накладну.' },
  { title: 'Отримуєте посилку', text: 'Нова Пошта за 1–3 дні, Укрпошта або самовивіз. Доставку сплачуєте за тарифом перевізника.' },
] as const

/** Пояснення одиниць продажу на реальних позиціях каталогу */
const UNIT_EXAMPLES = [
  { id: 10, note: 'Вагові товари відважуємо з точністю до упаковки, суму погоджуємо до відправлення.' },
  { id: 20, note: 'Ціна за сотню. Упаковка містить 1000 шт.' },
  { id: 24, note: 'Поштучно: такелаж і шпильки.' },
  { id: 29, note: 'Ланцюг продається погонними метрами.' },
] as const

export function HowToOrder() {
  return (
    <section id="how" className="py-20 lg:py-28" aria-labelledby="how-title">
      <div className="wrap grid gap-12 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:gap-20">
        <div>
          <h2 id="how-title" className="h-section">
            Що буде після кнопки «Оформити»
          </h2>
          <ol className="mt-10 space-y-0">
            {STEPS.map((s, i) => (
              <li key={s.title} className="relative grid grid-cols-[48px_minmax(0,1fr)] gap-4 pb-8 last:pb-0">
                {i < STEPS.length - 1 && <span className="absolute top-12 bottom-1 left-[23px] w-0.5 rounded-full bg-zinc-200" aria-hidden="true" />}
                <span className="flex size-12 items-center justify-center rounded-full bg-label font-display text-[17px] font-semibold" style={{ boxShadow: 'var(--lift-1)' }} aria-hidden="true">
                  {i + 1}
                </span>
                <div className="pt-2.5">
                  <h3 className="text-[18px] font-semibold">{s.title}</h3>
                  <p className="mt-1 max-w-[46ch] text-[15px] leading-relaxed text-zinc-600">{s.text}</p>
                </div>
              </li>
            ))}
          </ol>
        </div>

        <div>
          <h3 className="font-display text-[22px] font-semibold tracking-[-0.03em]">Як читати ціну</h3>
          <p className="mt-2 max-w-[52ch] text-[15px] text-zinc-600">Кріплення продається по-різному: на вагу, сотнями, поштучно або метрами. Одиниця завжди написана поруч із ціною.</p>
          <ul className="mt-6 space-y-2">
            {UNIT_EXAMPLES.map(({ id, note }) => {
              const p = PRODUCT_BY_ID.get(id)
              if (!p) return null
              const hint = perPieceHint(p)
              return (
                <li key={id} className="bin grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 gap-y-1 p-4">
                  <p className="text-[15px]">
                    <span className="size-type mr-2 text-[16px]">{sizeTitle(p)}</span>
                    <span className="text-zinc-600">{kindLine(p)}</span>
                  </p>
                  <p className="text-right whitespace-nowrap">
                    <span className="tnum text-[16px] font-semibold">{formatNumber(p.price)} ₴</span> <span className="text-[14px] text-zinc-600">{UNIT_PHRASE[p.unit]}</span>
                  </p>
                  <p className="text-[13.5px] text-zinc-600">{note}</p>
                  {hint ? <p className="tnum text-right text-[13.5px] font-medium text-bin">{hint}</p> : <span />}
                </li>
              )
            })}
          </ul>
        </div>
      </div>
    </section>
  )
}
