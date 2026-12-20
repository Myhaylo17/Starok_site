/** Залишає лише цифри українського номера у форматі 380XXXXXXXXX (до 12 цифр). */
export function normalizeUaDigits(raw: string): string {
  let d = raw.replace(/\D/g, '')
  if (d.startsWith('0')) d = `38${d}`
  else if (d.startsWith('80')) d = `3${d}`
  else if (d.length > 0 && !d.startsWith('380')) d = `380${d}`
  return d.slice(0, 12)
}

/** Маска: +380 (67) 902-55-18 */
export function formatUaPhone(raw: string): string {
  const d = normalizeUaDigits(raw)
  if (!d) return ''
  const op = d.slice(3, 5)
  const a = d.slice(5, 8)
  const b = d.slice(8, 10)
  const c = d.slice(10, 12)
  let out = '+380'
  if (op) out += ` (${op}`
  if (op.length === 2) out += ')'
  if (a) out += ` ${a}`
  if (b) out += `-${b}`
  if (c) out += `-${c}`
  return out
}

/** Валідний мобільний / стаціонарний номер України: +380 + 9 цифр */
export const isValidUaPhone = (raw: string): boolean => /^380\d{9}$/.test(normalizeUaDigits(raw))

/** E.164 для запису в таблицю: +380679025518 */
export const toE164 = (raw: string): string => `+${normalizeUaDigits(raw)}`
