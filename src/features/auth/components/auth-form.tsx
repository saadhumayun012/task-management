'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useState, useTransition, type FormEvent } from 'react'

import { routes } from '@/config/routes'
import { Button, TextField } from '@/shared/ui'

import { authClient } from '../client'
import { SESSION_DAYS } from '../lib/code'
import { authErrorMessage } from '../lib/messages'
import { isStrongPassword, PASSWORD_HINT } from '../lib/password'
import { AuthHeader } from './auth-header'
import { CodeStep } from './code-step'
import { PasswordField, PasswordRules } from './password-field'

type AuthFormProps = {
  mode: 'sign-in' | 'sign-up'
  title: string
  subtitle: string
  /** Hide the "create account" link once sign-up is switched off. */
  canSignUp: boolean
}

/**
 * Where the form is:
 * - `details`: email and password (and name, on sign-up)
 * - `verify-email`: a code confirms the email (new account, or never confirmed)
 * - `sign-in-code`: the second step of every sign-in
 */
type Step =
  | { kind: 'details' }
  | { kind: 'verify-email'; email: string }
  | { kind: 'sign-in-code'; email: string }

export function AuthForm({ mode, title, subtitle, canSignUp }: AuthFormProps) {
  const router = useRouter()
  const [step, setStep] = useState<Step>({ kind: 'details' })
  const [error, setError] = useState<string | null>(null)
  // On by default: this is a personal app, usually on your own device.
  const [rememberDevice, setRememberDevice] = useState(true)
  // Only watched on sign-up, for the live checklist.
  const [newPassword, setNewPassword] = useState('')
  const [pending, startTransition] = useTransition()
  const isSignUp = mode === 'sign-up'

  function enterApp() {
    router.replace(routes.home)
    router.refresh()
  }

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    const email = String(form.get('email') ?? '').trim()
    const password = String(form.get('password') ?? '')
    const name = String(form.get('name') ?? '').trim()

    setError(null)
    if (isSignUp && !isStrongPassword(password)) return setError(PASSWORD_HINT)
    startTransition(async () => {
      if (isSignUp) {
        const { error } = await authClient.signUp.email({ email, password, name })
        if (error) return setError(authErrorMessage(error))
        // The code was sent with the sign-up.
        return setStep({ kind: 'verify-email', email })
      }

      const { data, error } = await authClient.signIn.email({ email, password, rememberMe: true })
      if (error?.code === 'EMAIL_NOT_VERIFIED') {
        await authClient.emailOtp.sendVerificationOtp({ email, type: 'email-verification' })
        return setStep({ kind: 'verify-email', email })
      }
      if (error) return setError(authErrorMessage(error))
      if (data && 'twoFactorRedirect' in data && data.twoFactorRedirect) {
        const sent = await authClient.twoFactor.sendOtp()
        if (sent.error) return setError(authErrorMessage(sent.error))
        return setStep({ kind: 'sign-in-code', email })
      }
      enterApp()
    })
  }

  if (step.kind === 'verify-email') {
    return (
      <CodeStep
        key={step.kind}
        email={step.email}
        reason="Type it to confirm your email."
        submitLabel="Confirm email"
        onSubmit={async (otp) => {
          const { error } = await authClient.emailOtp.verifyEmail({ email: step.email, otp })
          if (error) return authErrorMessage(error)
          // Confirming the email signed us in; remember the device like a code sign-in would.
          if (rememberDevice) await authClient.$fetch('/trust-this-device', { method: 'POST' })
          enterApp()
          return null
        }}
        onResend={async () => {
          const { error } = await authClient.emailOtp.sendVerificationOtp({
            email: step.email,
            type: 'email-verification',
          })
          return error ? authErrorMessage(error) : null
        }}
        onBack={() => setStep({ kind: 'details' })}
      >
        <RememberMe checked={rememberDevice} onChange={setRememberDevice} />
      </CodeStep>
    )
  }

  if (step.kind === 'sign-in-code') {
    return (
      <CodeStep
        key={step.kind}
        email={step.email}
        reason="Type it to finish signing in."
        submitLabel="Sign in"
        onSubmit={async (code) => {
          const { error } = await authClient.twoFactor.verifyOtp({
            code,
            trustDevice: rememberDevice,
          })
          if (error) return authErrorMessage(error)
          enterApp()
          return null
        }}
        onResend={async () => {
          const { error } = await authClient.twoFactor.sendOtp()
          return error ? authErrorMessage(error) : null
        }}
        onBack={() => setStep({ kind: 'details' })}
      >
        <RememberMe checked={rememberDevice} onChange={setRememberDevice} />
      </CodeStep>
    )
  }

  return (
    <>
      <AuthHeader title={title} subtitle={subtitle} />
      <form onSubmit={onSubmit} className="flex flex-col gap-4" noValidate>
        {isSignUp ? (
          <TextField label="Name" name="name" autoComplete="name" required autoFocus />
        ) : null}
        <TextField
          label="Email"
          name="email"
          type="email"
          autoComplete="email"
          required
          autoFocus={!isSignUp}
        />
        <div className="flex flex-col gap-1.5">
          <PasswordField
            label="Password"
            name="password"
            autoComplete={isSignUp ? 'new-password' : 'current-password'}
            required
            onChange={(event) => {
              if (isSignUp) setNewPassword(event.target.value)
              // An old error no longer applies once the password changes.
              setError(null)
            }}
          />
          {isSignUp ? <PasswordRules value={newPassword} /> : null}
          {isSignUp ? null : (
            <Link
              href={routes.forgotPassword}
              className="self-end text-[13px] text-ink-muted underline-offset-4 hover:text-ink hover:underline"
            >
              Forgot password?
            </Link>
          )}
        </div>

        {error ? (
          <p role="alert" className="text-[13px] text-danger">
            {error}
          </p>
        ) : null}

        <Button type="submit" size="lg" disabled={pending} className="mt-2 w-full">
          {pending ? 'One moment…' : isSignUp ? 'Create account' : 'Continue'}
        </Button>

        {isSignUp ? (
          <p className="text-center text-[13px] text-ink-muted">
            Already have an account?{' '}
            <Link href={routes.signIn} className="text-ink underline-offset-4 hover:underline">
              Sign in
            </Link>
          </p>
        ) : canSignUp ? (
          <p className="text-center text-[13px] text-ink-muted">
            First time here?{' '}
            <Link href={routes.signUp} className="text-ink underline-offset-4 hover:underline">
              Create your account
            </Link>
          </p>
        ) : null}
      </form>
    </>
  )
}

/** "Remember me": this device won't be asked for a code again. */
function RememberMe({
  checked,
  onChange,
}: {
  checked: boolean
  onChange: (checked: boolean) => void
}) {
  return (
    <label className="flex cursor-pointer items-start gap-2.5 text-[13px] text-ink-muted select-none">
      <input
        type="checkbox"
        checked={checked}
        onChange={(event) => onChange(event.target.checked)}
        className="mt-px size-4 shrink-0 cursor-pointer accent-ink"
      />
      <span>
        Remember me
        <span className="block text-ink-subtle">
          No code on this device next time. You’ll sign in again after {SESSION_DAYS} days.
        </span>
      </span>
    </label>
  )
}
