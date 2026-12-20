import type { Order } from '../types'
import { CONTACTS } from '../data/company'
import { formatDateTime } from './format'

type Cell = string | number | null

/**
 * Клієнтський генератор специфікації замовлення (.xlsx).
 * Бібліотека xlsx завантажується динамічно — не збільшує початковий бандл.
 */
export async function exportOrderExcel(order: Order): Promise<void> {
  const XLSX = await import('xlsx')

  const head: Cell[][] = [
    ['STAROK — специфікація замовлення'],
    [`${CONTACTS.phoneDisplay} · ${CONTACTS.email}`],
    [],
    ['Номер замовлення', order.id],
    ['Дата і час', formatDateTime(order.createdAt)],
    ['Статус', order.status],
    [],
    ['ДАНІ КЛІЄНТА'],
    ['ПІБ', order.customer.fullName],
    ['Телефон', order.customer.phone],
    ['Email', order.customer.email || '—'],
    ['Тип клієнта', order.customer.clientTypeLabel],
    ...(order.customer.clientType !== 'individual'
      ? [
          ['Компанія', order.customer.companyName || '—'],
          [order.customer.clientType === 'company' ? 'ЄДРПОУ' : 'ІПН / РНОКПП', order.customer.edrpou || '—'],
        ]
      : []),
    [],
    ['ДОСТАВКА ТА ОПЛАТА'],
    ['Спосіб доставки', order.delivery.methodLabel],
    ['Місто', order.delivery.city || '—'],
    ['Відділення / поштомат', order.delivery.branch || '—'],
    ['Оплата', order.payment.methodLabel],
    ['Коментар', order.comment || '—'],
    [],
  ]

  const tableHeaderRow = head.length
  const table: Cell[][] = [
    ['№', 'Артикул', 'Найменування', 'Категорія', 'Од. виміру', 'Ціна, ₴', 'Кількість', 'Сума, ₴'],
    ...order.items.map((l, i) => [i + 1, l.sku, l.name, l.category, l.unit, l.price, l.qty, l.sum]),
    [],
    ['', '', '', '', '', '', 'РАЗОМ, ₴', order.total],
  ]

  const ws = XLSX.utils.aoa_to_sheet([...head, ...table])

  // Формат валюти / чисел у таблиці позицій
  const firstItemRow = tableHeaderRow + 1
  const lastItemRow = tableHeaderRow + order.items.length
  for (let r = firstItemRow; r <= lastItemRow + 2; r++) {
    for (const c of [5, 7]) {
      const ref = XLSX.utils.encode_cell({ r, c })
      const cell = ws[ref]
      if (cell && typeof cell.v === 'number') cell.z = '#,##0.00'
    }
  }

  ws['!cols'] = [{ wch: 22 }, { wch: 20 }, { wch: 58 }, { wch: 14 }, { wch: 11 }, { wch: 12 }, { wch: 11 }, { wch: 14 }]
  ws['!merges'] = [
    { s: { r: 0, c: 0 }, e: { r: 0, c: 7 } },
    { s: { r: 1, c: 0 }, e: { r: 1, c: 7 } },
  ]
  ws['!autofilter'] = {
    ref: XLSX.utils.encode_range({ s: { r: tableHeaderRow, c: 0 }, e: { r: lastItemRow, c: 7 } }),
  }

  const wb = XLSX.utils.book_new()
  wb.Props = { Title: `Замовлення ${order.id}`, Author: 'Starok', CreatedDate: new Date(order.createdAt) }
  XLSX.utils.book_append_sheet(wb, ws, 'Замовлення')
  XLSX.writeFile(wb, `Starok_${order.id}.xlsx`, { compression: true })
}
