import 'server-only'

import { and, asc, desc, eq, gte, isNotNull, isNull, or, sql, type SQL } from 'drizzle-orm'

import { toWallTime } from '@/shared/lib/dates'
import { db } from '@/server/db'
import { lists, tasks } from '@/server/db/schema'

import type { IsoDate, ListSummary, TaskDetail, TaskItem, WallTime } from '../types'
import { getReminder } from './reminders'

const NOTES_PREVIEW = 240

/** Midnight of "today" in the user's timezone, as an absolute instant. */
const startOfTodayIn = (timeZone: string) =>
  sql`(date_trunc('day', now() at time zone ${timeZone}) at time zone ${timeZone})`

/**
 * Everything the task views need in one round-trip: all open tasks, plus
 * the ones finished today (they stay visible, struck through, until midnight).
 */
export async function getActiveTasks(userId: string, timeZone: string): Promise<TaskItem[]> {
  return findTaskItems(
    timeZone,
    and(
      eq(tasks.userId, userId),
      isNull(tasks.deletedAt),
      or(isNull(tasks.completedAt), gte(tasks.completedAt, startOfTodayIn(timeZone))),
    ),
  )
}

/** Completed tasks from every day (the "Done" filter), most recent first. */
export async function getCompletedTasks(userId: string, timeZone: string): Promise<TaskItem[]> {
  return findTaskItems(
    timeZone,
    and(eq(tasks.userId, userId), isNull(tasks.deletedAt), isNotNull(tasks.completedAt)),
    { orderBy: desc(tasks.completedAt), limit: COMPLETED_LIMIT },
  )
}

/** Plenty for looking back; older ones are still found by search. */
const COMPLETED_LIMIT = 500

async function findTaskItems(
  timeZone: string,
  where: SQL | undefined,
  { orderBy, limit }: { orderBy?: SQL; limit?: number } = {},
): Promise<TaskItem[]> {
  const rows = await db.query.tasks.findMany({
    where,
    orderBy,
    limit,
    columns: {
      id: true,
      title: true,
      priority: true,
      color: true,
      dueDate: true,
      dueTime: true,
      recurrence: true,
      completedAt: true,
    },
    extras: (task) => ({
      // Local wall time, so server and browser render the same text.
      remindAt: sql<string | null>`(
        select to_char(min(r.remind_at) at time zone ${timeZone}, 'YYYY-MM-DD"T"HH24:MI')
        from reminder r
        where r.task_id = ${task.id} and r.remind_at > now() and r.dismissed_at is null
      )`.as('remind_at'),
      // Enough for a two-line preview; the editor loads the rest.
      completedOn: sql<
        string | null
      >`to_char(${task.completedAt} at time zone ${timeZone}, 'YYYY-MM-DD')`.as('completed_on'),
      notes: sql<string | null>`nullif(left(btrim(${task.notes}), ${NOTES_PREVIEW}), '')`.as(
        'notes_preview',
      ),
    }),
    with: {
      list: { columns: { id: true, name: true, color: true } },
    },
  })

  return rows.map(({ completedAt, dueTime, remindAt, ...row }) => ({
    ...row,
    dueTime: toWallTime(dueTime),
    completedAt: completedAt?.toISOString() ?? null,
    remindAt: remindAt ? splitWallMoment(remindAt) : null,
  }))
}

export async function getLists(userId: string): Promise<ListSummary[]> {
  return db
    .select({ id: lists.id, name: lists.name, color: lists.color })
    .from(lists)
    .where(and(eq(lists.userId, userId), isNull(lists.archivedAt)))
    .orderBy(asc(lists.position), asc(lists.createdAt))
}

/** One task with everything the editor shows, or `null` if it isn't this user's. */
export async function getTaskDetail(userId: string, taskId: string): Promise<TaskDetail | null> {
  const [row, reminder] = await Promise.all([
    findTaskForEditor(userId, taskId),
    getReminder(userId, taskId),
  ])
  if (!row) return null

  return {
    ...row,
    reminder,
    dueTime: toWallTime(row.dueTime),
    completedAt: row.completedAt?.toISOString() ?? null,
    createdAt: row.createdAt.toISOString(),
  }
}

function findTaskForEditor(userId: string, taskId: string) {
  return db.query.tasks.findFirst({
    where: and(eq(tasks.id, taskId), eq(tasks.userId, userId), isNull(tasks.deletedAt)),
    columns: {
      id: true,
      title: true,
      notes: true,
      priority: true,
      color: true,
      dueDate: true,
      dueTime: true,
      recurrence: true,
      completedAt: true,
      postponedCount: true,
      createdAt: true,
    },
    with: {
      list: { columns: { id: true, name: true, color: true } },
    },
  })
}

function splitWallMoment(value: string) {
  const [date, time] = value.split('T') as [IsoDate, WallTime]
  return { date, time }
}
