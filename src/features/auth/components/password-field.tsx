'use client'

import { Check, Eye, EyeOff } from 'lucide-react'
import { useState, type ComponentProps } from 'react'

import { cn } from '@/shared/lib/cn'
import { TextField } from '@/shared/ui'

import { PASSWORD_RULES } from '../lib/password'

type PasswordFieldProps = Omit<ComponentProps<typeof TextField>, 'type' | 'trailing'>

/** A password input with a button to show what's typed. */
export function PasswordField(props: PasswordFieldProps) {
  const [visible, setVisible] = useState(false)

  return (
    <TextField
      {...props}
      type={visible ? 'text' : 'password'}
      // Keep the phone from "correcting" a visible password.
      autoCapitalize="none"
      autoCorrect="off"
      spellCheck={false}
      trailing={
        <button
          type="button"
          onClick={() => setVisible((value) => !value)}
          aria-label={visible ? 'Hide password' : 'Show password'}
          aria-pressed={visible}
          className="flex size-9 cursor-pointer items-center justify-center rounded-lg text-ink-subtle transition-colors hover:text-ink [&_svg]:size-[18px]"
        >
          {visible ? <EyeOff aria-hidden /> : <Eye aria-hidden />}
        </button>
      }
    />
  )
}

/** The rules for a new password, ticked off as they're met. */
export function PasswordRules({ value }: { value: string }) {
  return (
    <ul aria-label="Password needs" className="flex flex-wrap gap-x-4 gap-y-1 text-[12.5px]">
      {PASSWORD_RULES.map((rule) => {
        const met = rule.test(value)
        return (
          <li
            key={rule.id}
            className={cn(
              'flex items-center gap-1.5 transition-colors',
              met ? 'text-ink' : 'text-ink-subtle',
            )}
          >
            <span
              aria-hidden
              className={cn(
                'flex size-3.5 items-center justify-center rounded-full border transition-colors',
                met ? 'border-ink bg-ink text-ink-inverse' : 'border-line-strong',
              )}
            >
              {met ? <Check className="size-2.5" strokeWidth={3.5} /> : null}
            </span>
            {rule.label}
            <span className="sr-only">{met ? ', done' : ', not yet'}</span>
          </li>
        )
      })}
    </ul>
  )
}
