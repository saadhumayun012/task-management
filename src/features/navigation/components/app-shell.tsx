'use client'

import { startTransition, useOptimistic, type ReactNode } from 'react'

import { cn } from '@/shared/lib/cn'
import { Toaster } from '@/shared/ui'

import { dockLayout, type NavPosition } from '../lib/nav-position'
import { setNavPosition } from '../server/actions'
import { GlobalShortcuts } from './global-shortcuts'
import { PillNav } from './pill-nav'

type AppShellProps = {
  navPosition: NavPosition
  children: ReactNode
}

/**
 * Owns the nav position so a change re-lays out the page instantly
 * (optimistic), while the cookie is saved in the background.
 */
export function AppShell({ navPosition, children }: AppShellProps) {
  const [position, setOptimisticPosition] = useOptimistic(navPosition)

  function changePosition(next: NavPosition) {
    startTransition(async () => {
      setOptimisticPosition(next)
      await setNavPosition(next)
    })
  }

  return (
    <div className="min-h-dvh">
      <PillNav position={position} onPositionChange={changePosition} />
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
      <GlobalShortcuts />
    </div>
  )
}
