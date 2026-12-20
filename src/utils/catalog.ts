import type { CatalogFilters, Coating, Product, Unit } from '../types'
import { CATEGORY_LABEL, PRODUCTS } from '../data/products'

export const DEFAULT_FILTERS: CatalogFilters = {
  category: 'all',
  query: '',
  sort: 'default',
  priceMin: null,
  priceMax: null,
  standards: [],
  diameters: [],
  strengthClasses: [],
  coatings: [],
  units: [],
}

/* ================================================================
   ПОШУК
   Нормалізація зводить кирилицю/латиницю, «х/×/*», коми та пробіли до одного виду:
   «М10х100» == «M10x100» == «m10 x 100»;  «ДИН 933» == «DIN 933» == «din933»;  «933» ⊂ «din933».
================================================================ */

/** Візуально однакові кириличні літери, що трапляються в розмірах і кодах → латиниця */
const LOOKALIKE: Record<string, string> = {
  м: 'm', х: 'x', '×': 'x', '*': 'x', а: 'a', в: 'b', е: 'e', к: 'k', н: 'h', о: 'o', р: 'p', с: 'c', т: 't', у: 'y', і: 'i',
}

export function normalizeSearch(s: string): string {
  let out = s.toLowerCase().replace(/ё/g, 'е')
  // Транслітерація стандартів до заміни літер
  out = out.replace(/дин/g, 'din').replace(/гост/g, 'gost')
  out = out.replace(/[мх×*аевкнорстуі]/g, (c) => LOOKALIKE[c] ?? c)
  return out
    .replace(/,/g, '.')
    .replace(/din\s*/g, 'din')
    .replace(/gost\s*/g, 'gost')
    .replace(/(\d)\s*x\s*(\d)/g, '$1x$2')
    .replace(/\bm\s+(\d)/g, 'm$1')
    .replace(/[«»"'()]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

interface Indexed {
  all: string
  strong: string
}

const indexCache = new WeakMap<Product, Indexed>()

function indexOf(p: Product): Indexed {
  const cached = indexCache.get(p)
  if (cached) return cached
  const strong = normalizeSearch([p.standard, p.size, p.sku, p.strengthClass && `кл ${p.strengthClass}`].filter(Boolean).join(' '))
  const all = normalizeSearch(
    [p.name, p.sku, CATEGORY_LABEL[p.category], p.standard, p.size, p.strengthClass, p.coating, p.packInfo, diameterOf(p)]
      .filter(Boolean)
      .join(' '),
  )
  const idx = { all, strong }
  indexCache.set(p, idx)
  return idx
}

const tokensOf = (query: string) => normalizeSearch(query).split(' ').filter(Boolean)

export function matchesQuery(p: Product, query: string): boolean {
  const tokens = tokensOf(query)
  if (!tokens.length) return true
  const { all } = indexOf(p)
  return tokens.every((t) => all.includes(t))
}

/** Релевантність: збіг у стандарті/розмірі/артикулі важить більше, ніж у назві */
function score(p: Product, tokens: string[]): number {
  const { all, strong } = indexOf(p)
  let s = 0
  for (const t of tokens) {
    if (!all.includes(t)) return -1
    const esc = t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
    if (strong.includes(t)) s += 4
    // точний збіг цілого токена (M10x100 ≠ m10x1000) важить найбільше
    if (new RegExp(`(^|[\\s(])${esc}($|[\\s,)])`).test(all)) s += 8
    if (new RegExp(`(^|\\s)${esc}`).test(all)) s += 2
    s += 1
  }
  return s
}

export interface SearchResult {
  items: Product[]
  total: number
}

export function searchProducts(query: string, limit = 7, list: readonly Product[] = PRODUCTS): SearchResult {
  const tokens = tokensOf(query)
  if (!tokens.length) return { items: [], total: 0 }
  const ranked = list
    .map((p) => ({ p, s: score(p, tokens) }))
    .filter((r) => r.s >= 0)
    .sort((a, b) => b.s - a.s || a.p.price - b.p.price)
  return { items: ranked.slice(0, limit).map((r) => r.p), total: ranked.length }
}

/** Класи символів для підсвічування збігу в оригінальному (ненормалізованому) тексті */
const CHAR_CLASS: Record<string, string> = {
  m: '[mмМM]', x: '[xхХX×*]', a: '[aаАA]', b: '[bвВB]', e: '[eеЕE]', k: '[kкКK]', h: '[hнНH]', o: '[oоОO]',
  p: '[pрРP]', c: '[cсСC]', t: '[tтТT]', y: '[yуУY]', i: '[iіІI]', '.': '[.,]',
}

function tokenPattern(token: string): string {
  const parts: string[] = []
  let body = token
  for (const [norm, alt] of [['din', '(?:din|дин)'], ['gost', '(?:гост|gost)']] as const) {
    if (token.startsWith(norm)) {
      parts.push(`${alt}\\s*`)
      body = token.slice(norm.length)
    }
  }
  for (let i = 0; i < body.length; i++) {
    const ch = body[i]!
    const prev = body[i - 1]
    // дозволяємо пробіл між літерою і цифрою та навколо «x»
    if (prev && (/\d/.test(ch) !== /\d/.test(prev) || ch === 'x' || prev === 'x')) parts.push('\\s*')
    parts.push(CHAR_CLASS[ch] ?? ch.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'))
  }
  return parts.join('')
}

export interface TextPart {
  text: string
  hit: boolean
}

export function highlightParts(text: string, query: string): TextPart[] {
  const tokens = tokensOf(query).filter((t) => t.length > 0)
  if (!tokens.length) return [{ text, hit: false }]
  let re: RegExp
  try {
    re = new RegExp(tokens.map(tokenPattern).sort((a, b) => b.length - a.length).join('|'), 'gi')
  } catch {
    return [{ text, hit: false }]
  }
  const out: TextPart[] = []
  let last = 0
  for (const m of text.matchAll(re)) {
    if (!m[0]) continue
    const i = m.index ?? 0
    if (i > last) out.push({ text: text.slice(last, i), hit: false })
    out.push({ text: m[0], hit: true })
    last = i + m[0].length
  }
  if (last < text.length) out.push({ text: text.slice(last), hit: false })
  return out
}

/* ================================================================
   ФІЛЬТРИ
================================================================ */

/** «М10×100» → «М10»; для саморізів/шурупів без метричної різьби — undefined */
export function diameterOf(p: Product): string | undefined {
  const m = p.size?.match(/^[МM](\d+)/)
  return m ? `М${m[1]}` : undefined
}

export function applyFilters(list: readonly Product[], f: CatalogFilters, ignoreCategory = false): Product[] {
  const tokensActive = f.query.trim() !== ''
  const out = list.filter((p) => {
    if (!ignoreCategory && f.category !== 'all' && p.category !== f.category) return false
    if (f.priceMin !== null && p.price < f.priceMin) return false
    if (f.priceMax !== null && p.price > f.priceMax) return false
    if (f.standards.length && (!p.standard || !f.standards.includes(p.standard))) return false
    if (f.diameters.length) {
      const d = diameterOf(p)
      if (!d || !f.diameters.includes(d)) return false
    }
    if (f.strengthClasses.length && (!p.strengthClass || !f.strengthClasses.includes(p.strengthClass))) return false
    if (f.coatings.length && (!p.coating || !f.coatings.includes(p.coating))) return false
    if (f.units.length && !f.units.includes(p.unit)) return false
    return matchesQuery(p, f.query)
  })

  switch (f.sort) {
    case 'price-asc':
      out.sort((a, b) => a.price - b.price)
      break
    case 'price-desc':
      out.sort((a, b) => b.price - a.price)
      break
    case 'name-asc':
      out.sort((a, b) => a.name.localeCompare(b.name, 'uk'))
      break
    case 'name-desc':
      out.sort((a, b) => b.name.localeCompare(a.name, 'uk'))
      break
    default:
      if (tokensActive) {
        const tokens = tokensOf(f.query)
        out.sort((a, b) => score(b, tokens) - score(a, tokens))
      }
      break
  }
  return out
}

export interface FacetOptions {
  standards: string[]
  diameters: string[]
  strengthClasses: string[]
  coatings: Coating[]
  units: Unit[]
  priceRange: [number, number]
}

const num = (s: string) => Number(s.replace(/[^\d.]/g, ''))

/** Фасети будуються з реальних полів датасету — нові стандарти/покриття з’являться автоматично. */
export function buildFacets(list: readonly Product[]): FacetOptions {
  const standards = new Set<string>()
  const diameters = new Set<string>()
  const strength = new Set<string>()
  const coatings = new Set<Coating>()
  const units = new Set<Unit>()
  let min = Number.POSITIVE_INFINITY
  let max = 0
  for (const p of list) {
    if (p.standard) standards.add(p.standard)
    const d = diameterOf(p)
    if (d) diameters.add(d)
    if (p.strengthClass) strength.add(p.strengthClass)
    if (p.coating) coatings.add(p.coating)
    units.add(p.unit)
    min = Math.min(min, p.price)
    max = Math.max(max, p.price)
  }
  return {
    standards: [...standards].sort((a, b) => num(a) - num(b)),
    diameters: [...diameters].sort((a, b) => num(a) - num(b)),
    strengthClasses: [...strength].sort((a, b) => num(a) - num(b)),
    coatings: [...coatings],
    units: [...units],
    priceRange: [Math.floor(min === Number.POSITIVE_INFINITY ? 0 : min), Math.ceil(max)],
  }
}

export function activeFilterCount(f: CatalogFilters): number {
  return (
    f.standards.length +
    f.diameters.length +
    f.strengthClasses.length +
    f.coatings.length +
    f.units.length +
    (f.priceMin !== null ? 1 : 0) +
    (f.priceMax !== null ? 1 : 0)
  )
}

/** Кількість позицій у категорії (для стрічки категорій і табів) */
export function countByCategory(list: readonly Product[] = PRODUCTS): Map<string, number> {
  const map = new Map<string, number>([['all', list.length]])
  for (const p of list) map.set(p.category, (map.get(p.category) ?? 0) + 1)
  return map
}
