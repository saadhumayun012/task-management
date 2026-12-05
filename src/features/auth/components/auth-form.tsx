'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useState, useTransition, type FormEvent } from 'react'

import { routes } from '@/config/routes'
import { Button, TextField } from '@/shared/ui'

import { authClient } from '../client'

type AuthFormProps = {
  mode: 'sign-in' | 'sign-up'
  /** Hide the "create account" link once sign-up is switched off. */
  canSignUp: boolean
}

export function AuthForm({ mode, canSignUp }: AuthFormProps) {
  const router = useRouter()
  const [error, setError] = useState<string | null>(null)
  const [pending, startTransition] = useTransition()
  const isSignUp = mode === 'sign-up'

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    const email = String(form.get('email') ?? '')
    const password = String(form.get('password') ?? '')
    const name = String(form.get('name') ?? '')

    setError(null)
    startTransition(async () => {
      const { error } = isSignUp
        ? await authClient.signUp.email({ email, password, name })
        : await authClient.signIn.email({ email, password, rememberMe: true })

      if (error) {
        setError(error.message ?? 'Something went wrong. Please try again.')
        return
      }
      router.replace(routes.home)
      router.refresh()
    })
  }

  return (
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
      <TextField
        label="Password"
        name="password"
        type="password"
        autoComplete={isSignUp ? 'new-password' : 'current-password'}
        minLength={8}
        required
      />

      {error ? (
        <p role="alert" className="text-[13px] text-danger">
          {error}
        </p>
      ) : null}

      <Button type="submit" size="lg" disabled={pending} className="mt-2 w-full">
        {pending ? 'One moment…' : isSignUp ? 'Create account' : 'Sign in'}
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
  )
}
