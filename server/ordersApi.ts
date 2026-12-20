import { mkdir, readFile, rename, writeFile } from 'node:fs/promises'
import path from 'node:path'
import type { IncomingMessage, ServerResponse } from 'node:http'
import type { Plugin, ViteDevServer } from 'vite'

/* ================================================================
   Локальне API замовлень: записує кожне замовлення у data/orders.json,
   заявки на опт у data/wholesale.json. Працює в `vite` і `vite preview`.

   - Ціни, назви й артикули беруться з каталогу на сервері, а не від клієнта.
   - ID: STK-РРРРММДД-NNNN, послідовний у межах дня.
   - Ідемпотентність: повтор із тим самим clientRef повертає вже збережене замовлення.
   - Запис атомарний (tmp → rename) і послідовний (черга), щоб паралельні
     запити не перезаписали файл.
================================================================ */

interface CatalogProduct {
  id: number
  sku: string
  name: string
  category: string
  price: number
  unit: string
}

type LoadCatalog = () => Promise<{ products: CatalogProduct[]; labels: Record<string, string> }>

const MAX_BODY = 64 * 1024
const round2 = (n: number) => Math.round(n * 100) / 100

class HttpError extends Error {
  constructor(
    readonly status: number,
    message: string,
  ) {
    super(message)
  }
}

function readBody(req: IncomingMessage): Promise<unknown> {
  return new Promise((resolve, reject) => {
    let size = 0
    const chunks: Buffer[] = []
    req.on('data', (c: Buffer) => {
      size += c.length
      if (size > MAX_BODY) {
        reject(new HttpError(413, 'Запит завеликий'))
        req.destroy()
        return
      }
      chunks.push(c)
    })
    req.on('end', () => {
      try {
        resolve(JSON.parse(Buffer.concat(chunks).toString('utf8') || 'null'))
      } catch {
        reject(new HttpError(400, 'Некоректний JSON'))
      }
    })
    req.on('error', reject)
  })
}

function send(res: ServerResponse, status: number, body: unknown) {
  res.statusCode = status
  res.setHeader('Content-Type', 'application/json; charset=utf-8')
  res.setHeader('Cache-Control', 'no-store')
  res.end(JSON.stringify(body))
}

/** Файлове сховище з послідовною чергою запису */
function jsonStore(file: string) {
  let queue: Promise<unknown> = Promise.resolve()
  const read = async (): Promise<Record<string, unknown>[]> => {
    try {
      const data: unknown = JSON.parse(await readFile(file, 'utf8'))
      return Array.isArray(data) ? (data as Record<string, unknown>[]) : []
    } catch (e) {
      if ((e as NodeJS.ErrnoException).code === 'ENOENT') return []
      throw e
    }
  }
  const write = async (list: unknown[]) => {
    await mkdir(path.dirname(file), { recursive: true })
    const tmp = `${file}.${process.pid}.${Date.now()}.tmp`
    await writeFile(tmp, `${JSON.stringify(list, null, 2)}\n`, 'utf8')
    await rename(tmp, file)
  }
  /** Транзакція: прочитати → змінити → записати, строго по черзі */
  const tx = <T>(fn: (list: Record<string, unknown>[]) => Promise<{ list?: unknown[]; result: T }> | { list?: unknown[]; result: T }): Promise<T> => {
    const run = queue.then(async () => {
      const list = await read()
      const { list: next, result } = await fn(list)
      if (next) await write(next)
      return result
    })
    queue = run.catch(() => undefined)
    return run
  }
  return { read, tx }
}

function dayStamp(d: Date) {
  return `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, '0')}${String(d.getDate()).padStart(2, '0')}`
}

function nextId(prefix: string, list: Record<string, unknown>[], now: Date) {
  const stem = `${prefix}-${dayStamp(now)}-`
  let max = 0
  for (const o of list) {
    const id = typeof o.id === 'string' ? o.id : ''
    if (id.startsWith(stem)) max = Math.max(max, Number(id.slice(stem.length)) || 0)
  }
  return `${stem}${String(max + 1).padStart(4, '0')}`
}

const str = (v: unknown, max = 300) => (typeof v === 'string' ? v.trim().slice(0, max) : '')
const PHONE = /^\+380\d{9}$/
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/

const CLIENT = { individual: 'Фізична особа', fop: 'ФОП', company: 'ТОВ' } as const
const DELIVERY = { 'nova-poshta': 'Нова Пошта', ukrposhta: 'Укрпошта', pickup: 'Самовивіз' } as const
const PAYMENT = { cod: 'Післяплата', iban: 'На рахунок IBAN', cashless: 'Безготівково для ФОП і ТОВ' } as const

function pick<T extends Record<string, string>>(map: T, v: unknown, field: string): keyof T {
  if (typeof v === 'string' && v in map) return v as keyof T
  throw new HttpError(422, `Некоректне поле: ${field}`)
}

async function buildOrder(body: unknown, loadCatalog: LoadCatalog, list: Record<string, unknown>[]) {
  if (!body || typeof body !== 'object') throw new HttpError(400, 'Порожнє замовлення')
  const b = body as Record<string, any>
  const customer = b.customer ?? {}
  const delivery = b.delivery ?? {}

  const fullName = str(customer.fullName, 120).replace(/\s+/g, ' ')
  if (fullName.split(' ').length < 2) throw new HttpError(422, 'Вкажіть прізвище та ім’я')
  const phone = str(customer.phone, 20)
  if (!PHONE.test(phone)) throw new HttpError(422, 'Некоректний телефон')
  const email = str(customer.email, 120)
  if (email && !EMAIL.test(email)) throw new HttpError(422, 'Некоректний email')
  const clientType = pick(CLIENT, customer.clientType, 'clientType')
  const companyName = clientType === 'individual' ? '' : str(customer.companyName, 160)
  const edrpou = clientType === 'individual' ? '' : str(customer.edrpou, 12).replace(/\D/g, '')
  if (clientType === 'company' && edrpou.length !== 8) throw new HttpError(422, 'Код ЄДРПОУ має 8 цифр')
  if (clientType === 'fop' && edrpou.length !== 10) throw new HttpError(422, 'ІПН має 10 цифр')
  if (clientType !== 'individual' && !companyName) throw new HttpError(422, 'Вкажіть назву компанії або ФОП')

  const method = pick(DELIVERY, delivery.method, 'delivery')
  const city = method === 'pickup' ? '' : str(delivery.city, 120)
  const branch = method === 'pickup' ? '' : str(delivery.branch, 160)
  if (method !== 'pickup' && (!city || !branch)) throw new HttpError(422, 'Вкажіть місто і відділення')
  const payment = pick(PAYMENT, b.payment?.method, 'payment')
  if (payment === 'cashless' && clientType === 'individual') throw new HttpError(422, 'Безготівковий розрахунок доступний для ФОП і ТОВ')

  const rawItems: unknown[] = Array.isArray(b.items) ? b.items : []
  if (!rawItems.length || rawItems.length > 200) throw new HttpError(422, 'У замовленні немає товарів')

  const { products, labels } = await loadCatalog()
  const byId = new Map(products.map((p) => [p.id, p]))
  const seen = new Set<number>()
  const items = rawItems.map((raw) => {
    const r = (raw ?? {}) as Record<string, unknown>
    const p = byId.get(Number(r.productId))
    if (!p || seen.has(p.id)) throw new HttpError(422, 'Товар не знайдено в каталозі')
    seen.add(p.id)
    const qty = Number(r.qty)
    if (!Number.isInteger(qty) || qty < 1 || qty > 9999) throw new HttpError(422, `Некоректна кількість: ${p.name}`)
    if (typeof r.price === 'number' && round2(r.price) !== p.price) throw new HttpError(409, `Ціна на «${p.name}» змінилася. Оновіть сторінку`)
    return { productId: p.id, sku: p.sku, name: p.name, category: labels[p.category] ?? p.category, unit: p.unit, price: p.price, qty, sum: round2(p.price * qty) }
  })

  const now = new Date()
  return {
    id: nextId('STK', list, now),
    clientRef: str(b.id, 40),
    createdAt: now.toISOString(),
    status: 'Нове',
    customer: { fullName, phone, email, clientType, clientTypeLabel: CLIENT[clientType], companyName, edrpou },
    delivery: { method, methodLabel: DELIVERY[method], city, branch },
    payment: { method: payment, methodLabel: PAYMENT[payment] },
    comment: str(b.comment, 1000),
    items,
    itemsCount: items.length,
    total: round2(items.reduce((s, i) => s + i.sum, 0)),
  }
}

function buildWholesale(body: unknown, list: Record<string, unknown>[]) {
  const b = (body ?? {}) as Record<string, unknown>
  const contactName = str(b.contactName, 120)
  if (contactName.length < 2) throw new HttpError(422, 'Вкажіть ім’я')
  const phone = str(b.phone, 20)
  if (!PHONE.test(phone)) throw new HttpError(422, 'Некоректний телефон')
  const email = str(b.email, 120)
  if (email && !EMAIL.test(email)) throw new HttpError(422, 'Некоректний email')
  const now = new Date()
  return {
    id: nextId('OPT', list, now),
    createdAt: now.toISOString(),
    companyName: str(b.companyName, 160),
    contactName,
    phone,
    email,
    categories: Array.isArray(b.categories) ? b.categories.filter((c): c is string => typeof c === 'string').slice(0, 20) : [],
    volume: str(b.volume, 300),
    comment: str(b.comment, 2000),
  }
}

export function ordersApi(): Plugin {
  const root = process.cwd()
  const ordersFile = path.join(root, 'data', 'orders.json')
  const wholesaleFile = path.join(root, 'data', 'wholesale.json')
  const orders = jsonStore(ordersFile)
  const wholesale = jsonStore(wholesaleFile)
  const rel = (f: string) => path.relative(root, f).split(path.sep).join('/')

  let loader: ViteDevServer | null = null
  let ownLoader = false
  const loadCatalog: LoadCatalog = async () => {
    if (!loader) {
      // vite preview не має графа модулів: піднімаємо легкий SSR-завантажувач один раз
      const { createServer } = await import('vite')
      loader = await createServer({ configFile: false, root, logLevel: 'silent', server: { middlewareMode: true, hmr: false, ws: false }, appType: 'custom', optimizeDeps: { noDiscovery: true, include: [] } })
      ownLoader = true
    }
    const mod = (await loader.ssrLoadModule('/src/data/products.ts')) as { PRODUCTS: CatalogProduct[]; CATEGORY_LABEL: Record<string, string> }
    return { products: mod.PRODUCTS, labels: mod.CATEGORY_LABEL }
  }

  const handler = async (req: IncomingMessage, res: ServerResponse, next: () => void) => {
    const url = (req.url ?? '').split('?')[0]
    if (!url?.startsWith('/api/')) return next()
    try {
      if (url === '/api/health' && req.method === 'GET') {
        const [o, w] = await Promise.all([orders.read(), wholesale.read()])
        return send(res, 200, { ok: true, orders: o.length, wholesale: w.length, storage: { orders: rel(ordersFile), wholesale: rel(wholesaleFile) } })
      }
      if (url === '/api/orders' && req.method === 'POST') {
        const body = await readBody(req)
        const clientRef = str((body as Record<string, unknown> | null)?.id, 40)
        const { order, created } = await orders.tx(async (list) => {
          const dup = clientRef ? list.find((o) => o.clientRef === clientRef) : undefined
          if (dup) return { result: { order: dup, created: false } }
          const o = await buildOrder(body, loadCatalog, list)
          return { list: [...list, o], result: { order: o as Record<string, unknown>, created: true } }
        })
        return send(res, created ? 201 : 200, { ok: true, order, storage: rel(ordersFile) })
      }
      if (url === '/api/wholesale' && req.method === 'POST') {
        const body = await readBody(req)
        const request = await wholesale.tx((list) => {
          const r = buildWholesale(body, list)
          return { list: [...list, r], result: r }
        })
        return send(res, 201, { ok: true, id: request.id, storage: rel(wholesaleFile) })
      }
      return send(res, 404, { ok: false, error: 'Не знайдено' })
    } catch (e) {
      const status = e instanceof HttpError ? e.status : 500
      if (status === 500) console.error('[orders-api]', e)
      return send(res, status, { ok: false, error: e instanceof HttpError ? e.message : 'Помилка сервера під час збереження' })
    }
  }

  return {
    name: 'starok-orders-api',
    configureServer(server) {
      loader = server
      server.middlewares.use((req, res, next) => void handler(req, res, next))
    },
    configurePreviewServer(server) {
      server.middlewares.use((req, res, next) => void handler(req, res, next))
      server.httpServer?.once('close', () => {
        if (ownLoader) void loader?.close()
      })
    },
  }
}
