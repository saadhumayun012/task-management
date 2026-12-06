import { Suspense, type ReactNode } from 'react'

import { requireUser } from '@/features/auth/server/session'
import { AppShell } from '@/features/navigation/components/app-shell'
import { getNavPosition } from '@/features/navigation/server/get-nav-position'
import { getReminderPulse } from '@/features/notifications/server/queries'
import { getPreferences } from '@/features/preferences/server/get-preferences'
import { TimeZoneSync } from '@/features/preferences/components/timezone-sync'
import { getTimeZone } from '@/features/preferences/server/get-timezone'
import { getTrashCount } from '@/features/tasks/server/trash'

type Slots = {
  children: ReactNode
  /** Parallel route: task modals render here, over whatever page is open. */
  modal: ReactNode
}

export default function AppLayout({ children, modal }: Slots) {
  return (
    <Suspense fallback={<div className="min-h-dvh bg-canvas" />}>
      <ProtectedShell modal={modal}>{children}</ProtectedShell>
    </Suspense>
  )
}

async function ProtectedShell({ children, modal }: Slots) {
  const [user, navPosition, timeZone] = await Promise.all([
    requireUser(),
    getNavPosition(),
    getTimeZone(),
  ])
  const [pulse, preferences, trashCount] = await Promise.all([
    getReminderPulse(user.id),
    getPreferences(user.id),
    getTrashCount(user.id),
  ])

  return (
    <AppShell
      navPosition={navPosition}
      pulse={pulse}
      preferences={preferences}
      trashCount={trashCount}
    >
      <TimeZoneSync serverTimeZone={timeZone} />
      {children}
      {modal}
    </AppShell>
  )
}
