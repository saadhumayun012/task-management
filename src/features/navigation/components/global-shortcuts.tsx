'use client'

import { useRouter } from 'next/navigation'

import { routes } from '@/config/routes'
import { useHotkey } from '@/shared/hooks/use-hotkey'

/** App-wide single-key shortcuts. Page-specific ones live with their page. */
export function GlobalShortcuts() {
  const router = useRouter()
  useHotkey('n', () => router.push(routes.newTask, { scroll: false }))
  return null
}
