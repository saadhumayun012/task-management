import 'server-only'

import { and, asc, count, eq, isNull, sql } from 'drizzle-orm'

import type { ListSummary } from '@/features/tasks/types'
import { db } from '@/server/db'
import { lists, tasks } from '@/server/db/schema'

export type ListWithCount = ListSummary & { openTasks: number }

/** Lists in their order, each with how many open tasks it holds. */
export async function getListsWithCounts(userId: string): Promise<ListWithCount[]> {
  return db
    .select({
      id: lists.id,
      name: lists.name,
      color: lists.color,
      openTasks: count(tasks.id),
    })
    .from(lists)
    .leftJoin(
      tasks,
      and(eq(tasks.listId, lists.id), isNull(tasks.completedAt), isNull(tasks.deletedAt)),
    )
    .where(and(eq(lists.userId, userId), isNull(lists.archivedAt)))
    .groupBy(lists.id)
    .orderBy(asc(lists.position), asc(lists.createdAt))
}

/** Case-insensitive: "work" and "Work" are the same list. */
export async function listNameTaken(userId: string, name: string, exceptId?: string) {
  const [row] = await db
    .select({ id: lists.id })
    .from(lists)
    .where(
      and(
        eq(lists.userId, userId),
        sql`lower(${lists.name}) = lower(${name})`,
        exceptId ? sql`${lists.id} <> ${exceptId}` : undefined,
      ),
    )
    .limit(1)
  return Boolean(row)
}
