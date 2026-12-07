'use client'

import Link from 'next/link'
import { useState, useTransition, type FormEvent } from 'react'

import { routes } from '@/config/routes'
import { Button, TextField } from '@/shared/ui'

import { authClient } from '../client'
import { authErrorMessage } from '../lib/messages'
import { isStrongPassword, PASSWORD_HINT } from '../lib/password'
import { AuthHeader } from './auth-header'
import { CodeStep } from './code-step'
import { PasswordField, PasswordRules } from './password-field'

type Step =
  | { kind: 'email' }
  | { kind: 'code'; email: string }
  | { kind: 'password'; email: string; otp: string }
  | { kind: 'done' }

/** Forgot password: email → code → new password → sign in again. */
export function ForgotPasswordForm() {
  const [step, setStep] = useState<Step>({ kind: 'email' })
  const [error, setError] = useState<string | null>(null)
  const [newPassword, setNewPassword] = useState('')
  const [pending, startTransition] = useTransition()

  const sendCode = (email: string) =>
    authClient.emailOtp
      .requestPasswordReset({ email })
      .then(({ error }) => (error ? authErrorMessage(error) : null))

  function onEmail(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const email = String(new FormData(event.currentTarget).get('email') ?? '').trim()
    setError(null)
    startTransition(async () => {
      const message = await sendCode(email)
      // Same answer whether or not the account exists.
      if (message) setError(message)
      else setStep({ kind: 'code', email })
    })
  }

  function onPassword(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (step.kind !== 'password') return
    const form = new FormData(event.currentTarget)
    const password = String(form.get('password') ?? '')
    if (!isStrongPassword(password)) return setError(PASSWORD_HINT)
    if (password !== String(form.get('confirm') ?? '')) {
      return setError('The two passwords don’t match.')
    }
    setError(null)
    startTransition(async () => {
      const { error } = await authClient.emailOtp.resetPassword({
        email: step.email,
        otp: step.otp,
        password,
      })
      if (error) {
        // A wrong or expired code only shows up here: go back for a new one.
        if (error.code === 'INVALID_OTP' || error.code === 'OTP_EXPIRED') {
          setStep({ kind: 'code', email: step.email })
        }
        return setError(authErrorMessage(error))
      }
      setStep({ kind: 'done' })
    })
  }

  if (step.kind === 'code') {
    return (
      <CodeStep
        email={step.email}
        reason="Type it to choose a new password."
        submitLabel="Continue"
        onSubmit={async (otp) => {
          // Checked for real with the new password; here we just move on.
          setStep({ kind: 'password', email: step.email, otp })
          return null
        }}
        onResend={() => sendCode(step.email)}
        onBack={() => setStep({ kind: 'email' })}
      />
    )
  }

  if (step.kind === 'password') {
    return (
      <>
        <AuthHeader
          title="Choose a new password"
          subtitle="Make it one you don’t use anywhere else."
        />
        <form onSubmit={onPassword} className="flex flex-col gap-4" noValidate>
          <div className="flex flex-col gap-2">
            <PasswordField
              label="New password"
              name="password"
              autoComplete="new-password"
              required
              autoFocus
              onChange={(event) => {
                setNewPassword(event.target.value)
                setError(null)
              }}
            />
            <PasswordRules value={newPassword} />
          </div>
          <PasswordField
            label="Type it again"
            name="confirm"
            autoComplete="new-password"
            required
          />
          {error ? (
            <p role="alert" className="text-[13px] text-danger">
              {error}
            </p>
          ) : null}
          <Button type="submit" size="lg" disabled={pending} className="mt-2 w-full">
            {pending ? 'One moment…' : 'Save new password'}
          </Button>
        </form>
      </>
    )
  }

  if (step.kind === 'done') {
    return (
      <>
        <AuthHeader
          title="Password changed"
          subtitle="You were signed out everywhere. Sign in with your new password."
        />
        <Link
          href={routes.signIn}
          className="flex h-12 w-full items-center justify-center rounded-full bg-ink text-[15px] font-medium text-ink-inverse transition-colors hover:bg-ink/85"
        >
          Sign in
        </Link>
      </>
    )
  }

  return (
    <>
      <AuthHeader
        title="Forgot password?"
        subtitle="Type your email and we’ll send you a code to choose a new one."
      />
      <form onSubmit={onEmail} className="flex flex-col gap-4" noValidate>
        <TextField
          label="Email"
          name="email"
          type="email"
          autoComplete="email"
          required
          autoFocus
        />
        {error ? (
          <p role="alert" className="text-[13px] text-danger">
            {error}
          </p>
        ) : null}
        <Button type="submit" size="lg" disabled={pending} className="mt-2 w-full">
          {pending ? 'One moment…' : 'Send code'}
        </Button>
        <p className="text-center text-[13px] text-ink-muted">
          Remembered it?{' '}
          <Link href={routes.signIn} className="text-ink underline-offset-4 hover:underline">
            Sign in
          </Link>
        </p>
      </form>
    </>
  )
}
