/** Контакти та бізнес-дані Starok (перенесено зі старого сайту). */
export const CONTACTS = {
  brand: 'Starok',
  since: 2014,
  phoneDisplay: '+38 (067) 902-55-18',
  phoneHref: 'tel:+380679025518',
  email: 'andreas.zartmet@gmail.com',
  emailHref: 'mailto:andreas.zartmet@gmail.com',
  telegram: 'https://t.me/starok',
  viber: 'viber://chat?number=%2B380679025518',
} as const

export const TRUST_METRICS = [
  { value: '2014', label: 'на ринку з', mono: true },
  { value: '5000+', label: 'позицій на складі', mono: true },
  { value: '1–3', label: 'дні доставка по Україні', mono: true },
  { value: 'DIN/ГОСТ', label: 'стандарти якості', mono: true },
  { value: 'Опт', label: 'і роздріб, гнучкі ціни', mono: false },
] as const
