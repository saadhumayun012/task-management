'use client'

import { useEffect, useState, useTransition, type ReactNode } from 'react'

import { Button } from '@/shared/ui'

import { CODE_MINUTES, formatCountdown } from '../lib/code'
import { maskEmail } from '../lib/messages'
import { AuthHeader } from './auth-header'
import { CODE_LENGTH, CodeInput } from './code-input'

/** A new code can be sent once the last one has run out. */
const RESEND_WAIT = CODE_MINUTES * 60

type CodeStepProps = {
  email: string
  /** Shown under the heading, after "We sent a code to …". */
  reason: string
  submitLabel: string
  /** Returns an error message, or null when it worked. */
  onSubmit: (code: string) => Promise<string | null>
  onResend: () => Promise<string | null>
  onBack: () => void
  /** Shown above the button, e.g. "Remember this device". */
  children?: ReactNode
}

/** "Check your email": type the six-digit code that was just sent. */
export function CodeStep({
  email,
  reason,
  submitLabel,
  onSubmit,
  onResend,
  onBack,
  children,
}: CodeStepProps) {
  const [code, setCode] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)
  const [wait, setWait] = useState(RESEND_WAIT)
  const [pending, startTransition] = useTransition()

  useEffect(() => {
    if (wait <= 0) return
    const timer = setTimeout(() => setWait((seconds) => seconds - 1), 1000)
    return () => clearTimeout(timer)
  }, [wait])

  function submit(value = code) {
    if (value.length !== CODE_LENGTH || pending) return
    setError(null)
    setNotice(null)
    startTransition(async () => {
      const message = await onSubmit(value)
      if (message) {
        setError(message)
        setCode('')
      }
    })
  }

  function resend() {
    setError(null)
    setNotice(null)
    setCode('')
    setWait(RESEND_WAIT)
    startTransition(async () => {
      const message = await onResend()
      if (message) setError(message)
      else setNotice('New code sent.')
    })
  }

  return (
    <>
      <AuthHeader
        title="Check your email"
        subtitle={`We sent a 6-digit code to ${maskEmail(email)}. ${reason}`}
      />
      <form
        className="flex flex-col gap-4"
        noValidate
        onSubmit={(event) => {
          event.preventDefault()
          submit()
        }}
      >
        <CodeInput
          value={code}
          onChange={(value) => {
            setCode(value)
            if (error) setError(null)
          }}
          onComplete={submit}
          invalid={!!error}
          disabled={pending}
        />
        {error ? (
          <p role="alert" className="text-[13px] text-danger">
            {error}
          </p>
        ) : notice ? (
          <p role="status" className="text-[13px] text-ink-muted">
            {notice}
          </p>
        ) : null}
        {children}
        <Button
          type="submit"
          size="lg"
          disabled={pending || code.length !== CODE_LENGTH}
          className="mt-2 w-full"
        >
          {pending ? 'One moment…' : submitLabel}
        </Button>
        <div className="flex items-center justify-between text-[13px]">
          <button
            type="button"
            onClick={onBack}
            className="cursor-pointer text-ink-muted underline-offset-4 hover:text-ink hover:underline"
          >
            Back
          </button>
          {wait > 0 ? (
            <span className="text-ink-subtle tabular-nums">
              Send a new code in {formatCountdown(wait)}
            </span>
          ) : (
            <button
              type="button"
              onClick={resend}
              disabled={pending}
              className="cursor-pointer text-ink underline-offset-4 hover:underline"
            >
              Send a new code
            </button>
          )}
        </div>
        {/* Codes come from a plain Gmail address, which spam filters often catch. */}
        <p className="mt-2 text-center text-[13px] text-ink-subtle">
          Can’t find it? Check your spam folder too.
        </p>
      </form>
    </>
  )
}
