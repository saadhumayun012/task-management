'use client'

import { useRouter } from 'next/navigation'
import { useEffect, useRef } from 'react'

import { routes } from '@/config/routes'
import { toast } from '@/shared/lib/toast'

import type { ReminderPulse } from '../types'

/** setTimeout can't wait longer than ~24.8 days; re-check well before that. */
const MAX_WAIT_MS = 6 * 60 * 60 * 1000
/** Small cushion so the server's `now()` is past the reminder when we ask. */
const LATENCY_MS = 1000

/**
 * Keeps an open tab live: refreshes exactly when the next reminder is due,
 * and when you come back to the tab. A newly fired reminder shows a toast.
 */
export function ReminderWatcher({ pulse }: { pulse: ReminderPulse }) {
  const router = useRouter()
  const seen = useRef(pulse.latest?.id ?? null)

  useEffect(() => {
    const latest = pulse.latest
    if (!latest || latest.id === seen.current) return
    seen.current = latest.id
    toast({
      message: latest.title,
      action: {
        label: 'Open',
        onClick: () => router.push(routes.task(latest.taskId), { scroll: false }),
      },
    })
  }, [pulse.latest, router])

  useEffect(() => {
    if (!pulse.nextAt) return
    const wait = Math.min(new Date(pulse.nextAt).getTime() - Date.now() + LATENCY_MS, MAX_WAIT_MS)
    const timer = setTimeout(() => router.refresh(), Math.max(wait, LATENCY_MS))
    return () => clearTimeout(timer)
  }, [pulse.nextAt, router])

  useEffect(() => {
    const onVisible = () => document.visibilityState === 'visible' && router.refresh()
    document.addEventListener('visibilitychange', onVisible)
    return () => document.removeEventListener('visibilitychange', onVisible)
  }, [router])

  return null
}
