'use client'

import { createContext, use, type ReactNode } from 'react'

import { DEFAULT_PREFERENCES, type Preferences } from '../lib/preferences'

const PreferencesContext = createContext<Preferences>(DEFAULT_PREFERENCES)

export function PreferencesProvider({
  preferences,
  children,
}: {
  preferences: Preferences
  children: ReactNode
}) {
  return <PreferencesContext value={preferences}>{children}</PreferencesContext>
}

export function usePreferences() {
  return use(PreferencesContext)
}
