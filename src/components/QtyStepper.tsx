import { Minus, Plus } from 'lucide-react'
import { useEffect, useState } from 'react'
import { MAX_QTY } from '../store/cart'

interface Props {
  value: number
  onChange: (v: number) => void
  unit?: string
  size?: 'sm' | 'md'
  label: string
}

/** Кількість: −/+ (44px тап-зони), введення з клавіатури, стрілки ↑/↓; одиниця продажу поруч із числом. */
export function QtyStepper({ value, onChange, unit, size = 'md', label }: Props) {
  const [draft, setDraft] = useState(String(value))
  useEffect(() => setDraft(String(value)), [value])

  const commit = (raw: string) => {
    const n = Math.floor(Number(raw.replace(',', '.')))
    const next = Number.isFinite(n) && n > 0 ? Math.min(MAX_QTY, n) : 1
    setDraft(String(next))
    if (next !== value) onChange(next)
  }

  const h = size === 'sm' ? 'h-10' : 'h-11'
  const btn = `flex ${size === 'sm' ? 'w-9' : 'w-11'} items-center justify-center rounded-ctl text-zinc-600 transition-[color,background-color,transform] duration-150 hover:bg-zinc-150 hover:text-oxide active:scale-90 disabled:opacity-35 disabled:active:scale-100`

  return (
    <div className={`inline-flex ${h} items-stretch rounded-ctl bg-zinc-100 p-0.5 has-[input:focus-visible]:outline-2 has-[input:focus-visible]:outline-offset-2 has-[input:focus-visible]:outline-mustard-ink`} style={{ boxShadow: 'var(--inset)' }}>
      <button type="button" className={btn} onClick={() => onChange(Math.max(1, value - 1))} disabled={value <= 1} aria-label={`Зменшити кількість: ${label}`}>
        <Minus className="size-4" />
      </button>
      <label className="flex items-center gap-1 px-0.5">
        <span className="sr-only">
          Кількість, {unit ?? 'шт'}: {label}
        </span>
        <input
          inputMode="numeric"
          className={`${size === 'sm' ? 'w-8' : 'w-9'} tnum bg-transparent text-center text-[16px] font-semibold text-oxide outline-none`}
          value={draft}
          onChange={(e) => setDraft(e.target.value.replace(/[^\d]/g, '').slice(0, 4))}
          onBlur={(e) => commit(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') commit((e.target as HTMLInputElement).value)
            if (e.key === 'ArrowUp') {
              e.preventDefault()
              onChange(Math.min(MAX_QTY, value + 1))
            }
            if (e.key === 'ArrowDown') {
              e.preventDefault()
              onChange(Math.max(1, value - 1))
            }
          }}
        />
        {unit && <span className="text-[13px] whitespace-nowrap text-zinc-600">{unit}</span>}
      </label>
      <button type="button" className={btn} onClick={() => onChange(Math.min(MAX_QTY, value + 1))} disabled={value >= MAX_QTY} aria-label={`Збільшити кількість: ${label}`}>
        <Plus className="size-4" />
      </button>
    </div>
  )
}
