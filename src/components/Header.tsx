import { motion } from 'framer-motion'
import { Menu, Phone, ShoppingBag } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { CONTACTS } from '../data/company'
import { cartTotal, resolveLines, useCartItems } from '../store/cart'
import { ui, useUI } from '../store/ui'
import { formatNumber } from '../utils/format'
import { Logo } from './Logo'
import { SearchBox } from './Search'
import { Drawer, CloseButton } from './Overlay'
import { TelegramIcon, ViberIcon } from './ContactIcons'

/** Розділ, який зараз у середині екрана: підсвічує пункт навігації */
function useActiveSection(ids: readonly string[]) {
  const [active, setActive] = useState<string | null>(null)
  useEffect(() => {
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) if (e.isIntersecting) setActive(e.target.id)
      },
      { rootMargin: '-45% 0px -50% 0px' },
    )
    const els = ids.map((id) => document.getElementById(id)).filter((el): el is HTMLElement => Boolean(el))
    els.forEach((el) => io.observe(el))
    // Над каталогом (головний екран) жоден пункт не активний
    const top = document.getElementById('top')
    const reset = new IntersectionObserver(([e]) => e.isIntersecting && setActive(null), { rootMargin: '0px 0px -60% 0px' })
    if (top) reset.observe(top)
    return () => {
      io.disconnect()
      reset.disconnect()
    }
  }, [ids])
  return active
}

const SPY_IDS = ['catalog', 'how', 'wholesale', 'delivery'] as const

export const NAV = [
  { href: '#catalog', label: 'Каталог' },
  { href: '#how', label: 'Як замовити' },
  { href: '#wholesale', label: 'Оптовикам' },
  { href: '#delivery', label: 'Доставка і оплата' },
  { href: '#faq', label: 'Питання' },
] as const

function CartButton() {
  const items = useCartItems()
  const total = useMemo(() => cartTotal(resolveLines(items)), [items])
  const bump = useUI((s) => s.cartBump)
  const count = items.length
  return (
    <button
      type="button"
      onClick={ui.openCart}
      data-cart-target
      className="relative flex h-11 items-center gap-2.5 rounded-ctl bg-oxide pr-3.5 pl-3 text-white transition-[background-color,transform] duration-150 hover:bg-oxide-2 active:scale-[0.97]"
      aria-label={`Кошик: ${count} позицій, ${formatNumber(total)} гривень`}
    >
      <motion.span key={bump} initial={bump ? { scale: 1.35, rotate: -8 } : false} animate={{ scale: 1, rotate: 0 }} transition={{ type: 'spring', stiffness: 520, damping: 14 }} className="relative">
        <ShoppingBag className="size-5" strokeWidth={2} />
        {count > 0 && (
          <span className="tnum absolute -top-1.5 -right-2 flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-mustard px-1 text-[11px] font-semibold text-oxide ring-2 ring-oxide">{count}</span>
        )}
      </motion.span>
      <span className="tnum hidden text-[15px] font-semibold sm:inline">{count ? `${formatNumber(total)} ₴` : 'Кошик'}</span>
    </button>
  )
}

function MobileMenu() {
  const open = useUI((s) => s.mobileMenuOpen)
  const close = () => ui.toggleMobileMenu(false)
  return (
    <Drawer open={open} onClose={close} label="Меню">
      <div className="flex items-center justify-between p-4">
        <Logo />
        <CloseButton onClose={close} />
      </div>
      <nav className="flex flex-col px-2" aria-label="Розділи">
        {NAV.map((n) => (
          <a key={n.href} href={n.href} onClick={close} className="rounded-ctl px-3 py-3.5 font-display text-[22px] font-semibold tracking-[-0.03em] hover:bg-zinc-100">
            {n.label}
          </a>
        ))}
      </nav>
      <div className="mt-auto grid gap-2 p-4">
        <a href={CONTACTS.phoneHref} className="btn btn-primary h-12">
          <Phone className="size-4" /> {CONTACTS.phoneDisplay}
        </a>
        <div className="grid grid-cols-2 gap-2">
          <a href={CONTACTS.telegram} target="_blank" rel="noopener noreferrer" className="btn btn-secondary">
            <TelegramIcon /> Telegram
          </a>
          <a href={CONTACTS.viber} className="btn btn-secondary">
            <ViberIcon /> Viber
          </a>
        </div>
      </div>
    </Drawer>
  )
}

export function Header() {
  const active = useActiveSection(SPY_IDS)
  const [scrolled, setScrolled] = useState(false)
  useEffect(() => {
    const on = () => setScrolled(window.scrollY > 8)
    on()
    window.addEventListener('scroll', on, { passive: true })
    return () => window.removeEventListener('scroll', on)
  }, [])

  return (
    <header
      className={`sticky top-0 z-50 transition-[background-color,box-shadow] duration-200 ${scrolled ? 'bg-zinc-50/88 backdrop-blur-md' : 'bg-zinc-50'}`}
      style={{ boxShadow: scrolled ? '0 1px 0 var(--line)' : 'none' }}
    >
      <div className="wrap flex h-[var(--header-h)] items-center gap-3 lg:gap-6">
        <a href="#top" className="shrink-0 rounded-ctl" aria-label="Starok, на початок сторінки">
          <Logo />
        </a>
        <nav className="hidden items-center gap-1 xl:flex" aria-label="Розділи">
          {NAV.slice(0, 4).map((n) => {
            const on = active === n.href.slice(1)
            return (
              <a
                key={n.href}
                href={n.href}
                aria-current={on ? 'location' : undefined}
                className={`relative rounded-ctl px-2.5 py-2 text-[15px] font-medium transition-colors hover:bg-zinc-100 hover:text-oxide ${on ? 'text-oxide' : 'text-zinc-700'}`}
              >
                {n.label}
                <span
                  aria-hidden="true"
                  className={`absolute inset-x-2.5 -bottom-0.5 h-[3px] origin-left rounded-full bg-mustard transition-[transform,opacity] duration-300 ease-[cubic-bezier(0.23,1,0.32,1)] ${on ? 'scale-x-100 opacity-100' : 'scale-x-0 opacity-0'}`}
                />
              </a>
            )
          })}
        </nav>
        <div className="hidden min-w-0 flex-1 md:block lg:max-w-[440px] xl:ml-auto">
          <SearchBox hotkey />
        </div>
        <a href={CONTACTS.phoneHref} className="ml-auto hidden flex-col items-end leading-tight lg:flex xl:ml-0">
          <span className="tnum text-[15px] font-semibold">{CONTACTS.phoneDisplay}</span>
          <span className="text-[12.5px] text-zinc-600">дзвінок, Telegram, Viber</span>
        </a>
        <div className="ml-auto flex items-center gap-1 md:ml-0">
          <a href={CONTACTS.phoneHref} className="btn-icon lg:hidden" aria-label={`Зателефонувати ${CONTACTS.phoneDisplay}`}>
            <Phone className="size-5" />
          </a>
          <CartButton />
          <button type="button" className="btn-icon xl:hidden" onClick={() => ui.toggleMobileMenu(true)} aria-label="Відкрити меню">
            <Menu className="size-5" />
          </button>
        </div>
      </div>
      <div className="wrap pb-3 md:hidden">
        <SearchBox />
      </div>
      <MobileMenu />
    </header>
  )
}
