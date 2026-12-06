'use client'

import { Check, ChevronsUpDown } from 'lucide-react'
import type { ReactNode } from 'react'

import { cn } from '@/shared/lib/cn'

import { Popover, PopoverItem } from './popover'

export type SelectOption<T> = { value: T; label: string; icon?: ReactNode }

type SelectMenuProps<T> = {
  label: string
  options: readonly SelectOption<T>[]
  value: T
  onChange: (value: T) => void
  align?: 'start' | 'end'
  /** Shown before the choice, muted — for menus that sit outside a labelled row. */
  prefix?: string
}

/** A quiet dropdown for settings: shows the current choice, opens a short menu. */
export function SelectMenu<T>({
  label,
  options,
  value,
  onChange,
  align = 'end',
  prefix,
}: SelectMenuProps<T>) {
  const current = options.find((option) => option.value === value) ?? options[0]

  return (
    <Popover
      label={label}
      align={align}
      trigger={(props) => (
        <button
          {...props}
          type="button"
          aria-label={`${label}: ${current?.label}`}
          className={cn(
            'inline-flex h-8 cursor-pointer items-center gap-2 rounded-full bg-sunken pr-2.5 pl-3 text-[13px] font-medium text-ink transition-colors hover:bg-line aria-expanded:bg-line',
          )}
        >
          {prefix ? <span className="-mr-1 font-normal text-ink-muted">{prefix} ·</span> : null}
          {current?.icon}
          {current?.label}
          <ChevronsUpDown className="size-3.5 text-ink-subtle" aria-hidden />
        </button>
      )}
    >
      {(close) => (
        <div className="flex max-h-72 w-52 flex-col overflow-y-auto">
          {options.map((option) => {
            const selected = option.value === value
            return (
              <PopoverItem
                key={String(option.value)}
                selected={selected}
                onSelect={() => {
                  onChange(option.value)
                  close()
                }}
              >
                {option.icon}
                <span className="truncate">{option.label}</span>
                {selected ? <Check className="ml-auto size-4 shrink-0" aria-hidden /> : null}
              </PopoverItem>
            )
          })}
        </div>
      )}
    </Popover>
  )
}
