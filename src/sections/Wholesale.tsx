import { AnimatePresence, motion } from 'framer-motion'
import { AlertCircle, CheckCircle2, Loader2 } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { CATEGORIES } from '../data/products'
import { CONTACTS } from '../data/company'
import { submitWholesale } from '../services/orderService'
import { formatUaPhone, isValidUaPhone, toE164 } from '../utils/phone'

const TERMS = [
  { title: 'Ціна під обсяг', text: 'Надішліть специфікацію або список позицій, і ми порахуємо комерційну пропозицію.' },
  { title: 'Документи', text: 'Рахунок і видаткова накладна до кожного відвантаження. Працюємо з ФОП і ТОВ.' },
  { title: 'Безготівковий розрахунок', text: 'Оплата за рахунком з поточного рахунку компанії.' },
  { title: 'Відвантаження 1–3 дні', text: 'Комплектуємо зі складу й відправляємо Новою Поштою або Укрпоштою.' },
] as const

type Errors = Partial<Record<'contactName' | 'phone' | 'email', string>>

function FieldError({ id, message }: { id: string; message?: string }) {
  if (!message) return null
  return (
    <p id={id} className="field-error" role="alert">
      <AlertCircle className="mt-0.5 size-3.5 shrink-0" /> {message}
    </p>
  )
}

export function Wholesale() {
  const [form, setForm] = useState({ companyName: '', contactName: '', phone: '', email: '', volume: '', comment: '' })
  const [cats, setCats] = useState<string[]>([])
  const [errors, setErrors] = useState<Errors>({})
  const [state, setState] = useState<'idle' | 'loading' | 'done' | 'error'>('idle')
  const [requestId, setRequestId] = useState('')
  const set = (k: keyof typeof form, v: string) => setForm((f) => ({ ...f, [k]: v }))

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    const err: Errors = {}
    if (form.contactName.trim().length < 2) err.contactName = 'Вкажіть ім’я контактної особи'
    if (!isValidUaPhone(form.phone)) err.phone = 'Номер у форматі +380 (XX) XXX-XX-XX'
    if (form.email.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(form.email.trim())) err.email = 'Перевірте email: бракує @ або домену'
    setErrors(err)
    const first = Object.keys(err)[0]
    if (first) {
      document.getElementById(`w-${first}`)?.focus()
      return
    }
    setState('loading')
    try {
      const res = await submitWholesale({
        companyName: form.companyName.trim(),
        contactName: form.contactName.trim(),
        phone: toE164(form.phone),
        email: form.email.trim(),
        categories: cats,
        volume: form.volume.trim(),
        comment: form.comment.trim(),
      })
      setRequestId(res.id)
      setState('done')
    } catch {
      setState('error')
    }
  }

  const fieldProps = (k: keyof Errors) => ({
    id: `w-${k}`,
    'aria-invalid': errors[k] ? true : undefined,
    'aria-describedby': errors[k] ? `w-${k}-err` : undefined,
  })
  return (
    <section id="wholesale" className="bg-oxide py-20 text-white lg:py-28" aria-labelledby="wholesale-title">
      <div className="wrap grid gap-12 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)] lg:gap-16">
        <div>
          <h2 id="wholesale-title" className="h-section">
            Оптовим клієнтам
          </h2>
          <p className="mt-5 max-w-[48ch] text-[17px] leading-relaxed text-white/75">
            Будівельним бригадам, виробництвам і монтажним компаніям. Залиште заявку, і менеджер надішле оптовий прайс під ваш обсяг.
          </p>
          <dl className="mt-10 grid gap-x-8 gap-y-7 sm:grid-cols-2">
            {TERMS.map((t) => (
              <div key={t.title}>
                <dt className="font-display text-[16px] font-semibold tracking-[-0.02em]">{t.title}</dt>
                <dd className="mt-1.5 text-[15px] leading-relaxed text-white/65">{t.text}</dd>
              </div>
            ))}
          </dl>
        </div>

        <div className="rounded-sheet bg-zinc-50 p-5 text-oxide sm:p-8" style={{ boxShadow: 'var(--lift-3)' }}>
          <AnimatePresence mode="wait" initial={false}>
            {state === 'done' ? (
              <motion.div key="done" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="flex flex-col items-start py-6" role="status">
                <CheckCircle2 className="size-10 text-ok" />
                <h3 className="mt-4 font-display text-[24px] font-semibold tracking-[-0.03em]">Заявку прийнято</h3>
                <p className="mt-2 text-[15px] text-zinc-700">
                  Номер заявки <span className="tnum font-semibold">{requestId}</span>. Менеджер зв’яжеться з вами в робочий час і надішле прайс.
                </p>
                <button type="button" className="btn btn-secondary mt-6" onClick={() => setState('idle')}>
                  Надіслати ще одну заявку
                </button>
              </motion.div>
            ) : (
              <motion.form key="form" exit={{ opacity: 0 }} onSubmit={submit} noValidate className="grid gap-4 sm:grid-cols-2">
                <h3 className="font-display text-[20px] font-semibold tracking-[-0.03em] sm:col-span-2">Запит оптового прайсу</h3>
                <div>
                  <label className="field-label" htmlFor="w-company">
                    Компанія або ФОП
                  </label>
                  <input id="w-company" name="company" className="field" autoComplete="organization" value={form.companyName} onChange={(e) => set('companyName', e.target.value)} placeholder="ТОВ «Будмонтаж»" />
                </div>
                <div>
                  <label className="field-label" htmlFor="w-contactName">
                    Контактна особа <span className="text-err">*</span>
                  </label>
                  <input {...fieldProps('contactName')} name="name" className="field" autoComplete="name" value={form.contactName} onChange={(e) => set('contactName', e.target.value)} onBlur={() => form.contactName && form.contactName.trim().length < 2 && setErrors((x) => ({ ...x, contactName: 'Вкажіть ім’я контактної особи' }))} />
                  <FieldError id="w-contactName-err" message={errors.contactName} />
                </div>
                <div>
                  <label className="field-label" htmlFor="w-phone">
                    Телефон <span className="text-err">*</span>
                  </label>
                  <input {...fieldProps('phone')} name="phone" type="tel" inputMode="tel" className="field tnum" autoComplete="tel" value={form.phone} onFocus={() => !form.phone && set('phone', '+380')} onChange={(e) => set('phone', formatUaPhone(e.target.value))} placeholder="+380 (67) 000-00-00" />
                  <FieldError id="w-phone-err" message={errors.phone} />
                </div>
                <div>
                  <label className="field-label" htmlFor="w-email">
                    Email для прайсу
                  </label>
                  <input {...fieldProps('email')} name="email" type="email" spellCheck={false} className="field" autoComplete="email" value={form.email} onChange={(e) => set('email', e.target.value)} placeholder="zakupivli@firma.ua" />
                  <FieldError id="w-email-err" message={errors.email} />
                </div>
                <fieldset className="sm:col-span-2">
                  <legend className="field-label">Що вас цікавить</legend>
                  <div className="flex flex-wrap gap-1.5">
                    {CATEGORIES.map((c) => {
                      const on = cats.includes(c.label)
                      return (
                        <button
                          key={c.id}
                          type="button"
                          aria-pressed={on}
                          onClick={() => setCats((s) => (on ? s.filter((x) => x !== c.label) : [...s, c.label]))}
                          className={`h-10 rounded-ctl px-3.5 text-[14px] font-medium transition-[background-color,color,box-shadow] duration-150 ${on ? 'bg-mustard-wash text-oxide' : 'bg-zinc-100 text-oxide hover:bg-zinc-150'}`}
                          style={{ boxShadow: on ? 'inset 0 0 0 1.5px var(--color-bin)' : 'var(--inset)' }}
                        >
                          {c.label}
                        </button>
                      )
                    })}
                  </div>
                </fieldset>
                <div className="sm:col-span-2">
                  <label className="field-label" htmlFor="w-volume">
                    Обсяг і періодичність
                  </label>
                  <input id="w-volume" name="volume" autoComplete="off" className="field" value={form.volume} onChange={(e) => set('volume', e.target.value)} placeholder="Наприклад, 200 кг болтів М10 щомісяця…" />
                </div>
                <div className="sm:col-span-2">
                  <label className="field-label" htmlFor="w-comment">
                    Специфікація або коментар
                  </label>
                  <textarea id="w-comment" name="comment" rows={3} className="field resize-y" value={form.comment} onChange={(e) => set('comment', e.target.value)} />
                </div>
                {state === 'error' && (
                  <p className="field-error sm:col-span-2" role="alert">
                    <AlertCircle className="mt-0.5 size-3.5 shrink-0" />
                    Заявка не надіслалась через проблему зі з’єднанням. Спробуйте ще раз або зателефонуйте {CONTACTS.phoneDisplay}.
                  </p>
                )}
                <button type="submit" className="btn btn-primary h-12 sm:col-span-2" disabled={state === 'loading'}>
                  {state === 'loading' && <Loader2 className="size-4 animate-spin" />}
                  {state === 'loading' ? 'Надсилаємо заявку…' : 'Отримати оптовий прайс'}
                </button>
              </motion.form>
            )}
          </AnimatePresence>
        </div>
      </div>
    </section>
  )
}
