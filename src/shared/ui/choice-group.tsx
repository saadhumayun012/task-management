'use client'

import { cn } from '@/shared/lib/cn'

type Choice<T> = { value: T; label: string }

type ChoiceGroupProps<T extends string | number> = {
  label: string
  options: readonly Choice<T>[]
  value: T
  onChange: (value: T) => void
  className?: string
}

/** A segmented single choice for settings. Same look as the URL-driven <Segmented>. */
export function ChoiceGroup<T extends string | number>({
  label,
  options,
  value,
  onChange,
  className,
}: ChoiceGroupProps<T>) {
  return (
    <div
      role="radiogroup"
      aria-label={label}
      className={cn('flex w-fit rounded-full bg-sunken p-[3px]', className)}
    >
      {options.map((option) => {
        const active = option.value === value
        return (
          <button
            key={String(option.value)}
            type="button"
            role="radio"
            aria-checked={active}
            onClick={() => onChange(option.value)}
            className={cn(
              'cursor-pointer rounded-full px-3 py-[6px] text-[13px] font-medium whitespace-nowrap transition-[color,background-color,box-shadow] duration-150',
              active ? 'bg-surface text-ink shadow-lift' : 'text-ink-muted hover:text-ink',
            )}
          >
            {option.label}
          </button>
        )
      })}
    </div>
  )
}
