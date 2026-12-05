import 'server-only'

import { and, asc, eq, gte, isNull, or, sql } from 'drizzle-orm'

import { toWallTime } from '@/shared/lib/dates'
import { db } from '@/server/db'
import { lists, tasks } from '@/server/db/schema'

import type { ListSummary, TaskItem } from '../types'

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
      dueDate: true,
      dueTime: true,
      recurrence: true,
      completedAt: true,
    },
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
