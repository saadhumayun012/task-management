import { cn } from '@/shared/lib/cn'

import type { ListColor } from '../types'

/** Full class names so Tailwind can see them at build time. */
const COLOR_CLASS: Record<ListColor, string> = {
  gray: 'bg-list-gray',
  blue: 'bg-list-blue',
  green: 'bg-list-green',
  orange: 'bg-list-orange',
  purple: 'bg-list-purple',
  pink: 'bg-list-pink',
  teal: 'bg-list-teal',
}

export function ListDot({ color, className }: { color: ListColor; className?: string }) {
  return (
    <span
      aria-hidden
      className={cn('size-1.5 shrink-0 rounded-full', COLOR_CLASS[color], className)}
    />
  )
}
