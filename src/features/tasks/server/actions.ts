'use server'

import { and, eq, isNull } from 'drizzle-orm'
import { revalidatePath } from 'next/cache'

import { requireUser } from '@/features/auth/server/session'
import { fail, ok, type ActionResult } from '@/shared/lib/action-result'
import { db } from '@/server/db'
import { lists, tasks } from '@/server/db/schema'

import { createTaskSchema, setTaskCompletedSchema, type CreateTaskInput } from '../lib/schemas'

/** Every view that shows tasks shares the app layout, so one call refreshes them all. */
const refreshTaskViews = () => revalidatePath('/', 'layout')

export async function createTask(input: CreateTaskInput): Promise<ActionResult> {
  const user = await requireUser()

  const parsed = createTaskSchema.safeParse(input)
  if (!parsed.success) return fail(parsed.error.issues[0]?.message ?? 'Invalid task')
  const { listId, ...values } = parsed.data

  // Never trust a list id from the client: it must be one of this user's lists.
  if (listId) {
    const [owned] = await db
      .select({ id: lists.id })
      .from(lists)
      .where(and(eq(lists.id, listId), eq(lists.userId, user.id), isNull(lists.archivedAt)))
      .limit(1)
    if (!owned) return fail('That list no longer exists')
  }

  await db
    .insert(tasks)
    .values({ ...values, listId, userId: user.id })
    .onConflictDoNothing()

  refreshTaskViews()
  return ok(undefined)
}

export async function setTaskCompleted(input: {
  id: string
  completed: boolean
}): Promise<ActionResult> {
  const user = await requireUser()

  const parsed = setTaskCompletedSchema.safeParse(input)
  if (!parsed.success) return fail('Invalid request')
  const { id, completed } = parsed.data

  const updated = await db
    .update(tasks)
    .set({ completedAt: completed ? new Date() : null })
    .where(and(eq(tasks.id, id), eq(tasks.userId, user.id), isNull(tasks.deletedAt)))
    .returning({ id: tasks.id })

  if (updated.length === 0) return fail('Task not found')

  refreshTaskViews()
  return ok(undefined)
}
