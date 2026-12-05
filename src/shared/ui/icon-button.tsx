import type { ComponentProps } from 'react'

import { cn } from '@/shared/lib/cn'

const variants = {
  ghost: 'text-ink-muted hover:bg-hover hover:text-ink',
  solid: 'bg-ink text-ink-inverse hover:bg-ink/85',
} as const

export type IconButtonProps = Omit<ComponentProps<'button'>, 'aria-label'> & {
  /** Required: an icon alone tells a screen reader nothing. */
  label: string
  variant?: keyof typeof variants
}

export function IconButton({
  label,
  variant = 'ghost',
  className,
  type = 'button',
  ...props
}: IconButtonProps) {
  return (
    <button
      type={type}
      aria-label={label}
      title={label}
      className={cn(
        'inline-flex size-10 shrink-0 cursor-pointer items-center justify-center rounded-full transition-colors duration-150 [&_svg]:size-[18px]',
        variants[variant],
        className,
      )}
      {...props}
    />
  )
}
