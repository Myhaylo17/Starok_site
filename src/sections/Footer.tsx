import { Mail, Phone } from 'lucide-react'
import { CATEGORIES } from '../data/products'
import { CONTACTS } from '../data/company'
import { openCategory } from '../store/catalog'
import { Logo } from '../components/Logo'
import { NAV } from '../components/Header'
import { TelegramIcon, ViberIcon } from '../components/ContactIcons'

const link = 'inline-flex min-h-9 items-center text-[15px] text-zinc-700 transition-colors hover:text-bin'

export function Footer() {
  return (
    <footer className="bg-zinc-100 pb-24 md:pb-0" aria-label="Підвал сайту">
      <div className="wrap grid gap-10 py-16 sm:grid-cols-2 lg:grid-cols-[1.4fr_1fr_1fr_1fr]">
        <div>
          <Logo />
          <p className="mt-5 max-w-[36ch] text-[15px] leading-relaxed text-zinc-600">
            Кріпильні вироби для будівельних бригад, виробництв і приватних майстрів по всій Україні. Працюємо з 2014 року.
          </p>
        </div>
        <nav aria-label="Категорії">
          <h2 className="text-[14px] font-semibold">Каталог</h2>
          <ul className="mt-3">
            {CATEGORIES.map((c) => (
              <li key={c.id}>
                <button type="button" onClick={() => openCategory(c.id)} className={link}>
                  {c.label}
                </button>
              </li>
            ))}
          </ul>
        </nav>
        <nav aria-label="Інформація">
          <h2 className="text-[14px] font-semibold">Покупцям</h2>
          <ul className="mt-3">
            {NAV.slice(1).map((n) => (
              <li key={n.href}>
                <a href={n.href} className={link}>
                  {n.label}
                </a>
              </li>
            ))}
          </ul>
        </nav>
        <div>
          <h2 className="text-[14px] font-semibold">Зв’язок</h2>
          <ul className="mt-3">
            <li>
              <a href={CONTACTS.phoneHref} className={`${link} tnum gap-2 font-semibold text-oxide`}>
                <Phone className="size-4" /> {CONTACTS.phoneDisplay}
              </a>
            </li>
            <li>
              <a href={CONTACTS.emailHref} className={`${link} gap-2 break-all`}>
                <Mail className="size-4 shrink-0" /> {CONTACTS.email}
              </a>
            </li>
            <li>
              <a href={CONTACTS.telegram} target="_blank" rel="noopener noreferrer" className={`${link} gap-2`}>
                <TelegramIcon /> Telegram
              </a>
            </li>
            <li>
              <a href={CONTACTS.viber} className={`${link} gap-2`}>
                <ViberIcon /> Viber
              </a>
            </li>
          </ul>
          <p className="mt-3 text-[13px] text-zinc-600">У Telegram і Viber відповідаємо цілодобово.</p>
        </div>
      </div>
      <div className="wrap flex flex-wrap justify-between gap-2 border-t py-5 text-[13px] text-zinc-600" style={{ borderColor: 'var(--line)' }}>
        <p>© 2014–{new Date().getFullYear()} Starok</p>
        <p>Ціни в гривнях за одиницю продажу: шт, 100 шт, кг або метр</p>
      </div>
    </footer>
  )
}
