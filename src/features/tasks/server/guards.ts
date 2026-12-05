import 'server-only'

import { and, eq, isNull } from 'drizzle-orm'

import { db } from '@/server/db'
import { lists, tasks } from '@/server/db/schema'

/**
 * Ownership checks. Ids from the client are never trusted on their own:
 * every write first proves the row belongs to the signed-in user.
 */

export async function ownsList(userId: string, listId: string) {
  const [row] = await db
    .select({ id: lists.id })
    .from(lists)
    .where(and(eq(lists.id, listId), eq(lists.userId, userId), isNull(lists.archivedAt)))
    .limit(1)
  return Boolean(row)
}

/** The task's current state if this user owns it (deleted ones included, for undo). */
export async function findOwnedTask(userId: string, taskId: string) {
  const [row] = await db
    .select({ id: tasks.id, dueDate: tasks.dueDate, deletedAt: tasks.deletedAt })
    .from(tasks)
    .where(and(eq(tasks.id, taskId), eq(tasks.userId, userId)))
    .limit(1)
  return row ?? null
}
