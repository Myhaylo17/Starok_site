/** Знак: гайка (шестигранник з отвором), розрізана як креслення в розрізі. Словесний знак Unbounded. */
export function LogoMark({ className = 'size-8' }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" className={className} aria-hidden="true">
      <path d="M16 1.8 28.3 8.9v14.2L16 30.2 3.7 23.1V8.9z" fill="#1a1d20" />
      <circle cx="16" cy="16" r="6.2" fill="#f4f6f7" />
      <path d="M16 9.8a6.2 6.2 0 0 1 6.2 6.2H16z" fill="#2448c8" />
    </svg>
  )
}

export function Logo({ className = '' }: { className?: string }) {
  return (
    <span className={`flex items-center gap-2.5 ${className}`}>
      <LogoMark />
      <span className="leading-none">
        <span className="block font-display text-[19px] font-semibold tracking-[-0.04em]" translate="no">
          Starok
        </span>
        <span className="mt-0.5 block text-[12px] text-zinc-600">кріплення з 2014</span>
      </span>
    </span>
  )
}
