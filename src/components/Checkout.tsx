import { AnimatePresence, motion } from 'framer-motion'
import { AlertCircle, Building2, CheckCircle2, Download, FileJson, Loader2, RefreshCw, Store, User } from 'lucide-react'
import { useEffect, useMemo, useRef, useState, type FormEvent, type ReactNode } from 'react'
import { Modal } from './Overlay'
import { ProductPhoto, sizeTitle } from './primitives'
import { CATEGORY_LABEL } from '../data/products'
import { CONTACTS } from '../data/company'
import { cartActions, cartTotal, resolveLines, useCartItems } from '../store/cart'
import { ui, useUI } from '../store/ui'
import { downloadOrderJson, submitOrder, type OrderStorage } from '../services/orderService'
import { exportOrderExcel } from '../utils/exportOrderExcel'
import { formatDateTime, formatPrice, POSITION_FORMS, pluralUk } from '../utils/format'
import { formatUaPhone, isValidUaPhone, toE164 } from '../utils/phone'
import { generateOrderId } from '../utils/orderId'
import { quantityPhrase } from '../utils/units'
import type { CheckoutFormData, ClientType, DeliveryMethod, Order, PaymentMethod } from '../types'

export const CLIENT_TYPES: { value: ClientType; label: string; icon: typeof User }[] = [
  { value: 'individual', label: 'Фізична особа', icon: User },
  { value: 'fop', label: 'ФОП', icon: Store },
  { value: 'company', label: 'ТОВ', icon: Building2 },
]
export const DELIVERY: { value: DeliveryMethod; label: string; hint: string }[] = [
  { value: 'nova-poshta', label: 'Нова Пошта', hint: 'Відділення або поштомат, 1–3 дні' },
  { value: 'ukrposhta', label: 'Укрпошта', hint: 'Відділення, 2–5 днів' },
  { value: 'pickup', label: 'Самовивіз', hint: 'Адресу й час узгодимо телефоном' },
]
export const PAYMENT: { value: PaymentMethod; label: string; hint: string }[] = [
  { value: 'cod', label: 'Післяплата', hint: 'Оплата у відділенні, коли забираєте посилку' },
  { value: 'iban', label: 'На рахунок IBAN', hint: 'Реквізити надішле менеджер після підтвердження' },
  { value: 'cashless', label: 'Безготівково для ФОП і ТОВ', hint: 'Рахунок і видаткова накладна' },
]

const EMPTY: CheckoutFormData = {
  fullName: '',
  phone: '',
  email: '',
  clientType: 'individual',
  companyName: '',
  edrpou: '',
  delivery: 'nova-poshta',
  city: '',
  branch: '',
  payment: 'cod',
  comment: '',
}

const FORM_KEY = 'starok_checkout_draft'

type Errors = Partial<Record<keyof CheckoutFormData, string>>

function validate(f: CheckoutFormData): Errors {
  const e: Errors = {}
  const name = f.fullName.trim()
  if (name.length < 3) e.fullName = 'Вкажіть прізвище та ім’я'
  else if (name.split(/\s+/).length < 2) e.fullName = 'Потрібні і прізвище, і ім’я, щоб отримати посилку'
  if (!f.phone.trim() || f.phone.trim() === '+380') e.phone = 'Вкажіть номер, на нього зателефонує менеджер'
  else if (!isValidUaPhone(f.phone)) e.phone = 'Бракує цифр: формат +380 (XX) XXX-XX-XX'
  if (f.email.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(f.email.trim())) e.email = 'Перевірте email: бракує @ або домену'
  if (f.clientType !== 'individual') {
    if (!f.companyName.trim()) e.companyName = f.clientType === 'fop' ? 'Вкажіть ПІБ ФОП' : 'Вкажіть назву компанії'
    const code = f.edrpou.replace(/\D/g, '')
    if (f.clientType === 'company' && code.length !== 8) e.edrpou = `Код ЄДРПОУ має 8 цифр, зараз ${code.length}`
    if (f.clientType === 'fop' && code.length !== 10) e.edrpou = `ІПН має 10 цифр, зараз ${code.length}`
  }
  if (f.delivery !== 'pickup') {
    if (!f.city.trim()) e.city = 'Вкажіть місто або село'
    if (!f.branch.trim()) e.branch = f.delivery === 'nova-poshta' ? 'Вкажіть номер відділення або поштомату' : 'Вкажіть індекс або номер відділення'
  }
  if (f.payment === 'cashless' && f.clientType === 'individual') e.payment = 'Безготівковий розрахунок доступний для ФОП і ТОВ'
  return e
}

function loadDraft(): CheckoutFormData {
  try {
    const raw = localStorage.getItem(FORM_KEY)
    return raw ? { ...EMPTY, ...(JSON.parse(raw) as Partial<CheckoutFormData>), comment: '' } : EMPTY
  } catch {
    return EMPTY
  }
}

function Step({ n, title, children }: { n: number; title: string; children: ReactNode }) {
  return (
    <fieldset className="py-7 first:pt-0">
      <legend className="mb-5 flex items-center gap-3">
        <span className="flex size-8 items-center justify-center rounded-full bg-oxide font-display text-[13px] font-semibold text-white" aria-hidden="true">
          {n}
        </span>
        <span className="font-display text-[19px] font-semibold tracking-[-0.03em]">{title}</span>
      </legend>
      {children}
    </fieldset>
  )
}

function Field({ id, label, error, hint, required, children }: { id: string; label: string; error?: string; hint?: string; required?: boolean; children: ReactNode }) {
  return (
    <div>
      <label htmlFor={id} className="field-label">
        {label} {required && <span className="text-err" aria-hidden="true">*</span>}
      </label>
      {children}
      {error ? (
        <p id={`${id}-err`} className="field-error" role="alert">
          <AlertCircle className="mt-0.5 size-3.5 shrink-0" />
          {error}
        </p>
      ) : hint ? (
        <p id={`${id}-hint`} className="field-hint">
          {hint}
        </p>
      ) : null}
    </div>
  )
}

function Choice<T extends string>({ name, value, current, onChange, disabled, children }: { name: string; value: T; current: T; onChange: (v: T) => void; disabled?: boolean; children: ReactNode }) {
  const checked = value === current
  return (
    <label
      className={`relative flex items-start gap-3 rounded-[10px] p-3.5 transition-[background-color,box-shadow] duration-150 has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-mustard-ink ${
        disabled ? 'cursor-not-allowed opacity-50' : 'cursor-pointer'
      } ${checked ? 'bg-bin-wash' : 'bg-label hover:bg-zinc-50'}`}
      style={{ boxShadow: checked ? 'inset 0 0 0 1.5px var(--color-bin)' : 'var(--lift-1)' }}
    >
      <input type="radio" name={name} value={value} checked={checked} disabled={disabled} onChange={() => onChange(value)} className="sr-only" />
      <span className={`mt-0.5 flex size-[18px] shrink-0 items-center justify-center rounded-full transition-colors ${checked ? 'bg-mustard-deep' : 'bg-label'}`} style={{ boxShadow: checked ? 'none' : 'inset 0 0 0 1.5px var(--color-zinc-400)' }}>
        {checked && <span className="size-1.5 rounded-full bg-white" />}
      </span>
      <span className="min-w-0">{children}</span>
    </label>
  )
}

type Status = { kind: 'idle' } | { kind: 'loading' } | { kind: 'error'; message: string }

function CheckoutForm() {
  const items = useCartItems()
  // Після успішного замовлення кошик очищується, а форма ще 150 мс зникає:
  // тримаємо знімок рядків, щоб замість підтвердження не блимав «порожній кошик»
  const sent = useRef<ReturnType<typeof resolveLines> | null>(null)
  const live = useMemo(() => resolveLines(items), [items])
  const lines = sent.current ?? live
  const total = cartTotal(lines)
  const [form, setForm] = useState<CheckoutFormData>(loadDraft)
  const [touched, setTouched] = useState<Partial<Record<keyof CheckoutFormData, boolean>>>({})
  const [submitted, setSubmitted] = useState(false)
  const [status, setStatus] = useState<Status>({ kind: 'idle' })
  // Ключ ідемпотентності: повторна спроба після збою не створить дубль на сервері
  const clientRef = useRef<string>(generateOrderId('WEB'))

  // Чернетка зберігається під час введення: випадково закрите вікно не стирає дані
  useEffect(() => {
    const t = window.setTimeout(() => {
      try {
        const { comment: _c, ...draft } = form
        void _c
        localStorage.setItem(FORM_KEY, JSON.stringify(draft))
      } catch {
        /* ignore */
      }
    }, 400)
    return () => window.clearTimeout(t)
  }, [form])

  const errors = useMemo(() => validate(form), [form])
  const errorCount = Object.keys(errors).length
  const show = (k: keyof CheckoutFormData) => (submitted || touched[k] ? errors[k] : undefined)

  const set = <K extends keyof CheckoutFormData>(k: K, v: CheckoutFormData[K]) => setForm((f) => ({ ...f, [k]: v }))
  const inputProps = (k: keyof CheckoutFormData, hint?: boolean) => ({
    id: `co-${k}`,
    name: k,
    'aria-invalid': show(k) ? true : undefined,
    'aria-describedby': show(k) ? `co-${k}-err` : hint ? `co-${k}-hint` : undefined,
    'aria-required': true,
    onBlur: () => setTouched((t) => ({ ...t, [k]: true })),
    className: 'field',
  })

  const buildOrder = (): Order => {
    const now = new Date()
    return {
      id: clientRef.current,
      createdAt: now.toISOString(),
      status: 'Нове',
      customer: {
        fullName: form.fullName.trim().replace(/\s+/g, ' '),
        phone: toE164(form.phone),
        email: form.email.trim(),
        clientType: form.clientType,
        clientTypeLabel: CLIENT_TYPES.find((c) => c.value === form.clientType)!.label,
        companyName: form.clientType === 'individual' ? '' : form.companyName.trim(),
        edrpou: form.clientType === 'individual' ? '' : form.edrpou.replace(/\D/g, ''),
      },
      delivery: {
        method: form.delivery,
        methodLabel: DELIVERY.find((d) => d.value === form.delivery)!.label,
        city: form.delivery === 'pickup' ? '' : form.city.trim(),
        branch: form.delivery === 'pickup' ? '' : form.branch.trim(),
      },
      payment: { method: form.payment, methodLabel: PAYMENT.find((p) => p.value === form.payment)!.label },
      comment: form.comment.trim(),
      items: lines.map((l) => ({
        productId: l.product.id,
        sku: l.product.sku,
        name: l.product.name,
        category: CATEGORY_LABEL[l.product.category],
        unit: l.product.unit,
        price: l.product.price,
        qty: l.qty,
        sum: l.sum,
      })),
      itemsCount: lines.length,
      total,
    }
  }

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault()
    setSubmitted(true)
    if (errorCount) {
      document.getElementById(`co-${Object.keys(errors)[0]}`)?.focus()
      return
    }
    setStatus({ kind: 'loading' })
    try {
      const res = await submitOrder(buildOrder())
      sent.current = lines
      cartActions.clear()
      ui.confirmOrder(res.order, res.storage)
    } catch (err) {
      setStatus({ kind: 'error', message: err instanceof Error && err.message ? err.message : 'Замовлення не надіслалось.' })
    }
  }

  if (lines.length === 0) {
    return (
      <div className="p-10 text-center">
        <p className="font-display text-[20px] font-semibold tracking-[-0.03em]">У кошику немає товарів</p>
        <button type="button" className="btn btn-primary mt-5" onClick={ui.closeCheckout}>
          Повернутися до каталогу
        </button>
      </div>
    )
  }

  const isBusiness = form.clientType !== 'individual'

  return (
    <form onSubmit={onSubmit} noValidate className="grid lg:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)]">
      <div className="p-5 sm:p-8">
        <h2 className="mb-8 pr-12 font-display text-[26px] font-semibold tracking-[-0.03em] sm:text-[30px]">Оформлення замовлення</h2>

        <div className="divide-y divide-[var(--line)]">
          <Step n={1} title="Хто замовляє">
            <div className="mb-5 grid grid-cols-3 gap-1 rounded-[12px] bg-zinc-100 p-1" role="radiogroup" aria-label="Тип клієнта" style={{ boxShadow: 'var(--inset)' }}>
              {CLIENT_TYPES.map((c) => {
                const active = form.clientType === c.value
                return (
                  <button
                    key={c.value}
                    type="button"
                    role="radio"
                    aria-checked={active}
                    onClick={() => {
                      set('clientType', c.value)
                      if (c.value === 'individual' && form.payment === 'cashless') set('payment', 'cod')
                    }}
                    className={`flex h-11 items-center justify-center gap-2 rounded-ctl text-[14px] font-medium transition-[background-color,color] duration-150 ${active ? 'bg-label text-oxide' : 'text-zinc-600 hover:text-oxide'}`}
                    style={active ? { boxShadow: 'var(--lift-1)' } : undefined}
                  >
                    <c.icon className="size-4" />
                    {c.label}
                  </button>
                )
              })}
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <Field id="co-fullName" label="Прізвище та ім’я" required error={show('fullName')}>
                  <input {...inputProps('fullName')} autoComplete="name" placeholder="Шевченко Тарас" value={form.fullName} onChange={(e) => set('fullName', e.target.value)} />
                </Field>
              </div>
              <Field id="co-phone" label="Телефон" required error={show('phone')} hint="Менеджер зателефонує, щоб підтвердити">
                <input
                  {...inputProps('phone', true)}
                  className="field tnum"
                  type="tel"
                  inputMode="tel"
                  autoComplete="tel"
                  placeholder="+380 (67) 000-00-00"
                  value={form.phone}
                  onChange={(e) => set('phone', formatUaPhone(e.target.value))}
                  onFocus={() => !form.phone && set('phone', '+380')}
                />
              </Field>
              <Field id="co-email" label="Email" error={show('email')} hint="Необов’язково, для копії замовлення">
                <input {...inputProps('email', true)} aria-required={false} type="email" autoComplete="email" spellCheck={false} placeholder="name@company.ua" value={form.email} onChange={(e) => set('email', e.target.value)} />
              </Field>
              <AnimatePresence initial={false}>
                {isBusiness && (
                  <motion.div initial={{ opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, transition: { duration: 0.12 } }} className="grid gap-4 sm:col-span-2 sm:grid-cols-2">
                    <Field id="co-companyName" label={form.clientType === 'fop' ? 'ПІБ ФОП' : 'Назва компанії'} required error={show('companyName')}>
                      <input {...inputProps('companyName')} autoComplete="organization" placeholder={form.clientType === 'fop' ? 'ФОП Шевченко Т. Г.' : 'ТОВ «Будмонтаж»'} value={form.companyName} onChange={(e) => set('companyName', e.target.value)} />
                    </Field>
                    <Field id="co-edrpou" label={form.clientType === 'fop' ? 'ІПН (РНОКПП)' : 'Код ЄДРПОУ'} required error={show('edrpou')} hint={form.clientType === 'fop' ? '10 цифр' : '8 цифр'}>
                      <input
                        {...inputProps('edrpou', true)}
                        inputMode="numeric"
                        spellCheck={false}
                        autoComplete="off"
                        className="field tnum"
                        value={form.edrpou}
                        onChange={(e) => set('edrpou', e.target.value.replace(/\D/g, '').slice(0, form.clientType === 'fop' ? 10 : 8))}
                      />
                    </Field>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </Step>

          <Step n={2} title="Доставка">
            <div className="grid gap-2 sm:grid-cols-3">
              {DELIVERY.map((d) => (
                <Choice key={d.value} name="delivery" value={d.value} current={form.delivery} onChange={(v) => set('delivery', v)}>
                  <span className="block text-[15px] font-semibold">{d.label}</span>
                  <span className="mt-0.5 block text-[13px] text-zinc-600">{d.hint}</span>
                </Choice>
              ))}
            </div>
            <AnimatePresence initial={false}>
              {form.delivery !== 'pickup' && (
                <motion.div initial={{ opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, transition: { duration: 0.12 } }}>
                  <div className="grid gap-4 pt-5 sm:grid-cols-2">
                    <Field id="co-city" label="Місто" required error={show('city')}>
                      <input {...inputProps('city')} autoComplete="address-level2" placeholder="Київ" value={form.city} onChange={(e) => set('city', e.target.value)} />
                    </Field>
                    <Field id="co-branch" label={form.delivery === 'nova-poshta' ? 'Відділення або поштомат' : 'Відділення або індекс'} required error={show('branch')}>
                      <input {...inputProps('branch')} placeholder={form.delivery === 'nova-poshta' ? 'Відділення №12' : '01001'} value={form.branch} onChange={(e) => set('branch', e.target.value)} />
                    </Field>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </Step>

          <Step n={3} title="Оплата">
            <div className="grid gap-2" role="radiogroup" aria-label="Спосіб оплати" aria-describedby={show('payment') ? 'co-payment-err' : undefined}>
              {PAYMENT.map((p) => {
                const disabled = p.value === 'cashless' && !isBusiness
                return (
                  <Choice key={p.value} name="payment" value={p.value} current={form.payment} onChange={(v) => set('payment', v)} disabled={disabled}>
                    <span className="block text-[15px] font-semibold">{p.label}</span>
                    <span className="mt-0.5 block text-[13px] text-zinc-600">{disabled ? 'Оберіть «ФОП» або «ТОВ» у першому кроці' : p.hint}</span>
                  </Choice>
                )
              })}
            </div>
            {show('payment') && (
              <p id="co-payment-err" className="field-error" role="alert">
                <AlertCircle className="mt-0.5 size-3.5 shrink-0" /> {show('payment')}
              </p>
            )}
            <div className="mt-6">
              <label htmlFor="co-comment" className="field-label">
                Коментар до замовлення
              </label>
              <textarea id="co-comment" rows={3} maxLength={1000} className="field resize-y" placeholder="Різка шпильки, сертифікат, зручний час для дзвінка…" value={form.comment} onChange={(e) => set('comment', e.target.value)} />
            </div>
          </Step>
        </div>
      </div>

      <aside className="bg-zinc-100 p-5 sm:p-8" aria-label="Ваше замовлення">
        <div className="lg:sticky lg:top-0">
          <h3 className="text-[15px] font-semibold">
            Ваше замовлення,{' '}
            <span className="tnum">
              {lines.length} {pluralUk(lines.length, POSITION_FORMS)}
            </span>
          </h3>
          <ul className="scroll-thin mt-4 max-h-[300px] space-y-2 overflow-y-auto pr-1">
            {lines.map((l) => (
              <li key={l.product.id} className="flex items-center gap-3 rounded-[10px] bg-label p-2" style={{ boxShadow: 'var(--lift-1)' }}>
                <ProductPhoto product={l.product} sizes="sm" className="size-11 shrink-0" />
                <span className="min-w-0 flex-1">
                  <span className="size-type block text-[14.5px]">{sizeTitle(l.product)}</span>
                  <span className="tnum block text-[12.5px] text-zinc-600">{quantityPhrase(l.product, l.qty)}</span>
                </span>
                <span className="tnum shrink-0 text-[14.5px] font-semibold">{formatPrice(l.sum)}</span>
              </li>
            ))}
          </ul>
          <dl className="mt-5 space-y-2 text-[14.5px]">
            <div className="flex justify-between gap-4 text-zinc-700">
              <dt>Доставка</dt>
              <dd className="text-right">{form.delivery === 'pickup' ? 'Безкоштовно' : 'За тарифом перевізника'}</dd>
            </div>
            <div className="flex items-baseline justify-between gap-4 border-t pt-3" style={{ borderColor: 'var(--line)' }}>
              <dt className="font-medium">Разом за товари</dt>
              <dd className="tnum text-[28px] font-semibold tracking-[-0.01em]">{formatPrice(total)}</dd>
            </div>
          </dl>

          <AnimatePresence>
            {status.kind === 'error' && (
              <motion.div initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="mt-5 flex gap-2.5 rounded-[10px] bg-err-wash p-3.5 text-[14px] text-oxide" role="alert">
                <AlertCircle className="mt-0.5 size-4 shrink-0 text-err" />
                <span>
                  {status.message} Дані форми збережено, натисніть «Надіслати ще раз» або зателефонуйте{' '}
                  <a className="tnum font-semibold underline" href={CONTACTS.phoneHref}>
                    {CONTACTS.phoneDisplay}
                  </a>
                  .
                </span>
              </motion.div>
            )}
          </AnimatePresence>

          {submitted && errorCount > 0 && (
            <p className="mt-4 text-[14px] font-medium text-err" role="alert">
              Перевірте {errorCount} {pluralUk(errorCount, ['поле', 'поля', 'полів'])}, позначені червоним.
            </p>
          )}

          <button type="submit" className="btn btn-primary mt-5 h-13 w-full text-[16px]" disabled={status.kind === 'loading'}>
            {status.kind === 'loading' ? (
              <>
                <Loader2 className="size-4 animate-spin" /> Надсилаємо замовлення…
              </>
            ) : status.kind === 'error' ? (
              <>
                <RefreshCw className="size-4" /> Надіслати ще раз
              </>
            ) : (
              <>Підтвердити замовлення на {formatPrice(total)}</>
            )}
          </button>
          <p className="mt-3 text-[13px] leading-relaxed text-zinc-600">Оплата після дзвінка менеджера. Натискаючи кнопку, ви погоджуєтеся на обробку персональних даних для виконання замовлення.</p>
        </div>
      </aside>
    </form>
  )
}

/** Чесно кажемо, де опинилось замовлення: так покупець знає, чи варто зберегти копію */
function storageNote(storage: OrderStorage | null): string {
  if (!storage) return ''
  if (storage.kind === 'sheet') return 'Замовлення записане в нашу таблицю замовлень.'
  if (storage.kind === 'sheet-sent') return 'Замовлення надіслане. Якщо менеджер не зателефонує протягом робочого дня, надішліть нам копію замовлення.'
  return storage.sheet ? `Замовлення записане у ${storage.file} і в таблицю замовлень.` : `Замовлення записане у ${storage.file}.`
}

function Confirmation({ order }: { order: Order }) {
  const storage = useUI((s) => s.confirmedStorage)
  const note = storageNote(storage)
  const [downloading, setDownloading] = useState(false)
  const download = async () => {
    setDownloading(true)
    try {
      await exportOrderExcel(order)
    } catch {
      ui.toast({ tone: 'error', title: 'Файл Excel не створився, спробуйте ще раз' })
    } finally {
      setDownloading(false)
    }
  }

  const rows: [string, string][] = [
    ['Клієнт', `${order.customer.fullName}, ${order.customer.clientTypeLabel.toLowerCase()}`],
    ['Телефон', order.customer.phone],
    ...(order.customer.companyName ? [['Компанія', `${order.customer.companyName}${order.customer.edrpou ? `, ${order.customer.edrpou}` : ''}`] as [string, string]] : []),
    ['Доставка', [order.delivery.methodLabel, order.delivery.city, order.delivery.branch].filter(Boolean).join(', ')],
    ['Оплата', order.payment.methodLabel],
  ]

  return (
    <div className="p-6 sm:p-10">
      <motion.div initial={{ scale: 0.8, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ type: 'spring', stiffness: 380, damping: 18 }} className="flex size-14 items-center justify-center rounded-full bg-ok-wash">
        <CheckCircle2 className="size-7 text-ok" />
      </motion.div>
      <h2 className="mt-5 font-display text-[28px] font-semibold tracking-[-0.03em] sm:text-[34px]">Замовлення прийнято</h2>
      <p className="mt-2 max-w-[54ch] text-[16px] text-zinc-700">
        Номер <span className="tnum font-semibold text-oxide select-all">{order.id}</span> від <span className="tnum">{formatDateTime(order.createdAt)}</span>. Менеджер зателефонує на{' '}
        <span className="tnum whitespace-nowrap">{order.customer.phone}</span> у робочий час, щоб підтвердити наявність і суму.
      </p>
      {note && <p className="mt-2 max-w-[54ch] text-[14px] text-zinc-600">{note} Копія також збережена в цьому браузері.</p>}

      <div className="mt-8 grid gap-4 md:grid-cols-2">
        <dl className="card divide-y divide-[var(--line)] self-start">
          {rows.map(([k, v]) => (
            <div key={k} className="flex justify-between gap-4 px-4 py-3 text-[14.5px]">
              <dt className="text-zinc-600">{k}</dt>
              <dd className="text-right font-medium">{v}</dd>
            </div>
          ))}
        </dl>
        <div className="card p-4">
          <ul className="scroll-thin max-h-[220px] space-y-2 overflow-y-auto pr-1">
            {order.items.map((l) => (
              <li key={l.productId} className="flex justify-between gap-3 text-[14px]">
                <span className="min-w-0 truncate text-zinc-700">{l.name}</span>
                <span className="tnum shrink-0 font-medium">{formatPrice(l.sum)}</span>
              </li>
            ))}
          </ul>
          <div className="mt-3 flex items-baseline justify-between border-t pt-3" style={{ borderColor: 'var(--line)' }}>
            <span className="text-[14.5px]">Разом</span>
            <span className="tnum text-[22px] font-semibold">{formatPrice(order.total)}</span>
          </div>
        </div>
      </div>

      <div className="mt-8 flex flex-col gap-2 sm:flex-row">
        <button type="button" className="btn btn-primary h-12" onClick={ui.closeCheckout} data-autofocus>
          Повернутися до каталогу
        </button>
        <button type="button" className="btn btn-secondary h-12" onClick={download} disabled={downloading}>
          {downloading ? <Loader2 className="size-4 animate-spin" /> : <Download className="size-4" />}
          Завантажити специфікацію Excel
        </button>
        <button type="button" className="btn btn-secondary h-12" onClick={() => downloadOrderJson(order)}>
          <FileJson className="size-4" />
          Завантажити копію замовлення (.json)
        </button>
      </div>
    </div>
  )
}

export function Checkout() {
  const open = useUI((s) => s.checkoutOpen)
  const order = useUI((s) => s.confirmedOrder)
  return (
    <Modal open={open} onClose={ui.closeCheckout} label={order ? 'Замовлення прийнято' : 'Оформлення замовлення'} size="xl">
      <AnimatePresence mode="wait" initial={false}>
        {order ? (
          <motion.div key="ok" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0, transition: { duration: 0.3, ease: [0.23, 1, 0.32, 1] } }}>
            <Confirmation order={order} />
          </motion.div>
        ) : (
          <motion.div key="form" exit={{ opacity: 0, transition: { duration: 0.15 } }}>
            <CheckoutForm />
          </motion.div>
        )}
      </AnimatePresence>
    </Modal>
  )
}
