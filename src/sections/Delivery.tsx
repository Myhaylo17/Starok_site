import { Plus } from 'lucide-react'
import { CONTACTS } from '../data/company'

const DELIVERY = [
  { method: 'Нова Пошта', where: 'Відділення або поштомат', time: '1–3 дні', cost: 'За тарифом перевізника, при отриманні' },
  { method: 'Укрпошта', where: 'Відділення за індексом', time: '2–5 днів', cost: 'За тарифом перевізника, при отриманні' },
  { method: 'Самовивіз', where: 'Адресу й час узгоджує менеджер', time: 'Після підтвердження', cost: 'Безкоштовно' },
] as const

const PAYMENT = [
  { method: 'Післяплата', text: 'Накладений платіж у відділенні перевізника, коли забираєте посилку.' },
  { method: 'На рахунок IBAN', text: 'Реквізити надсилаємо після того, як менеджер підтвердить замовлення.' },
  { method: 'Безготівково для ФОП і ТОВ', text: 'Рахунок і видаткова накладна. Код ЄДРПОУ або ІПН вкажіть під час оформлення.' },
] as const

const FAQ = [
  {
    q: 'Скільки коштує доставка?',
    a: 'Доставку Новою Поштою й Укрпоштою рахує перевізник за своїм тарифом, ви сплачуєте її при отриманні. Самовивіз безкоштовний.',
  },
  {
    q: 'Ціна вказана за кілограм. Скільки це штук?',
    a: 'Для більшості гайок і шайб на картці написано, скільки штук у кілограмі, і пораховано ціну за штуку. Вагові товари ми відважуємо з точністю до упаковки, а остаточну суму погоджуємо телефоном до відправлення.',
  },
  {
    q: 'Коли мені зателефонують?',
    a: 'Менеджер передзвонює після оформлення в робочі години, щоб підтвердити наявність, вагу і суму. У Telegram і Viber можна написати будь-коли.',
  },
  {
    q: 'Як оплатити від компанії?',
    a: 'Оберіть у чекауті тип клієнта «ФОП» або «ТОВ» і вкажіть ІПН чи ЄДРПОУ. Ми виставимо рахунок і додамо видаткову накладну до відвантаження.',
  },
  {
    q: 'Потрібної позиції немає на сайті',
    a: 'Онлайн показана частина асортименту, а на складі понад 5000 позицій. Напишіть розмір, стандарт і кількість у Telegram, Viber або зателефонуйте, і ми перевіримо наявність.',
  },
  {
    q: 'Потрібно порізати шпильку в розмір',
    a: 'Напишіть потрібну довжину в коментарі до замовлення. Менеджер уточнить деталі під час дзвінка.',
  },
  {
    q: 'Чи можна обміняти або повернути товар?',
    a: 'Так. Якщо позиція не підійшла за розміром або стандартом, зв’яжіться з нами: обмін і повернення відбуваються за Законом України «Про захист прав споживачів».',
  },
] as const

export function Delivery() {
  return (
    <section id="delivery" className="py-20 lg:py-28" aria-labelledby="delivery-title">
      <div className="wrap">
        <h2 id="delivery-title" className="h-section">
          Доставка і оплата
        </h2>

        <div className="card mt-10 overflow-x-auto">
          <table className="w-full min-w-[640px] border-collapse text-left">
            <caption className="sr-only">Способи доставки</caption>
            <thead className="bg-zinc-50 text-[13px] text-zinc-600">
              <tr>
                <th scope="col" className="px-5 py-3 font-medium">Спосіб</th>
                <th scope="col" className="px-5 py-3 font-medium">Куди</th>
                <th scope="col" className="px-5 py-3 font-medium">Термін</th>
                <th scope="col" className="px-5 py-3 font-medium">Вартість доставки</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--line)] text-[15px]">
              {DELIVERY.map((d) => (
                <tr key={d.method}>
                  <th scope="row" className="px-5 py-4 font-display text-[16px] font-semibold tracking-[-0.02em]">
                    {d.method}
                  </th>
                  <td className="px-5 py-4 text-zinc-700">{d.where}</td>
                  <td className="tnum px-5 py-4 font-semibold">{d.time}</td>
                  <td className="px-5 py-4 text-zinc-700">{d.cost}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="mt-4 grid gap-3 md:grid-cols-3">
          {PAYMENT.map((p) => (
            <div key={p.method} className="bin p-5">
              <h3 className="font-display text-[16px] font-semibold tracking-[-0.02em]">{p.method}</h3>
              <p className="mt-1.5 text-[15px] leading-relaxed text-zinc-600">{p.text}</p>
            </div>
          ))}
        </div>

        <div id="faq" className="mt-20 grid gap-10 lg:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)] lg:gap-16">
          <div>
            <h2 className="h-section">Часті питання</h2>
            <p className="mt-4 max-w-[40ch] text-[15px] text-zinc-600">
              Не знайшли відповіді? Зателефонуйте{' '}
              <a href={CONTACTS.phoneHref} className="tnum font-semibold whitespace-nowrap text-bin underline-offset-4 hover:underline">
                {CONTACTS.phoneDisplay}
              </a>{' '}
              або напишіть у Telegram.
            </p>
          </div>
          <div className="divide-y divide-[var(--line)] border-y" style={{ borderColor: 'var(--line)' }}>
            {FAQ.map((f) => (
              <details key={f.q} className="group">
                <summary className="flex min-h-16 list-none items-center justify-between gap-4 py-4 text-[17px] font-semibold [&::-webkit-details-marker]:hidden">
                  {f.q}
                  <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-zinc-100 transition-transform duration-200 ease-[var(--ease-out-snap)] group-open:rotate-45">
                    <Plus className="size-4" />
                  </span>
                </summary>
                <p className="max-w-[62ch] pb-5 text-[15.5px] leading-relaxed text-zinc-700">{f.a}</p>
              </details>
            ))}
          </div>
        </div>
      </div>
    </section>
  )
}
