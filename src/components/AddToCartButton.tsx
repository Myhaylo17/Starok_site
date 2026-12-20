import { Check, Plus } from 'lucide-react'
import { useRef } from 'react'
import type { Product } from '../types'
import { cartActions, useCartQty } from '../store/cart'
import { ui } from '../store/ui'
import { formatPrice } from '../utils/format'
import { quantityPhrase } from '../utils/units'
import { sizeTitle } from './primitives'

const reduced = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches

/** Мітка-етикетка летить від кнопки до кошика в шапці. Чистий WAAPI: без ре-рендерів React. */
function flyToCart(from: HTMLElement, text: string): boolean {
  if (reduced()) return false
  const target = document.querySelector<HTMLElement>('[data-cart-target]:not([data-hidden="true"])')
  if (!target) return false
  const a = from.getBoundingClientRect()
  const b = target.getBoundingClientRect()
  if (b.width === 0) return false
  const el = document.createElement('div')
  el.textContent = text
  el.setAttribute('aria-hidden', 'true')
  el.style.cssText = `position:fixed;left:${a.left + a.width / 2}px;top:${a.top + a.height / 2}px;z-index:95;pointer-events:none;
    padding:6px 10px;border-radius:6px;background:#fff;color:#1a1d20;font:600 13px/1 var(--font-display);letter-spacing:-0.02em;
    box-shadow:0 0 0 1px rgb(26 29 32/.1),0 12px 28px -8px rgb(26 29 32/.35);translate:-50% -50%;white-space:nowrap`
  document.body.appendChild(el)
  const dx = b.left + b.width / 2 - (a.left + a.width / 2)
  const dy = b.top + b.height / 2 - (a.top + a.height / 2)
  const anim = el.animate(
    [
      { transform: 'translate(0,0) scale(1)', opacity: 1 },
      { transform: `translate(${dx * 0.55}px, ${dy * 0.55 - 70}px) scale(0.9)`, opacity: 1, offset: 0.55 },
      { transform: `translate(${dx}px, ${dy}px) scale(0.35)`, opacity: 0.2 },
    ],
    { duration: 620, easing: 'cubic-bezier(0.65, 0, 0.35, 1)' },
  )
  anim.onfinish = () => {
    el.remove()
    ui.bumpCart()
  }
  return true
}

export function AddToCartButton({ product, qty, className = '' }: { product: Product; qty: number; className?: string }) {
  const inCart = useCartQty(product.id)
  const ref = useRef<HTMLButtonElement>(null)

  const add = () => {
    cartActions.add(product.id, qty)
    if (!ref.current || !flyToCart(ref.current, sizeTitle(product))) ui.bumpCart()
    ui.toast({
      tone: 'success',
      title: inCart ? 'Кількість у кошику оновлено' : 'Додано до кошика',
      description: `${sizeTitle(product)}: ${quantityPhrase(product, qty)}, ${formatPrice(product.price * qty)}`,
      action: { label: 'Відкрити кошик', run: ui.openCart },
    })
  }

  return (
    <button
      ref={ref}
      type="button"
      onClick={add}
      className={`btn ${inCart ? 'btn-dark' : 'btn-primary'} ${className}`}
      aria-label={`Додати до кошика: ${product.name}${inCart ? `, у кошику ${inCart} ${product.unit}` : ''}`}
    >
      {inCart ? <Check className="size-4" strokeWidth={2.6} /> : <Plus className="size-4" strokeWidth={2.6} />}
      <span>{inCart ? 'Додати ще' : 'В кошик'}</span>
    </button>
  )
}
