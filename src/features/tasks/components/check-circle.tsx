'use client'

import { Check } from 'lucide-react'

import { cn } from '@/shared/lib/cn'

type CheckCircleProps = {
  checked: boolean
  overdue?: boolean
  label: string
  onToggle: () => void
  size?: 'sm' | 'md'
}

export function CheckCircle({ checked, overdue, label, onToggle, size = 'md' }: CheckCircleProps) {
  return (
    <button
      type="button"
      role="checkbox"
      aria-checked={checked}
      aria-label={label}
      onClick={onToggle}
      className={cn(
        // Generous hit area around a small visual circle.
        'group/check relative flex shrink-0 cursor-pointer items-center justify-center rounded-full before:absolute before:-inset-2.5',
        size === 'md' ? 'size-5' : 'size-4',
      )}
    >
      <span
        className={cn(
          'flex size-full items-center justify-center rounded-full border-[1.5px] transition-[background-color,border-color,transform] duration-200 ease-out-soft active:scale-90',
          checked
            ? 'border-ink bg-ink text-ink-inverse'
            : overdue
              ? 'border-danger-ring group-hover/check:bg-danger-ring/10'
              : 'border-line-strong group-hover/check:border-ink-muted',
        )}
      >
        <Check
          strokeWidth={3}
          aria-hidden
          className={cn(
            'size-[60%] transition-opacity duration-150',
            checked ? 'opacity-100' : 'opacity-0 group-hover/check:opacity-40',
          )}
        />
      </span>
    </button>
  )
}
