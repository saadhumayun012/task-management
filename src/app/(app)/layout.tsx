import { Suspense, type ReactNode } from 'react'

import { requireUser } from '@/features/auth/server/session'
import { AppShell } from '@/features/navigation/components/app-shell'
import { getNavPosition } from '@/features/navigation/server/get-nav-position'
import { TimeZoneSync } from '@/features/preferences/components/timezone-sync'
import { getTimeZone } from '@/features/preferences/server/get-timezone'

export default function AppLayout({ children }: { children: ReactNode }) {
  return (
    <Suspense fallback={<div className="min-h-dvh bg-canvas" />}>
      <ProtectedShell>{children}</ProtectedShell>
    </Suspense>
  )
}

async function ProtectedShell({ children }: { children: ReactNode }) {
  const [, navPosition, timeZone] = await Promise.all([
    requireUser(),
    getNavPosition(),
    getTimeZone(),
  ])

  return (
    <AppShell navPosition={navPosition}>
      <TimeZoneSync serverTimeZone={timeZone} />
      {children}
    </AppShell>
  )
}
