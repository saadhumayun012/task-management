'use client'

import { useRouter } from 'next/navigation'
import { startTransition, useEffect, useRef, useState } from 'react'

import { routes } from '@/config/routes'
import { setTaskCompleted } from '@/features/tasks/server/actions'
import { toast } from '@/shared/lib/toast'

import { getAlarmSettings } from '../lib/alarm-settings'
import { startAlarm, unlockAudio } from '../lib/alarm-sound'
import { showReminderNotification } from '../lib/desktop-notification'
import { snoozeNotification } from '../server/actions'
import type { FiredReminder, ReminderPulse } from '../types'
import { AlarmStack } from './alarm-stack'

/** setTimeout can't wait longer than ~24.8 days; re-check well before that. */
const MAX_WAIT_MS = 6 * 60 * 60 * 1000
/** Small cushion so the server's `now()` is past the reminder when we ask. */
const LATENCY_MS = 1000
/** Safety net for reminders set elsewhere (another device) while this tab sat open. */
const FALLBACK_CHECK_MS = 60_000
/**
 * A reminder rings only if it went off while this tab was open, and not long
 * ago (a sleeping computer shouldn't wake up to an old alarm). Anything else
 * is "missed": announced once and left in the inbox — never rung late.
 */
const RING_WINDOW_MS = 10 * 60_000

/** Remember which reminders this device already told you about, across reloads and tabs. */
const RANG_KEY = 'alarm-rang'
function claim(id: string) {
  const rang: string[] = JSON.parse(localStorage.getItem(RANG_KEY) ?? '[]')
  if (rang.includes(id)) return false
  localStorage.setItem(RANG_KEY, JSON.stringify([...rang, id].slice(-100)))
  return true
}

/**
 * Everything reminders do, and only while the app is open in a tab: refresh
 * exactly when the next one is due, then ring and show a desktop notification
 * until you act on it. Nothing runs when the app is closed; on return,
 * whatever went off meanwhile is waiting in the inbox.
 */
export function ReminderWatcher({ pulse }: { pulse: ReminderPulse }) {
  const router = useRouter()
  const [alarms, setAlarms] = useState<FiredReminder[]>([])
  const stopSound = useRef<(() => void) | null>(null)
  const notifications = useRef(new Map<string, Notification>())
  const [openedAt] = useState(Date.now)

  // Newly fired reminders: fresh ones ring, older ones are announced as missed.
  // Each is handled once per device, in one tab.
  useEffect(() => {
    const unseen = pulse.fired.filter((r) => claim(r.id))
    if (unseen.length === 0) return
    const now = Date.now()
    const fresh = unseen.filter((r) => {
      const firedAt = new Date(r.firedAt).getTime()
      return firedAt >= openedAt && now - firedAt < RING_WINDOW_MS
    })
    const missed = unseen.length - fresh.length

    if (missed > 0) {
      toast({
        message: `You missed ${missed} reminder${missed === 1 ? '' : 's'}`,
        action: {
          label: 'View',
          onClick: () => router.push(routes.notifications, { scroll: false }),
        },
      })
    }
    if (fresh.length === 0) return

    if (getAlarmSettings().notify) {
      for (const reminder of fresh) {
        const shown = showReminderNotification(reminder, () =>
          router.push(routes.task(reminder.taskId), { scroll: false }),
        )
        if (shown) notifications.current.set(reminder.id, shown)
      }
    }
    // Claiming is a side effect (shared with other tabs via localStorage), so it
    // can't run during render; the effect is the sync point with that store.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setAlarms((current) => [
      ...current,
      ...fresh.filter((r) => !current.some((a) => a.id === r.id)),
    ])
  }, [pulse.fired, openedAt, router])

  // Sound plays while any alarm is up.
  const ringing = alarms.length > 0
  useEffect(() => {
    if (!ringing) return
    const { sound, duration } = getAlarmSettings()
    stopSound.current = startAlarm(sound, duration)
    return () => {
      stopSound.current?.()
      stopSound.current = null
    }
  }, [ringing])

  // A hidden tab still catches the eye: the title blinks.
  useEffect(() => {
    if (!ringing) return
    const original = document.title
    const first = alarms[0]!.title
    let on = false
    const timer = setInterval(() => {
      on = !on
      document.title = on ? `⏰ ${first}` : original
    }, 1000)
    return () => {
      clearInterval(timer)
      document.title = original
    }
  }, [ringing, alarms])

  // Refresh right when the next reminder is due.
  useEffect(() => {
    if (!pulse.nextAt) return
    const wait = Math.min(new Date(pulse.nextAt).getTime() - Date.now() + LATENCY_MS, MAX_WAIT_MS)
    const timer = setTimeout(() => router.refresh(), Math.max(wait, LATENCY_MS))
    return () => clearTimeout(timer)
  }, [pulse.nextAt, router])

  // Background tabs' timers run late; coming back to the tab checks at once.
  // A slow poll catches reminders added from another device.
  useEffect(() => {
    const refresh = () => router.refresh()
    const onVisible = () => document.visibilityState === 'visible' && refresh()
    document.addEventListener('visibilitychange', onVisible)
    const fallback = setInterval(refresh, FALLBACK_CHECK_MS)
    return () => {
      clearInterval(fallback)
      document.removeEventListener('visibilitychange', onVisible)
    }
  }, [router])

  // Earlier versions installed a push service worker. Retire it, so nothing
  // of this app runs in the background once the tab is closed.
  useEffect(() => {
    void navigator.serviceWorker
      ?.getRegistrations()
      .then((registrations) => registrations.forEach((r) => void r.unregister()))
  }, [])

  // Browsers only allow sound after an interaction; unlock on the first one.
  useEffect(() => {
    const unlock = () => unlockAudio()
    window.addEventListener('pointerdown', unlock, { capture: true })
    window.addEventListener('keydown', unlock, { capture: true })
    return () => {
      window.removeEventListener('pointerdown', unlock, { capture: true })
      window.removeEventListener('keydown', unlock, { capture: true })
    }
  }, [])

  function remove(alarm: FiredReminder) {
    notifications.current.get(alarm.id)?.close()
    notifications.current.delete(alarm.id)
    setAlarms((current) => current.filter((a) => a.id !== alarm.id))
  }

  function act(alarm: FiredReminder, run: () => Promise<{ ok: boolean }>, message: string) {
    remove(alarm)
    startTransition(async () => {
      const result = await run()
      toast(result.ok ? { message } : { message: 'Couldn’t save that', tone: 'danger' })
    })
  }

  return (
    <AlarmStack
      alarms={alarms}
      onOpen={(alarm) => {
        remove(alarm)
        router.push(routes.task(alarm.taskId), { scroll: false })
      }}
      onStop={remove}
      onSnooze={(alarm) =>
        act(alarm, () => snoozeNotification({ id: alarm.id, until: '10m' }), 'Snoozed · 10 min')
      }
      onDone={(alarm) =>
        act(alarm, () => setTaskCompleted({ id: alarm.taskId, completed: true }), 'Done')
      }
    />
  )
}
