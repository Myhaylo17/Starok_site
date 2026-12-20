import type { Order } from '../types'
import { generateOrderId } from '../utils/orderId'

/**
 * Куди йде замовлення
 *
 * 1. Google Таблиця через Apps Script (VITE_ORDERS_SHEET_URL). Це основний канал на статичному
 *    хостингу (Vercel / Netlify), де власного сервера немає.
 * 2. Локальне API (server/ordersApi.ts → data/orders.json) працює лише в `npm run dev` / `preview`.
 *    Якщо воно доступне, воно видає остаточний номер і перевіряє ціни, а таблиця отримує копію.
 * 3. Історія замовлень завжди дублюється в localStorage браузера покупця.
 *
 * Номер замовлення є ключем ідемпотентності: Apps Script і локальне API не створюють дубль
 * при повторі того самого номера, тому повторна спроба після збою мережі безпечна.
 */

const API = `${import.meta.env.BASE_URL}api`.replace(/\/{2,}/g, '/')
const SHEET_URL: string = (import.meta.env.VITE_ORDERS_SHEET_URL ?? import.meta.env.VITE_ORDER_WEBHOOK_URL ?? '').trim()
const HAS_SHEET = /^https:\/\/script\.google(usercontent)?\.com\/\S+$/.test(SHEET_URL)
const HISTORY_KEY = 'starok_orders_history_v1'

/** Де опинилось замовлення: показується на екрані підтвердження */
export type OrderStorage =
  | { kind: 'sheet' } // таблиця підтвердила запис
  | { kind: 'sheet-sent' } // запит пішов, але браузер не дав прочитати відповідь
  | { kind: 'local-api'; file: string; sheet: boolean }

export interface WholesaleInput {
  companyName: string
  contactName: string
  phone: string
  email: string
  categories: string[]
  volume: string
  comment: string
}

class ApiError extends Error {
  constructor(
    message: string,
    readonly retryable: boolean,
  ) {
    super(message)
  }
}

/** Локального API немає на статичному хостингу: перевіряємо один раз за сесію */
let localApi: Promise<boolean> | null = null
function hasLocalApi(): Promise<boolean> {
  // На продакшн-хостингу API немає: не робимо зайвий запит, який дає 404 у консолі
  if (!import.meta.env.DEV && location.hostname !== 'localhost') return Promise.resolve(false)
  localApi ??= fetch(`${API}/health`, { cache: 'no-store' })
    .then(async (r) => r.ok && (r.headers.get('content-type') ?? '').includes('json') && Boolean((await r.json())?.ok))
    .catch(() => false)
  return localApi
}

async function postLocal<T>(path: string, body: unknown, attempts = 2): Promise<T> {
  let last: unknown
  for (let i = 0; i < attempts; i++) {
    const ctrl = new AbortController()
    const timer = window.setTimeout(() => ctrl.abort(), 15000)
    try {
      const res = await fetch(`${API}${path}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
        signal: ctrl.signal,
      })
      const data = (await res.json().catch(() => null)) as ({ ok: boolean; error?: string } & T) | null
      if (res.ok && data?.ok) return data
      // 4xx — помилка в даних, повтор не допоможе
      throw new ApiError(data?.error ? `${data.error}.` : `Сервер відповів помилкою ${res.status}.`, res.status >= 500)
    } catch (e) {
      last = e
      if (e instanceof ApiError && !e.retryable) throw e
      if (i < attempts - 1) await new Promise((r) => window.setTimeout(r, 700))
    } finally {
      window.clearTimeout(timer)
    }
  }
  if (last instanceof ApiError) throw last
  throw new Error('Немає зв’язку із сервером.')
}

/**
 * Apps Script не відповідає на CORS preflight, тому запит «простий»: text/plain без власних заголовків.
 * Відповідь Apps Script віддає з Access-Control-Allow-Origin: *, тож її зазвичай можна прочитати.
 * Якщо браузер усе ж не дав її прочитати, повторюємо в режимі no-cors: дубля не буде завдяки номеру.
 */
async function postSheet(payload: unknown): Promise<'confirmed' | 'sent'> {
  const body = JSON.stringify(payload)
  const init: RequestInit = { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body, redirect: 'follow' }
  for (let i = 0; i < 2; i++) {
    const ctrl = new AbortController()
    const timer = window.setTimeout(() => ctrl.abort(), 20000)
    try {
      const res = await fetch(SHEET_URL, { ...init, signal: ctrl.signal })
      const data = (await res.json().catch(() => null)) as { ok?: boolean; error?: string } | null
      if (res.ok && data?.ok) return 'confirmed'
      if (data && data.ok === false) throw new ApiError(`Таблиця відхилила замовлення: ${data.error ?? 'невідома помилка'}.`, false)
      throw new ApiError(`Таблиця відповіла помилкою ${res.status}.`, true)
    } catch (e) {
      if (e instanceof ApiError && !e.retryable) throw e
      if (e instanceof TypeError) {
        // Відповідь не прочиталась (CORS). Надсилаємо ще раз «наосліп»
        try {
          await fetch(SHEET_URL, { ...init, mode: 'no-cors', keepalive: body.length < 60000 })
          return 'sent'
        } catch {
          /* мережі немає: повтор нижче */
        }
      }
      if (i === 1) throw new Error('Замовлення не дійшло до таблиці. Перевірте інтернет і спробуйте ще раз.')
      await new Promise((r) => window.setTimeout(r, 800))
    } finally {
      window.clearTimeout(timer)
    }
  }
  throw new Error('Замовлення не дійшло до таблиці.')
}

/** Пласкі поля для таблиці + повне замовлення (його читає google-apps-script/Code.gs) */
export function sheetPayload(order: Order) {
  const d = order.delivery
  return {
    type: 'order',
    orderId: order.id,
    customerName: order.customer.fullName,
    phone: order.customer.phone,
    email: order.customer.email,
    delivery: [d.methodLabel, d.city, d.branch].filter(Boolean).join(', '),
    comment: order.comment,
    itemsSummary: order.items.map((l, i) => `${i + 1}. ${l.name} [${l.sku}]: ${l.qty} × ${l.unit} × ${l.price.toFixed(2)} ₴ = ${l.sum.toFixed(2)} ₴`).join('\n'),
    total: order.total,
    order,
  }
}

/* ---------------------- Історія в браузері ---------------------- */

export interface HistoryEntry {
  order: Order
  delivered: 'sheet' | 'sheet-sent' | 'local-api' | 'failed'
  savedAt: string
}

export function readOrderHistory(): HistoryEntry[] {
  try {
    const raw = JSON.parse(localStorage.getItem(HISTORY_KEY) ?? '[]')
    return Array.isArray(raw) ? raw : []
  } catch {
    return []
  }
}

function remember(order: Order, delivered: HistoryEntry['delivered']) {
  try {
    const rest = readOrderHistory().filter((h) => h.order.id !== order.id)
    // 30 останніх замовлень вистачає для «копії», і localStorage не переповнюється
    localStorage.setItem(HISTORY_KEY, JSON.stringify([...rest, { order, delivered, savedAt: new Date().toISOString() }].slice(-30)))
  } catch {
    /* приватний режим або переповнене сховище: замовлення вже надіслане */
  }
}

/** Копія замовлення у файлі .json */
export function downloadOrderJson(order: Order) {
  const blob = new Blob([JSON.stringify(sheetPayload(order), null, 2)], { type: 'application/json' })
  const url = URL.createObjectURL(blob)
  const a = Object.assign(document.createElement('a'), { href: url, download: `${order.id}.json` })
  document.body.append(a)
  a.click()
  a.remove()
  window.setTimeout(() => URL.revokeObjectURL(url), 1000)
}

/* --------------------------- Замовлення --------------------------- */

export async function submitOrder(draft: Order): Promise<{ order: Order; storage: OrderStorage }> {
  if (await hasLocalApi()) {
    const res = await postLocal<{ order: Order; storage: string }>('/orders', draft)
    let sheet = false
    if (HAS_SHEET) sheet = await postSheet(sheetPayload(res.order)).then(() => true, () => false)
    remember(res.order, 'local-api')
    return { order: res.order, storage: { kind: 'local-api', file: res.storage, sheet } }
  }

  // Статичний хостинг: остаточний номер видає браузер, clientRef лишається як є
  // Номер виводиться з clientRef (WEB-… → STK-…): повторна спроба шле той самий номер, і таблиця не створить дубль
  const order: Order = { ...draft, id: draft.id.replace(/^[A-Z]+-/, 'STK-'), clientRef: draft.id }
  if (!HAS_SHEET) {
    remember(order, 'failed')
    throw new Error('Приймання замовлень на сайті ще не налаштоване. Зателефонуйте нам, і менеджер оформить замовлення.')
  }
  try {
    const result = await postSheet(sheetPayload(order))
    remember(order, result === 'confirmed' ? 'sheet' : 'sheet-sent')
    return { order, storage: { kind: result === 'confirmed' ? 'sheet' : 'sheet-sent' } }
  } catch (e) {
    remember(order, 'failed')
    throw e
  }
}

export async function submitWholesale(request: WholesaleInput): Promise<{ id: string }> {
  if (await hasLocalApi()) {
    const res = await postLocal<{ id: string }>('/wholesale', request)
    if (HAS_SHEET) void postSheet({ type: 'wholesale', request: { ...request, id: res.id, createdAt: new Date().toISOString() } }).catch(() => undefined)
    return { id: res.id }
  }
  if (!HAS_SHEET) throw new Error('Приймання заявок ще не налаштоване.')
  const id = generateOrderId('OPT')
  await postSheet({ type: 'wholesale', request: { ...request, id, createdAt: new Date().toISOString() } })
  return { id }
}
