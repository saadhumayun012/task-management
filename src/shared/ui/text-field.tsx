import { useId, type ComponentProps, type ReactNode } from 'react'

import { cn } from '@/shared/lib/cn'

type TextFieldProps = ComponentProps<'input'> & {
  label: string
  error?: string
  /** A button inside the right end of the field (e.g. show password). */
  trailing?: ReactNode
}

export function TextField({ label, error, trailing, className, id, ...props }: TextFieldProps) {
  const generatedId = useId()
  const inputId = id ?? generatedId
  const errorId = `${inputId}-error`

  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={inputId} className="text-[13px] text-ink-muted">
        {label}
      </label>
      <div className="relative">
        <input
          id={inputId}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? errorId : undefined}
          className={cn(
            'h-11 w-full rounded-xl border border-line bg-surface px-3.5 text-[15px] text-ink transition-colors outline-none placeholder:text-ink-subtle focus:border-ink aria-invalid:border-danger',
            trailing && 'pr-12',
            className,
          )}
          {...props}
        />
        {trailing ? (
          <div className="absolute inset-y-0 right-1 flex items-center">{trailing}</div>
        ) : null}
      </div>
      {error ? (
        <p id={errorId} className="text-[13px] text-danger">
          {error}
        </p>
      ) : null}
    </div>
  )
}
