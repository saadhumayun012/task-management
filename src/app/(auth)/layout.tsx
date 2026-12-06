import { Suspense, type ReactNode } from 'react'

import { AuthShowcase } from '@/features/auth/components/auth-showcase'
import { RedirectIfSignedIn } from '@/features/auth/components/redirect-if-signed-in'

export default function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-dvh">
      <AuthShowcase />
      <main className="flex flex-1 items-center justify-center px-6 py-16">
        <Suspense>
          <RedirectIfSignedIn />
        </Suspense>
        <div className="w-full max-w-[360px]">{children}</div>
      </main>
    </div>
  )
}
