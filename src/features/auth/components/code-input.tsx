'use client'

import { useRef } from 'react'

import { cn } from '@/shared/lib/cn'

export const CODE_LENGTH = 6

type CodeInputProps = {
  value: string
  onChange: (value: string) => void
  /** Called once all six digits are in. */
  onComplete?: (value: string) => void
  invalid?: boolean
  disabled?: boolean
}

/**
 * Six boxes, one real input: typing, pasting and the phone's "fill code
 * from email" all just work, and so does a screen reader.
 */
export function CodeInput({ value, onChange, onComplete, invalid, disabled }: CodeInputProps) {
  const inputRef = useRef<HTMLInputElement>(null)

  return (
    <div className="relative" onClick={() => inputRef.current?.focus()}>
      <input
        ref={inputRef}
        aria-label="Code from your email"
        aria-invalid={invalid || undefined}
        autoComplete="one-time-code"
        inputMode="numeric"
        pattern="[0-9]*"
        maxLength={CODE_LENGTH}
        autoFocus
        disabled={disabled}
        value={value}
        onChange={(event) => {
          const digits = event.target.value.replace(/\D/g, '').slice(0, CODE_LENGTH)
          onChange(digits)
          if (digits.length === CODE_LENGTH) onComplete?.(digits)
        }}
        className="peer absolute inset-0 h-full w-full cursor-text opacity-0"
      />
      <div aria-hidden className="grid grid-cols-6 gap-2">
        {Array.from({ length: CODE_LENGTH }, (_, index) => {
          const active = index === Math.min(value.length, CODE_LENGTH - 1)
          return (
            <span
              key={index}
              className={cn(
                'flex h-13 items-center justify-center rounded-xl border bg-surface text-[22px] font-semibold tabular-nums transition-colors',
                invalid ? 'border-danger' : 'border-line',
                active && !invalid && 'peer-focus:border-ink',
              )}
            >
              {value[index] ?? ''}
            </span>
          )
        })}
      </div>
    </div>
  )
}
