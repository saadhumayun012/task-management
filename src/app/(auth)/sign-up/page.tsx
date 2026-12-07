import type { Metadata } from 'next'
import Link from 'next/link'

import { env } from '@/config/env'
import { routes } from '@/config/routes'
import { AuthForm } from '@/features/auth/components/auth-form'
import { AuthHeader } from '@/features/auth/components/auth-header'

export const metadata: Metadata = { title: 'Create account' }

export default function SignUpPage() {
  if (!env.ALLOW_SIGN_UP) {
    return (
      <>
        <AuthHeader title="Sign-up is closed" subtitle="This is a personal workspace." />
        <Link
          href={routes.signIn}
          className="block text-sm text-ink underline-offset-4 hover:underline"
        >
          Go to sign in
        </Link>
      </>
    )
  }

  return (
    <>
      <AuthForm
        mode="sign-up"
        title="Create your space"
        subtitle="One account. Everything you need to do."
        canSignUp
      />
    </>
  )
}
