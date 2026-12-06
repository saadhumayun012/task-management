'use client'

import { createContext, use } from 'react'

import type { NavPosition } from '../lib/nav-position'

type NavPositionContextValue = {
  position: NavPosition
  setPosition: (position: NavPosition) => void
}

export const NavPositionContext = createContext<NavPositionContextValue | null>(null)

/** Read or move the nav from anywhere inside the app shell (e.g. Settings). */
export function useNavPosition() {
  const value = use(NavPositionContext)
  if (!value) throw new Error('useNavPosition must be used inside <AppShell>')
  return value
}
