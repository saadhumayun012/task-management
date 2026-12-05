import 'server-only'

import { sql } from 'drizzle-orm'

import { webPushConfig } from '@/config/env'
import { routes } from '@/config/routes'
import { formatTime } from '@/features/tasks/lib/format'
import { db } from '@/server/db'
import { toWallTime } from '@/shared/lib/dates'

import { sendPushToUser } from './push'

const TICK_MS = 15_000
/** Reminders older than this (e.g. the server was off) go to the inbox without a push. */
const STALE_AFTER_MS = 60 * 60 * 1000

type DueReminder = {
  id: string
  remind_at: string
  task_id: string
  user_id: string
  title: string
  due_time: string | null
  list_name: string | null
  open: boolean
}

/**
 * Claim reminders that are due and push them. The claim is a single UPDATE,
 * so two server processes can never send the same reminder twice.
 */
export async function dispatchDueReminders() {
  const due = await db.execute<DueReminder>(sql`
    update reminder r
    set sent_at = now()
    from task t
    left join list l on l.id = t.list_id
    where r.task_id = t.id
      and r.sent_at is null
      and r.remind_at <= now()
    returning r.id, r.remind_at, t.id as task_id, t.user_id, t.title, t.due_time,
              l.name as list_name,
              (t.completed_at is null and t.deleted_at is null and r.dismissed_at is null) as open`)

  const fresh = due.filter(
    (r) => r.open && Date.now() - new Date(r.remind_at).getTime() < STALE_AFTER_MS,
  )

  await Promise.all(
    fresh.map((r) => {
      const dueTime = toWallTime(r.due_time)
      return sendPushToUser(r.user_id, {
        title: r.title,
        body:
          [dueTime && `Due ${formatTime(dueTime)}`, r.list_name].filter(Boolean).join(' · ') ||
          'Reminder',
        url: routes.task(r.task_id),
        tag: r.id,
      })
    }),
  )
}

const globalForDispatcher = globalThis as unknown as { reminderDispatcher?: NodeJS.Timeout }

/** Start the background loop once per server process. No-op without push keys. */
export function startReminderDispatcher() {
  if (!webPushConfig || globalForDispatcher.reminderDispatcher) return

  let running = false
  const tick = async () => {
    if (running) return // a slow tick never overlaps the next
    running = true
    try {
      await dispatchDueReminders()
    } catch (error) {
      console.error('[reminders] dispatch failed', error)
    } finally {
      running = false
    }
  }

  globalForDispatcher.reminderDispatcher = setInterval(tick, TICK_MS)
  globalForDispatcher.reminderDispatcher.unref()
  void tick()
}
