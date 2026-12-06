'use client'

import { startTransition, useOptimistic, type ReactNode } from 'react'

import { ReminderWatcher } from '@/features/notifications/components/reminder-watcher'
import type { ReminderPulse } from '@/features/notifications/types'
import { PreferencesProvider } from '@/features/preferences/components/preferences-provider'
import type { Preferences } from '@/features/preferences/lib/preferences'
import { cn } from '@/shared/lib/cn'
import { Toaster } from '@/shared/ui'

import { dockLayout, type NavPosition } from '../lib/nav-position'
import { setNavPosition } from '../server/actions'
import { NavPositionContext } from './nav-position-context'
import { PillNav } from './pill-nav'

type AppShellProps = {
  navPosition: NavPosition
  pulse: ReminderPulse
  preferences: Preferences
  trashCount: number
  children: ReactNode
}

/**
 * Owns the nav position so a change re-lays out the page instantly
 * (optimistic), while the cookie is saved in the background.
 */
export function AppShell({ navPosition, pulse, preferences, trashCount, children }: AppShellProps) {
  const [position, setOptimisticPosition] = useOptimistic(navPosition)

  function changePosition(next: NavPosition) {
    startTransition(async () => {
      setOptimisticPosition(next)
      await setNavPosition(next)
    })
  }

  return (
    <PreferencesProvider preferences={preferences}>
      <NavPositionContext value={{ position, setPosition: changePosition }}>
        <Shell position={position} pulse={pulse} trashCount={trashCount}>
          {children}
        </Shell>
      </NavPositionContext>
    </PreferencesProvider>
  )
}

function Shell({
  position,
  pulse,
  trashCount,
  children,
}: {
  position: NavPosition
  pulse: ReminderPulse
  trashCount: number
  children: ReactNode
}) {
  return (
    <div className="min-h-dvh">
      <PillNav position={position} unread={pulse.unread} trashCount={trashCount} />
      <main
        className={cn(
          'px-5 pt-10 pb-32 transition-[padding] duration-300 ease-out-soft',
          dockLayout[position].main,
        )}
      >
        {children}
      </main>
      {/* Sits just above the dock on phones (and when the dock is at the bottom). */}
      <Toaster
        className={cn(
          'bottom-[calc(max(1rem,env(safe-area-inset-bottom))+4.5rem)]',
          dockLayout[position].toast,
        )}
      />
      <ReminderWatcher pulse={pulse} />
    </div>
  )
}
