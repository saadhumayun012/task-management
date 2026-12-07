import type { Metadata } from 'next'

import { env } from '@/config/env'
import { AuthForm } from '@/features/auth/components/auth-form'

export const metadata: Metadata = { title: 'Sign in' }

export default function SignInPage() {
  return (
    <>
      <AuthForm
        mode="sign-in"
        title="Welcome back"
        subtitle="Sign in to see what’s next."
        canSignUp={env.ALLOW_SIGN_UP}
      />
    </>
  )
}
