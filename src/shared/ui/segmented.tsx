import Link from 'next/link'

import { cn } from '@/shared/lib/cn'

export type SegmentedItem = {
  value: string
  label: string
  href: string
}

type SegmentedProps = {
  label: string
  items: readonly SegmentedItem[]
  value: string
  className?: string
}

/**
 * A segmented switch built from links: the choice lives in the URL, so it
 * survives refresh, works with Back, and needs no client JavaScript.
 */
export function Segmented({ label, items, value, className }: SegmentedProps) {
  return (
    <nav aria-label={label} className={cn('flex rounded-full bg-sunken p-[3px]', className)}>
      {items.map((item) => {
        const active = item.value === value
        return (
          <Link
            key={item.value}
            href={item.href}
            replace
            scroll={false}
            aria-current={active ? 'true' : undefined}
            className={cn(
              'rounded-full px-3.5 py-[7px] text-[13px] font-medium transition-[color,background-color,box-shadow] duration-150',
              active ? 'bg-surface text-ink shadow-lift' : 'text-ink-muted hover:text-ink',
            )}
          >
            {item.label}
          </Link>
        )
      })}
    </nav>
  )
}
