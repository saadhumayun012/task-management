import type { ComponentProps } from 'react'

import { cn } from '@/shared/lib/cn'

export function Kbd({ className, ...props }: ComponentProps<'kbd'>) {
  return (
    <kbd
      className={cn(
        'inline-flex h-5 min-w-5 items-center justify-center rounded-[5px] border border-line bg-surface px-1.5 font-sans text-[11px] text-ink-muted',
        className,
      )}
      {...props}
    />
  )
}
