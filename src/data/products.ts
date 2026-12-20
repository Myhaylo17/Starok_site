import type { Category, CategoryId, Product } from '../types'

/**
 * КАТАЛОГ STAROK
 * ----------------------------------------------------------------
 * Усі назви, ціни, одиниці виміру та фото перенесено 1:1 зі старого
 * репозиторію (app.js → PRODUCTS). Поля standard / size / strengthClass /
 * coating / packInfo розібрано з назв, щоб працювали фільтри.
 *
 * Як додати товар: скопіюйте будь-який об'єкт, задайте унікальні id і sku,
 * покладіть фото в public/images/ і вкажіть img('назва-файлу.jpg').
 */

const img = (file: string): string => `${import.meta.env.BASE_URL}images/${file}`

export const CATEGORIES: Category[] = [
  { id: 'bolts', label: 'Болти', hint: 'DIN 603 · DIN 931 · DIN 933' },
  { id: 'nuts', label: 'Гайки', hint: 'Шестигранні, кл. 10.9' },
  { id: 'self-tapping', label: 'Саморізи', hint: 'По металу та дереву, з пресшайбою' },
  { id: 'rigging', label: 'Такелаж', hint: 'Тарлепи, карабіни, ланцюги' },
  { id: 'washers', label: 'Шайби', hint: 'Збільшені DIN 9021' },
  { id: 'pins', label: 'Шпильки', hint: 'Різьбові DIN 975 / DIN 976' },
  { id: 'screws', label: 'Шурупи', hint: 'TORX, теслярські, універсальні' },
]

export const CATEGORY_LABEL: Record<CategoryId, string> = CATEGORIES.reduce(
  (acc, c) => ({ ...acc, [c.id]: c.label }),
  {} as Record<CategoryId, string>,
)

const D = {
  din603:
    'Болт з напівкруглою (грибовидною) головкою та квадратним підголовником, що не дає болту прокручуватися в дереві. Використовується для з’єднання дерев’яних конструкцій, меблів, огорож.',
  din931:
    'Високоміцний болт з шестигранною головкою і неповною різьбою. Клас 10.9 — для навантажених вузлів у машинобудуванні та металоконструкціях.',
  din933:
    'Болт з шестигранною головкою і повною різьбою. Універсальне кріплення для металоконструкцій, обладнання та будівництва.',
  nut: 'Шестигранна гайка для болтів і різьбових шпильок відповідного діаметра. Продається на вагу — зручно для великих об’ємів.',
  nut109: 'Високоміцна шестигранна гайка класу 10 (пара до болтів 10.9) для відповідальних різьбових з’єднань.',
  tapPress:
    'Саморіз з напівкруглою головкою і пресшайбою — збільшена площа притиску для кріплення листового металу та профілю.',
  tapDrill: 'Саморіз з пресшайбою та свердлом (буром) — свердлить метал до 2 мм без попереднього отвору.',
  tapWood: 'Саморіз з потайною головкою та крупною різьбою для гіпсокартону й дерева.',
  tapMetal: 'Саморіз з дрібною різьбою для кріплення гіпсокартону до металевого профілю.',
  tapTech: 'Технічний саморіз (клоп) з напівкруглою головкою для з’єднання профілів між собою.',
  tap7981: 'Самонаріз з напівкруглою головкою за DIN 7981 C, гострий кінець. Для тонкого металу, пластику, дерева.',
  turnbuckle: 'Кований тарлеп (талреп) «гак–око» для натягування тросів, розтяжок та ланцюгів.',
  shackleU: 'Такелажна U-подібна скоба з різьбовим пальцем для підйомних та кріпильних робіт.',
  carabiner: 'Пожежний карабін — швидке з’єднання тросів, ланцюгів і такелажу.',
  chain: 'Господарський оцинкований ланцюг для огорож, гойдалок, фіксації вантажів. Ціна за погонний метр.',
  washer: 'Збільшена шайба DIN 9021 (зовнішній діаметр ≈ 3×d) — розподіляє навантаження на м’які матеріали.',
  stud975: 'Різьбова шпилька DIN 975 довжиною 1–2 м. Ріжеться в розмір для анкерування, підвісів і стяжок.',
  stud976: 'Різьбова шпилька DIN 976 з повною метричною різьбою для монтажу інженерних систем та стяжок.',
  screwHex: 'Шуруп з шестигранною головкою (глухар) під ключ — для кріплення бруса, балок, важкого обладнання до дерева.',
  screwTorx: 'Шуруп по дереву з потайною головкою під біту TORX — не зриває шліц, жовтий цинк захищає від корозії.',
  screwCarp: 'Теслярський шуруп з частковою різьбою для дерев’яних каркасів, кроквяних систем, терас.',
  screwCarpDisc: 'Теслярський шуруп з дисковою головкою — великий притиск без шайби для брусів і CLT-панелей.',
  screwUni: 'Універсальний шуруп з потайною головкою для меблів, ДСП, фанери та дерева.',
} as const

export const PRODUCTS: Product[] = [
  // ── Болти ─────────────────────────────────────────────
  { id: 1, sku: 'STK-B-0603-10100', name: 'DIN603 Болт з грибовидною головкою М10х100, кл.4.8, оц', category: 'bolts', price: 116.9, unit: 'кг', image: img('bolt-mushroom.jpg'), standard: 'DIN 603', size: 'М10×100', strengthClass: '4.8', coating: 'Цинк', description: D.din603 },
  { id: 2, sku: 'STK-B-0603-0620', name: 'DIN603 Болт з грибовидною головкою М6х20, кл.4.8, оц', category: 'bolts', price: 123.9, unit: 'кг', image: img('bolt-mushroom.jpg'), standard: 'DIN 603', size: 'М6×20', strengthClass: '4.8', coating: 'Цинк', description: D.din603 },
  { id: 3, sku: 'STK-B-0603-08100', name: 'DIN603 Болт з грибовидною головкою М8х100, кл.4.8, оц', category: 'bolts', price: 120.1, unit: 'кг', image: img('bolt-mushroom.jpg'), standard: 'DIN 603', size: 'М8×100', strengthClass: '4.8', coating: 'Цинк', description: D.din603 },
  { id: 4, sku: 'STK-B-0931-1040', name: 'DIN931 Болт з Шестигранною Головкою М10х40, кл.10.9, оксид', category: 'bolts', price: 474.85, unit: '100 шт', image: img('bolt-hex.jpg'), standard: 'DIN 931', size: 'М10×40', strengthClass: '10.9', coating: 'Оксидоване', description: D.din931 },
  { id: 5, sku: 'STK-B-0931-1250', name: 'DIN931 Болт з Шестигранною Головкою М12х50, кл.10.9, оксид', category: 'bolts', price: 795.79, unit: '100 шт', image: img('bolt-hex.jpg'), standard: 'DIN 931', size: 'М12×50', strengthClass: '10.9', coating: 'Оксидоване', description: D.din931 },
  { id: 6, sku: 'STK-B-0931-1660', name: 'DIN931 Болт з Шестигранною Головкою М16х60, кл.10.9, оксид', category: 'bolts', price: 1736.59, unit: '100 шт', image: img('bolt-hex.jpg'), standard: 'DIN 931', size: 'М16×60', strengthClass: '10.9', coating: 'Оксидоване', description: D.din931 },
  { id: 7, sku: 'STK-B-0933-10100', name: 'DIN933 Болт з Шестигранною Головкою М10х100, кл.5.8, оц', category: 'bolts', price: 109.8, unit: 'кг', image: img('bolt-hex.jpg'), standard: 'DIN 933', size: 'М10×100', strengthClass: '5.8', coating: 'Цинк', description: D.din933 },
  { id: 8, sku: 'STK-B-0933-1220', name: 'DIN933 Болт з Шестигранною Головкою М12х20, кл.5.8, оц', category: 'bolts', price: 118.3, unit: 'кг', image: img('bolt-hex.jpg'), standard: 'DIN 933', size: 'М12×20', strengthClass: '5.8', coating: 'Цинк', description: D.din933 },
  { id: 9, sku: 'STK-B-0933-0820', name: 'DIN933 Болт з Шестигранною Головкою М8х20, кл.5.8, оц', category: 'bolts', price: 109.8, unit: 'кг', image: img('bolt-hex.jpg'), standard: 'DIN 933', size: 'М8×20', strengthClass: '5.8', coating: 'Цинк', description: D.din933 },

  // ── Гайки ─────────────────────────────────────────────
  { id: 10, sku: 'STK-N-10', name: 'Гайка 10 (1 кг=99 шт)', category: 'nuts', price: 107.65, unit: 'кг', image: img('nut.jpg'), size: 'М10', packInfo: '1 кг ≈ 99 шт', description: D.nut },
  { id: 11, sku: 'STK-N-12', name: 'Гайка 12 (1 кг=60 шт)', category: 'nuts', price: 107.65, unit: 'кг', image: img('nut.jpg'), size: 'М12', packInfo: '1 кг ≈ 60 шт', description: D.nut },
  { id: 12, sku: 'STK-N-16', name: 'Гайка 16 (1 кг=34шт)', category: 'nuts', price: 107.65, unit: 'кг', image: img('nut.jpg'), size: 'М16', packInfo: '1 кг ≈ 34 шт', description: D.nut },
  { id: 13, sku: 'STK-N-06', name: 'Гайка 6 (1кг=469шт)', category: 'nuts', price: 108.9, unit: 'кг', image: img('nut.jpg'), size: 'М6', packInfo: '1 кг ≈ 469 шт', description: D.nut },
  { id: 14, sku: 'STK-N-12-109', name: 'Гайка 12, кл.10,9', category: 'nuts', price: 120.29, unit: 'кг', image: img('nut.jpg'), size: 'М12', strengthClass: '10.9', description: D.nut109 },
  { id: 15, sku: 'STK-N-24-109', name: 'Гайка 24, кл.10,9', category: 'nuts', price: 126.11, unit: 'кг', image: img('nut.jpg'), size: 'М24', strengthClass: '10.9', description: D.nut109 },

  // ── Саморізи ──────────────────────────────────────────
  { id: 16, sku: 'STK-S-7981-3565', name: 'Самонаріз з н/кругл гол. DIN7981C 3,5х6,5 оц.', category: 'self-tapping', price: 20.95, unit: '100 шт', image: img('self-tapping-pointed.jpg'), standard: 'DIN 7981', size: '3,5×6,5', coating: 'Цинк', description: D.tap7981 },
  { id: 17, sku: 'STK-S-PW-4213', name: 'Самонаріз з пресшайбою 4,2х13 (1уп=1000 шт)', category: 'self-tapping', price: 38.3, unit: '100 шт', image: img('self-tapping-drill.jpg'), size: '4,2×13', packInfo: '1 уп = 1000 шт', description: D.tapPress },
  { id: 18, sku: 'STK-S-PWD-4216', name: 'Самонаріз з пресшайбою 4,2х16 бур (1уп=1000 шт)', category: 'self-tapping', price: 40.44, unit: '100 шт', image: img('self-tapping-drill.jpg'), size: '4,2×16', packInfo: '1 уп = 1000 шт', description: D.tapDrill },
  { id: 19, sku: 'STK-S-TEH-3595', name: 'Самонаріз "тех" (білі) 3,5х9,5 (1уп=1000 шт) О', category: 'self-tapping', price: 21.97, unit: '100 шт', image: img('self-tapping-gk.jpg'), size: '3,5×9,5', coating: 'Цинк', packInfo: '1 уп = 1000 шт', description: D.tapTech },
  { id: 20, sku: 'STK-S-WD-3525', name: 'Самонаріз 3,5х25 (дерево) (1уп=1000 шт) О', category: 'self-tapping', price: 21.53, unit: '100 шт', image: img('self-tapping.jpg'), size: '3,5×25', packInfo: '1 уп = 1000 шт', description: D.tapWood },
  { id: 21, sku: 'STK-S-MT-3535', name: 'Самонаріз 3,5х35 (метал) (1уп=1000 шт) О', category: 'self-tapping', price: 30.77, unit: '100 шт', image: img('self-tapping.jpg'), size: '3,5×35', packInfo: '1 уп = 1000 шт', description: D.tapMetal },
  { id: 22, sku: 'STK-S-WD-4270', name: 'Самонаріз 4,2х70 (дерево) (1уп=250 шт) О', category: 'self-tapping', price: 70.9, unit: '100 шт', image: img('self-tapping.jpg'), size: '4,2×70', packInfo: '1 уп = 250 шт', description: D.tapWood },
  { id: 23, sku: 'STK-S-WD-48100', name: 'Самонаріз 4,8х100 (дерево) (1уп=250 шт) О', category: 'self-tapping', price: 175.48, unit: '100 шт', image: img('self-tapping.jpg'), size: '4,8×100', packInfo: '1 уп = 250 шт', description: D.tapWood },

  // ── Такелаж ───────────────────────────────────────────
  { id: 24, sku: 'STK-R-1480-10', name: 'DIN1480 Тарлеп кований гак-око М10', category: 'rigging', price: 50.95, unit: 'шт', image: img('turnbuckle.jpg'), standard: 'DIN 1480', size: 'М10', description: D.turnbuckle },
  { id: 25, sku: 'STK-R-1480-12', name: 'DIN1480 Тарлеп кований гак-око М12', category: 'rigging', price: 74.15, unit: 'шт', image: img('turnbuckle.jpg'), standard: 'DIN 1480', size: 'М12', description: D.turnbuckle },
  { id: 26, sku: 'STK-R-U-22', name: 'Карабін U М22', category: 'rigging', price: 149.6, unit: 'шт', image: img('shackle-u-m22.png'), size: 'М22', description: D.shackleU },
  { id: 27, sku: 'STK-R-CF-0880', name: 'Карабін пож. без фіксатора 8х80', category: 'rigging', price: 13.33, unit: 'шт', image: img('carabiner.jpg'), size: '8×80', description: D.carabiner },
  { id: 28, sku: 'STK-R-CFL-10100', name: 'Карабін пож. з фіксатором 10х100', category: 'rigging', price: 25.47, unit: 'шт', image: img('carabiner.jpg'), size: '10×100', description: D.carabiner },
  { id: 29, sku: 'STK-R-CH-04', name: 'Ланцюг госп. оц 4мм/84м', category: 'rigging', price: 30.99, unit: 'м', image: img('chain.jpg'), size: '4 мм', coating: 'Цинк', packInfo: 'Бухта 84 м', description: D.chain },
  { id: 30, sku: 'STK-R-CH-08', name: 'Ланцюг госп. оц 8мм/20м', category: 'rigging', price: 126.42, unit: 'м', image: img('chain.jpg'), size: '8 мм', coating: 'Цинк', packInfo: 'Бухта 20 м', description: D.chain },

  // ── Шайби ─────────────────────────────────────────────
  { id: 31, sku: 'STK-W-9021-06', name: 'Шайба збільш DIN 9021 6 (1кг=416шт)', category: 'washers', price: 99.5, unit: 'кг', image: img('washer.jpg'), standard: 'DIN 9021', size: 'М6', coating: 'Цинк', packInfo: '1 кг ≈ 416 шт', description: D.washer },
  { id: 32, sku: 'STK-W-9021-08', name: 'Шайба збільш DIN 9021 8 (1кг=177 шт)', category: 'washers', price: 91.5, unit: 'кг', image: img('washer.jpg'), standard: 'DIN 9021', size: 'М8', coating: 'Цинк', packInfo: '1 кг ≈ 177 шт', description: D.washer },
  { id: 33, sku: 'STK-W-9021-10', name: 'Шайба збільш DIN 9021 10 (1кг=92шт)', category: 'washers', price: 91.5, unit: 'кг', image: img('washer.jpg'), standard: 'DIN 9021', size: 'М10', coating: 'Цинк', packInfo: '1 кг ≈ 92 шт', description: D.washer },
  { id: 34, sku: 'STK-W-9021-12', name: 'Шайба збільш DIN 9021 12 (1кг=48шт)', category: 'washers', price: 91.5, unit: 'кг', image: img('washer.jpg'), standard: 'DIN 9021', size: 'М12', coating: 'Цинк', packInfo: '1 кг ≈ 48 шт', description: D.washer },

  // ── Шпильки ───────────────────────────────────────────
  { id: 35, sku: 'STK-P-975-141000', name: 'DIN 975 Шпилька різьбова 14х1000 кл.10,9', category: 'pins', price: 107.79, unit: 'шт', image: img('stud-975-109.jpg'), standard: 'DIN 975', size: 'М14×1000', strengthClass: '10.9', description: D.stud975 },
  { id: 36, sku: 'STK-P-975-201000', name: 'DIN 975 Шпилька різьбова 20х1000 кл.10,9', category: 'pins', price: 233.21, unit: 'шт', image: img('stud-975-109.jpg'), standard: 'DIN 975', size: 'М20×1000', strengthClass: '10.9', description: D.stud975 },
  { id: 37, sku: 'STK-P-975-301000', name: 'DIN 975 Шпилька різьбова 30х1000 кл.4,8', category: 'pins', price: 334.34, unit: 'шт', image: img('stud-975-48.jpg'), standard: 'DIN 975', size: 'М30×1000', strengthClass: '4.8', description: D.stud975 },
  { id: 38, sku: 'STK-P-976-101000', name: 'DIN 976 Шпилька різьбова 10х1000', category: 'pins', price: 31.82, unit: 'шт', image: img('stud-976.jpg'), standard: 'DIN 976', size: 'М10×1000', description: D.stud976 },
  { id: 39, sku: 'STK-P-976-122000', name: 'DIN 976 Шпилька різьбова 12х2000', category: 'pins', price: 93.4, unit: 'шт', image: img('stud-976.jpg'), standard: 'DIN 976', size: 'М12×2000', description: D.stud976 },
  { id: 40, sku: 'STK-P-976-161000', name: 'DIN 976 Шпилька різьбова 16х1000', category: 'pins', price: 112.89, unit: 'шт', image: img('stud-976.jpg'), standard: 'DIN 976', size: 'М16×1000', description: D.stud976 },

  // ── Шурупи ────────────────────────────────────────────
  { id: 41, sku: 'STK-SC-HEX-10100', name: 'Шуруп з шестигран./голов. 10х100 (10 кг=188 шт)', category: 'screws', price: 539.71, unit: '100 шт', image: img('screw-hex.jpg'), size: '10×100', packInfo: '10 кг ≈ 188 шт', description: D.screwHex },
  { id: 42, sku: 'STK-SC-HEX-08100', name: 'Шуруп з шестигран./голов. 8х100 (10 кг=316 шт)', category: 'screws', price: 321.09, unit: '100 шт', image: img('screw-hex.jpg'), size: '8×100', packInfo: '10 кг ≈ 316 шт', description: D.screwHex },
  { id: 43, sku: 'STK-SC-TX-3535', name: 'Шуруп до дерева TORX з гол/потай 3,5х35 ж/ц', category: 'screws', price: 32.23, unit: '100 шт', image: img('screw-torx.jpg'), size: '3,5×35', coating: 'Жовтий цинк', description: D.screwTorx },
  { id: 44, sku: 'STK-SC-TX-4040', name: 'Шуруп до дерева TORX з гол/потай 4,0х40 ж/ц', category: 'screws', price: 47.95, unit: '100 шт', image: img('screw-torx.jpg'), size: '4,0×40', coating: 'Жовтий цинк', description: D.screwTorx },
  { id: 45, sku: 'STK-SC-CP-06100', name: 'Шуруп теслярський з гол/потай 6х100/50 ж/ц', category: 'screws', price: 267.74, unit: '100 шт', image: img('screw-carpentry.jpg'), size: '6×100/50', coating: 'Жовтий цинк', description: D.screwCarp },
  { id: 46, sku: 'STK-SC-CP-08140', name: 'Шуруп теслярський з гол/потай 8х140/80 ж/ц', category: 'screws', price: 619.65, unit: '100 шт', image: img('screw-carpentry.jpg'), size: '8×140/80', coating: 'Жовтий цинк', description: D.screwCarp },
  { id: 47, sku: 'STK-SC-CD-06100', name: 'Шуруп теслярський з диск/гол 6х100/50 ж/ц', category: 'screws', price: 254.93, unit: '100 шт', image: img('screw-universal.jpg'), size: '6×100/50', coating: 'Жовтий цинк', description: D.screwCarpDisc },
  { id: 48, sku: 'STK-SC-CD-08120', name: 'Шуруп теслярський з диск/гол 8х120/80 ж/ц', category: 'screws', price: 582.17, unit: '100 шт', image: img('screw-universal.jpg'), size: '8×120/80', coating: 'Жовтий цинк', description: D.screwCarpDisc },
  { id: 49, sku: 'STK-SC-UN-3016', name: 'Шуруп універсальний 3,0х16 (1уп=1000 шт)', category: 'screws', price: 15.07, unit: '100 шт', image: img('screw-universal.jpg'), size: '3,0×16', packInfo: '1 уп = 1000 шт', description: D.screwUni },
  { id: 50, sku: 'STK-SC-UN-4020', name: 'Шуруп універсальний 4,0х20 (1уп=1000 шт)', category: 'screws', price: 25.32, unit: '100 шт', image: img('screw-universal.jpg'), size: '4,0×20', packInfo: '1 уп = 1000 шт', description: D.screwUni },
  { id: 51, sku: 'STK-SC-UN-5050', name: 'Шуруп універсальний 5,0х50 (1уп=250 шт)', category: 'screws', price: 75.96, unit: '100 шт', image: img('screw-universal.jpg'), size: '5,0×50', packInfo: '1 уп = 250 шт', description: D.screwUni },
]

export const PRODUCT_BY_ID: ReadonlyMap<number, Product> = new Map(PRODUCTS.map((p) => [p.id, p]))
