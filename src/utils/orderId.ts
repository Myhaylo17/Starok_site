/** STK-20261219-482193: шість випадкових цифр, щоб номери різних покупців за день не збігались */
export function generateOrderId(prefix = 'STK', date = new Date()): string {
  const y = date.getFullYear()
  const m = String(date.getMonth() + 1).padStart(2, '0')
  const d = String(date.getDate()).padStart(2, '0')
  const rand = new Uint32Array(1)
  crypto.getRandomValues(rand)
  const n = String(100000 + (rand[0] % 900000))
  return `${prefix}-${y}${m}${d}-${n}`
}
