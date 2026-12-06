import 'server-only'

import { and, asc, eq, gte, isNull, or, sql } from 'drizzle-orm'

import { toWallTime } from '@/shared/lib/dates'
import { db } from '@/server/db'
import { lists, tasks } from '@/server/db/schema'

import type { ListSummary, TaskDetail, TaskItem } from '../types'
import { getReminder } from './reminders'

/** Midnight of "today" in the user's timezone, as an absolute instant. */
const startOfTodayIn = (timeZone: string) =>
  sql`(date_trunc('day', now() at time zone ${timeZone}) at time zone ${timeZone})`

/**
 * Everything the task views need in one round-trip: all open tasks, plus
 * the ones finished today (they stay visible, struck through, until midnight).
 */
export async function getActiveTasks(userId: string, timeZone: string): Promise<TaskItem[]> {
  const rows = await db.query.tasks.findMany({
    where: and(
      eq(tasks.userId, userId),
      isNull(tasks.deletedAt),
      or(isNull(tasks.completedAt), gte(tasks.completedAt, startOfTodayIn(timeZone))),
    ),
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
      hasReminder: sql<boolean>`exists (
        select 1 from reminder r
        where r.task_id = ${task.id} and r.remind_at > now() and r.dismissed_at is null
      )`.as('has_reminder'),
    }),
    with: {
      list: { columns: { id: true, name: true, color: true } },
      steps: { columns: { done: true } },
    },
  })

  return rows.map(({ steps, completedAt, dueTime, ...row }) => ({
    ...row,
    dueTime: toWallTime(dueTime),
    completedAt: completedAt?.toISOString() ?? null,
    stepsTotal: steps.length,
    stepsDone: steps.filter((step) => step.done).length,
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
      steps: {
        columns: { id: true, title: true, done: true },
        orderBy: (step, { asc }) => [asc(step.position), asc(step.createdAt)],
      },
    },
  })
}
