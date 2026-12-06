import { Suspense, type ReactNode } from 'react'

import { requireUser } from '@/features/auth/server/session'
import { AppShell } from '@/features/navigation/components/app-shell'
import { getNavOrder, getNavPosition } from '@/features/navigation/server/get-nav-position'
import { getReminderPulse } from '@/features/notifications/server/queries'
import { getPreferences } from '@/features/preferences/server/get-preferences'
import { getShieldState } from '@/features/privacy/server/get-shield'
import { TimeZoneSync } from '@/features/preferences/components/timezone-sync'
import { getTimeZone } from '@/features/preferences/server/get-timezone'
import { getTrashCount } from '@/features/tasks/server/trash'
import { getTourSeen } from '@/features/tour/server/queries'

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
  const [user, navPosition, navOrder, timeZone] = await Promise.all([
    requireUser(),
    getNavPosition(),
    getNavOrder(),
    getTimeZone(),
  ])
  const shield = await getShieldState()
  const [pulse, preferences, trashCount, tourSeen] = await Promise.all([
    getReminderPulse(user.id, { sealed: shield.locked && shield.hasPin }),
    getPreferences(user.id),
    getTrashCount(user.id),
    getTourSeen(user.id),
  ])

  return (
    <AppShell
      navPosition={navPosition}
      navOrder={navOrder}
      pulse={pulse}
      preferences={preferences}
      trashCount={trashCount}
      shield={shield}
      tourSeen={tourSeen}
    >
      <TimeZoneSync serverTimeZone={timeZone} />
      {children}
      {modal}
    </AppShell>
  )
}
