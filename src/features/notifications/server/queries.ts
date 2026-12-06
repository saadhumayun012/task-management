import 'server-only'

import { sql } from 'drizzle-orm'

import type { ListColor } from '@/features/tasks/types'
import { db } from '@/server/db'
import { userTimeZone } from '@/server/db/sql'
import { toWallTime } from '@/shared/lib/dates'

import type { InboxItem, ReminderPulse } from '../types'

/**
 * Reminders that matter: this user's, on tasks still open, not cleared.
 */
const isLive = (userId: string) => sql`
  t.user_id = ${userId}
  and t.deleted_at is null
  and t.completed_at is null
  and r.dismissed_at is null`

export async function getInbox(userId: string): Promise<InboxItem[]> {
  const rows = await db.execute<{
    id: string
    task_id: string
    title: string
    list_id: string | null
    list_name: string | null
    list_color: ListColor | null
    fired_date: string
    fired_time: string
  }>(sql`
    select r.id, t.id as task_id, t.title,
           l.id as list_id, l.name as list_name, l.color as list_color,
           to_char(r.remind_at at time zone ${userTimeZone(userId)}, 'YYYY-MM-DD') as fired_date,
           to_char(r.remind_at at time zone ${userTimeZone(userId)}, 'HH24:MI') as fired_time
    from reminder r
    join task t on t.id = r.task_id
    left join list l on l.id = t.list_id
    where ${isLive(userId)} and r.remind_at <= now()
    order by r.remind_at desc
    limit 50`)

  return rows.map((row) => ({
    id: row.id,
    taskId: row.task_id,
    title: row.title,
    list:
      row.list_id && row.list_name && row.list_color
        ? { id: row.list_id, name: row.list_name, color: row.list_color }
        : null,
    firedDate: row.fired_date,
    firedTime: row.fired_time,
  }))
}

/** How far back an opening tab looks for reminders it hasn't told you about. */
const FIRED_LOOKBACK = '7 days'
/**
 * Behind a sealed shield: only what's ringing right now (the watcher's ring
 * window), which shows on screen anyway. Older ones would reveal titles.
 */
const SEALED_LOOKBACK = '10 minutes'

export async function getReminderPulse(
  userId: string,
  { sealed = false } = {},
): Promise<ReminderPulse> {
  const [summary, latest] = await Promise.all([
    db.execute<{ unread: number; next_at: string | null }>(sql`
      select count(*) filter (where r.remind_at <= now())::int as unread,
             min(r.remind_at) filter (where r.remind_at > now()) as next_at
      from reminder r
      join task t on t.id = r.task_id
      where ${isLive(userId)}`),
    db.execute<{
      id: string
      task_id: string
      title: string
      due_time: string | null
      list_name: string | null
      fired_at: string
    }>(sql`
      select r.id, t.id as task_id, t.title, t.due_time, l.name as list_name,
             r.remind_at as fired_at
      from reminder r
      join task t on t.id = r.task_id
      left join list l on l.id = t.list_id
      where ${isLive(userId)}
        and r.remind_at <= now()
        and r.remind_at > now() - ${sealed ? SEALED_LOOKBACK : FIRED_LOOKBACK}::interval
      order by r.remind_at desc
      limit 20`),
  ])

  const nextAt = summary[0]?.next_at
  return {
    unread: summary[0]?.unread ?? 0,
    nextAt: nextAt ? new Date(nextAt).toISOString() : null,
    fired: latest.map((row) => ({
      id: row.id,
      taskId: row.task_id,
      title: row.title,
      dueTime: toWallTime(row.due_time),
      listName: row.list_name,
      firedAt: new Date(row.fired_at).toISOString(),
    })),
  }
}
