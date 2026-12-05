import type { ComponentProps } from 'react'

import { cn } from '@/shared/lib/cn'

type PillProps = ComponentProps<'button'> & {
  /** Empty pills are outlined and quiet; set ones are filled. */
  empty?: boolean
  tone?: 'default' | 'danger'
}

/** The property chip used across the task editor (date, list, priority…). */
export function Pill({
  empty = false,
  tone = 'default',
  className,
  type = 'button',
  ...props
}: PillProps) {
  return (
    <button
      type={type}
      className={cn(
        'inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-full px-3 text-[13px] whitespace-nowrap transition-colors duration-150 [&_svg]:size-[15px] [&_svg]:shrink-0',
        empty
          ? 'border border-dashed border-line-strong text-ink-muted hover:border-ink-muted hover:text-ink'
          : 'bg-sunken text-ink hover:bg-line',
        tone === 'danger' && !empty && 'text-danger',
        'aria-expanded:bg-line',
        className,
      )}
      {...props}
    />
  )
}
