'use client'

import { Delete } from 'lucide-react'
import { useEffect, useEffectEvent, useRef, useState, type ReactNode } from 'react'

import { cn } from '@/shared/lib/cn'

import { PIN_LENGTH } from '../lib/shield'

type PinPadProps = {
  prompt: ReactNode
  /** Called with a full PIN. Return a message to show it was wrong; the dots clear either way. */
  onComplete: (pin: string) => Promise<string | null | undefined> | string | null | undefined
  /** Also take digits from the keyboard. */
  listen?: boolean
}

const KEYS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '', '0', 'back'] as const

/** Four dots and a keypad: tap the digits, or type them. */
export function PinPad({ prompt, onComplete, listen = true }: PinPadProps) {
  const [digits, setDigits] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [shakes, setShakes] = useState(0)
  const [busy, setBusy] = useState(false)
  // The latest digits, for presses faster than a render.
  const entered = useRef('')

  async function press(key: string) {
    if (busy) return
    if (key === 'back') {
      entered.current = entered.current.slice(0, -1)
      setDigits(entered.current)
      return
    }
    if (entered.current.length >= PIN_LENGTH) return
    entered.current += key
    setDigits(entered.current)
    setError(null)
    if (entered.current.length < PIN_LENGTH) return

    setBusy(true)
    const message = await onComplete(entered.current)
    entered.current = ''
    setDigits('')
    setBusy(false)
    if (message) {
      setError(message)
      setShakes((n) => n + 1)
    }
  }

  const onKey = useEffectEvent((event: KeyboardEvent) => {
    if (event.metaKey || event.ctrlKey || event.altKey) return
    if (/^\d$/.test(event.key)) void press(event.key)
    else if (event.key === 'Backspace') void press('back')
    else return
    event.preventDefault()
  })
  useEffect(() => {
    if (!listen) return
    const handler = (event: KeyboardEvent) => onKey(event)
    window.addEventListener('keydown', handler)
    return () => window.removeEventListener('keydown', handler)
  }, [listen])

  return (
    <div className="flex flex-col items-center gap-4">
      <p className="text-sm font-medium text-ink">{prompt}</p>
      <div
        key={shakes}
        role="img"
        aria-label={`${digits.length} of ${PIN_LENGTH} digits entered`}
        className={cn('flex gap-3.5', shakes > 0 && 'animate-shake')}
      >
        {Array.from({ length: PIN_LENGTH }, (_, index) => (
          <span
            key={index}
            className={cn(
              'size-3 rounded-full border-[1.5px] transition-colors duration-100',
              index < digits.length ? 'border-ink bg-ink' : 'border-ink-subtle',
              error && 'border-danger',
            )}
          />
        ))}
      </div>
      <p role="alert" className="-mt-1 min-h-4 text-center text-xs text-danger">
        {error}
      </p>
      <div className="grid grid-cols-3 gap-2.5">
        {KEYS.map((key) =>
          key === '' ? (
            <span key="gap" />
          ) : (
            <button
              key={key}
              type="button"
              disabled={busy}
              onClick={() => void press(key)}
              aria-label={key === 'back' ? 'Delete digit' : key}
              className={cn(
                'flex size-14 cursor-pointer items-center justify-center rounded-full text-[20px] font-medium text-ink tabular-nums transition-colors select-none disabled:opacity-50',
                key === 'back' ? 'text-ink-muted hover:bg-hover' : 'bg-sunken hover:bg-line',
              )}
            >
              {key === 'back' ? <Delete className="size-5" strokeWidth={1.8} aria-hidden /> : key}
            </button>
          ),
        )}
      </div>
    </div>
  )
}
