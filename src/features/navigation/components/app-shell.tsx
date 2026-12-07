'use client'

import { startTransition, useOptimistic, type ReactNode } from 'react'

import { NotificationPrompt } from '@/features/notifications/components/notification-prompt'
import { ReminderWatcher } from '@/features/notifications/components/reminder-watcher'
import { ShieldLayer } from '@/features/privacy/components/shield-layer'
import { ShieldProvider, useShield } from '@/features/privacy/components/shield-provider'
import type { ShieldState } from '@/features/privacy/lib/shield'
import type { ReminderPulse } from '@/features/notifications/types'
import { PreferencesProvider } from '@/features/preferences/components/preferences-provider'
import type { Preferences } from '@/features/preferences/lib/preferences'
import { TourProvider, useTour } from '@/features/tour/components/tour-provider'
import { cn } from '@/shared/lib/cn'
import { Toaster } from '@/shared/ui'

import type { NavKey } from '../lib/nav-order'
import { dockLayout, type NavPosition } from '../lib/nav-position'
import { setNavPosition } from '../server/actions'
import { NavPositionContext } from './nav-position-context'
import { PillNav } from './pill-nav'

type AppShellProps = {
  navPosition: NavPosition
  navOrder: NavKey[]
  pulse: ReminderPulse
  preferences: Preferences
  trashCount: number
  shield: ShieldState
  /** The welcome tour already ran for this account. */
  tourSeen: boolean
  children: ReactNode
}

/**
 * Owns the nav position so a change re-lays out the page instantly
 * (optimistic), while the cookie is saved in the background.
 */
export function AppShell({
  navPosition,
  navOrder,
  pulse,
  preferences,
  trashCount,
  shield,
  tourSeen,
  children,
}: AppShellProps) {
  const [position, setOptimisticPosition] = useOptimistic(navPosition)

  function changePosition(next: NavPosition) {
    startTransition(async () => {
      setOptimisticPosition(next)
      await setNavPosition(next)
    })
  }

  return (
    <PreferencesProvider preferences={preferences}>
      <ShieldProvider state={shield}>
        <NavPositionContext value={{ position, setPosition: changePosition }}>
          <TourProvider seen={tourSeen}>
            <Shell position={position} order={navOrder} pulse={pulse} trashCount={trashCount}>
              {children}
            </Shell>
          </TourProvider>
        </NavPositionContext>
      </ShieldProvider>
    </PreferencesProvider>
  )
}

function Shell({
  position,
  order,
  pulse,
  trashCount,
  children,
}: {
  position: NavPosition
  order: NavKey[]
  pulse: ReminderPulse
  trashCount: number
  children: ReactNode
}) {
  // While the shield is up the page is hidden, not just covered: from the
  // first paint after a reload. It stays rendered (Next validates every
  // segment), so its state, like an open editor, is there when it comes back.
  const { locked } = useShield()
  const tour = useTour()

  return (
    <div className="min-h-dvh">
      <PillNav position={position} order={order} unread={pulse.unread} trashCount={trashCount} />
      <main
        className={cn(
          'px-5 pt-10 pb-32 transition-[padding] duration-300 ease-out-soft',
          dockLayout[position].main,
        )}
      >
        <div className={locked ? 'hidden' : 'contents'}>{children}</div>
      </main>
      {/* Sits just above the dock on phones (and when the dock is at the bottom). */}
      <Toaster
        className={cn(
          'bottom-[calc(max(1rem,env(safe-area-inset-bottom))+4.5rem)]',
          dockLayout[position].toast,
        )}
      />
      {/* One card at a time: the tour (or its offer) first. */}
      {tour.active ? null : (
        <NotificationPrompt className="right-5 bottom-[calc(max(1rem,env(safe-area-inset-bottom))+4.5rem)] md:right-6 md:bottom-6" />
      )}
      <ReminderWatcher pulse={pulse} />
      <ShieldLayer />
    </div>
  )
}
