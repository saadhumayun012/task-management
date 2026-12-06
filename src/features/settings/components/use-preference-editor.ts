'use client'

import { startTransition, useOptimistic } from 'react'

import { usePreferences } from '@/features/preferences/components/preferences-provider'
import type { Preferences } from '@/features/preferences/lib/preferences'
import { updatePreferences } from '@/features/preferences/server/actions'
import { toast } from '@/shared/lib/toast'

/** Current preferences plus a setter that applies instantly and saves behind the scenes. */
export function usePreferenceEditor() {
  const saved = usePreferences()
  const [preferences, apply] = useOptimistic(saved, (current, patch: Partial<Preferences>) => ({
    ...current,
    ...patch,
  }))

  function update(patch: Partial<Preferences>) {
    startTransition(async () => {
      apply(patch)
      const result = await updatePreferences(patch)
      if (!result.ok) toast({ message: result.error, tone: 'danger' })
    })
  }

  return [preferences, update] as const
}
