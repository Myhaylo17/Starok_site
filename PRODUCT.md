# Starok — product truth

## What it is
Online shop for fasteners (since 2014, Ukraine): bolts (DIN 603/931/933), nuts, threaded studs (DIN 975/976),
self-tapping screws, wood screws, washers (DIN 9021) and rigging (DIN 1480 turnbuckles, shackles, carabiners, chain).
Retail and wholesale. On the deployed static site orders go to a Google Sheet via Apps Script (`VITE_ORDERS_SHEET_URL`); in local dev the API also writes `data/orders.json`. A copy is always kept in the buyer’s localStorage, and the order can be exported to .xlsx. Delivery by Nova Poshta /
Ukrposhta in 1–3 days, or pickup. Payment: cash on delivery, IBAN invoice, cashless for ФОП / ТОВ.

## Users
- **Site foreman / installer on a phone** — knows exactly what they need ("DIN 933 M10x100, zinc"), types it
  in Cyrillic or Latin, wants price per unit (kg / 100 pcs / pcs / m) and to add to cart in seconds.
- **Procurement manager of a ТОВ / ФОП** — buys by specification, needs a wholesale price list, invoice,
  cashless payment and a clear dispatch time.
- **Private craftsman** — browses by category, compares sizes and coatings, orders small quantities.

## Brand commitments (редизайн 2026-12)
- Візуальна мова «Складський лоток»: оцинкована сталь, етикетки лотків, маркування класу міцності. Не темний SaaS-шаблон.
- Колір дії: синій складських лотків `#2448C8`. Покриття (цинк, жовтий цинк, оксид) показуються як матеріал, не як декор.
- Фото товарів зняті на білому фоні: завжди на білих поверхнях.
- Контакти, дані товарів, ціни, логіка кошика та зберігання замовлень — правда продукту, не вигадуються.
- Подробиці: `.interface-design/system.md`.

## Surface modes
- Hero: Persuade. Category strip, catalog, search, cart, checkout: Operate.
