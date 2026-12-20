export type CategoryId =
  | 'bolts'
  | 'nuts'
  | 'self-tapping'
  | 'rigging'
  | 'washers'
  | 'pins'
  | 'screws'

export type CategoryFilter = CategoryId | 'all'

export interface Category {
  id: CategoryId
  label: string
  /** Коротке технічне пояснення для вкладки / порожнього стану */
  hint: string
}

export type Unit = 'кг' | '100 шт' | 'шт' | 'м'

export type Coating = 'Цинк' | 'Жовтий цинк' | 'Оксидоване'

export interface Product {
  id: number
  /** Внутрішній артикул Starok */
  sku: string
  name: string
  category: CategoryId
  price: number
  unit: Unit
  image: string
  /** Стандарт: DIN 933, DIN 975 тощо */
  standard?: string
  /** Розмір / типорозмір: М10×100, 4,2×13 */
  size?: string
  /** Клас міцності: 4.8, 5.8, 10.9 */
  strengthClass?: string
  coating?: Coating
  /** Фасування / кількість у кг (з назви старого каталогу) */
  packInfo?: string
  description: string
}

export interface CartItem {
  productId: number
  qty: number
}

export type SortMode = 'default' | 'price-asc' | 'price-desc' | 'name-asc' | 'name-desc'

export interface CatalogFilters {
  category: CategoryFilter
  query: string
  sort: SortMode
  priceMin: number | null
  priceMax: number | null
  standards: string[]
  /** Діаметр різьби: «М10» (виводиться з поля size) */
  diameters: string[]
  strengthClasses: string[]
  coatings: Coating[]
  units: Unit[]
}

export type MultiFilterKey = 'standards' | 'diameters' | 'strengthClasses' | 'coatings' | 'units'

export type ClientType = 'individual' | 'fop' | 'company'
export type DeliveryMethod = 'nova-poshta' | 'ukrposhta' | 'pickup'
export type PaymentMethod = 'cod' | 'iban' | 'cashless'

export interface CheckoutFormData {
  fullName: string
  phone: string
  email: string
  clientType: ClientType
  companyName: string
  edrpou: string
  delivery: DeliveryMethod
  city: string
  branch: string
  payment: PaymentMethod
  comment: string
}

export interface OrderLine {
  productId: number
  sku: string
  name: string
  category: string
  unit: Unit
  price: number
  qty: number
  sum: number
}

export interface Order {
  id: string
  /** Ключ ідемпотентності, який надіслав браузер */
  clientRef?: string
  createdAt: string
  status: string
  customer: {
    fullName: string
    phone: string
    email: string
    clientType: ClientType
    clientTypeLabel: string
    companyName: string
    edrpou: string
  }
  delivery: {
    method: DeliveryMethod
    methodLabel: string
    city: string
    branch: string
  }
  payment: {
    method: PaymentMethod
    methodLabel: string
  }
  comment: string
  items: OrderLine[]
  itemsCount: number
  total: number
}

export interface WholesaleRequest {
  id: string
  createdAt: string
  companyName: string
  contactName: string
  phone: string
  email: string
  categories: string[]
  volume: string
  comment: string
}

export type SubmitMode = 'remote' | 'demo'

export interface SubmitResult {
  mode: SubmitMode
}

export type InfoPage = 'delivery' | 'about' | 'wholesale' | 'contacts'
