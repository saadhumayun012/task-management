import 'server-only'

import { sql } from 'drizzle-orm'

import { db } from '@/server/db'
import { userTimeZone } from '@/server/db/sql'

import { ALL_DAY_REMINDER_TIME } from '../lib/reminders'
import type { Reminder } from '../types'

/**
 * Reminder storage. Wall-clock → instant conversion happens in Postgres,
 * in the timezone saved in the user's settings, so the server, the
 * dispatcher and the browser all agree on when "9 AM" is.
 */

type Executor = Pick<typeof db, 'execute'>

/** The instant a task falls due: its date + time (or the all-day anchor), in the user's zone. */
const dueInstant = (userId: string) =>
  sql`((t.due_date + coalesce(t.due_time, ${ALL_DAY_REMINDER_TIME}::time)) at time zone ${userTimeZone(userId)})`

/** A task has one reminder in the UI; setting one replaces whatever was there. */
export async function replaceReminder(
  executor: Executor,
  userId: string,
  taskId: string,
  reminder: Reminder | null,
) {
  await executor.execute(sql`delete from reminder where task_id = ${taskId}`)
  if (!reminder) return

  if (reminder.kind === 'at') {
    await executor.execute(sql`
      insert into reminder (task_id, remind_at)
      values (
        ${taskId},
        (${reminder.date}::date + ${reminder.time}::time) at time zone ${userTimeZone(userId)}
      )`)
    return
  }

  // Relative reminders need a due date; without one there is nothing to be "before".
  await executor.execute(sql`
    insert into reminder (task_id, remind_at, offset_minutes)
    select t.id, ${dueInstant(userId)} - make_interval(mins => ${reminder.minutes}), ${reminder.minutes}
    from task t
    where t.id = ${taskId} and t.due_date is not null`)
}

/**
 * Keep "N min before" reminders attached to the due date after it moves.
 * A reminder moved into the past is marked sent, so it lands quietly in the
 * inbox instead of firing a push for something you just rescheduled.
 */
export async function syncRelativeReminders(executor: Executor, userId: string, taskId: string) {
  await executor.execute(sql`
    delete from reminder r using task t
    where r.task_id = t.id and t.id = ${taskId}
      and r.offset_minutes is not null and t.due_date is null`)

  await executor.execute(sql`
    with next as (
      select r.id, ${dueInstant(userId)} - make_interval(mins => r.offset_minutes) as at
      from reminder r join task t on t.id = r.task_id
      where t.id = ${taskId} and r.offset_minutes is not null
    )
    update reminder r
    set remind_at = next.at,
        sent_at = case when next.at > now() then null else now() end,
        dismissed_at = null,
        updated_at = now()
    from next
    where r.id = next.id and r.remind_at is distinct from next.at`)
}

/** The task's reminder as the editor shows it, in the user's wall time. */
export async function getReminder(userId: string, taskId: string): Promise<Reminder | null> {
  const rows = await db.execute<{ offset_minutes: number | null; date: string; time: string }>(sql`
    select offset_minutes,
           to_char(remind_at at time zone ${userTimeZone(userId)}, 'YYYY-MM-DD') as date,
           to_char(remind_at at time zone ${userTimeZone(userId)}, 'HH24:MI') as time
    from reminder
    where task_id = ${taskId}
    order by created_at desc
    limit 1`)
  const row = rows[0]
  if (!row) return null
  return row.offset_minutes === null
    ? { kind: 'at', date: row.date, time: row.time }
    : { kind: 'before', minutes: row.offset_minutes }
}
