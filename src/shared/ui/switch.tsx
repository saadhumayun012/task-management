'use client'

import type { ComponentProps } from 'react'

import { cn } from '@/shared/lib/cn'

type SwitchProps = Omit<ComponentProps<'button'>, 'onChange' | 'role'> & {
  checked: boolean
  onCheckedChange: (checked: boolean) => void
}

export function Switch({ checked, onCheckedChange, className, ...props }: SwitchProps) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={() => onCheckedChange(!checked)}
      className={cn(
        'relative inline-flex h-6 w-10 shrink-0 cursor-pointer items-center rounded-full transition-colors duration-200 disabled:cursor-default disabled:opacity-40',
        checked ? 'bg-ink' : 'bg-line-strong',
        className,
      )}
      {...props}
    >
      <span
        aria-hidden
        className={cn(
          'size-5 rounded-full bg-surface shadow-sm transition-transform duration-200 ease-out-soft',
          checked ? 'translate-x-[18px]' : 'translate-x-0.5',
        )}
      />
    </button>
  )
}
