import type { Metadata } from 'next'

import { env } from '@/config/env'
import { AuthForm } from '@/features/auth/components/auth-form'
import { AuthHeader } from '@/features/auth/components/auth-header'

export const metadata: Metadata = { title: 'Sign in' }

export default function SignInPage() {
  return (
    <>
      <AuthHeader title="Welcome back" subtitle="Sign in to see what’s next." />
      <AuthForm mode="sign-in" canSignUp={env.ALLOW_SIGN_UP} />
    </>
  )
}
