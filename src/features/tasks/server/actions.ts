'use server'

import { and, eq, isNull, sql } from 'drizzle-orm'
import { revalidatePath } from 'next/cache'

import { requireUser } from '@/features/auth/server/session'
import { fail, ok, type ActionResult } from '@/shared/lib/action-result'
import { db } from '@/server/db'
import { tasks } from '@/server/db/schema'

import {
  createTaskSchema,
  setTaskCompletedSchema,
  idSchema,
  updateTaskSchema,
  type CreateTaskInput,
  type TaskPatch,
} from '../lib/schemas'
import { findOwnedTask, ownsList } from './guards'

/** Every view that shows tasks shares the app layout, so one call refreshes them all. */
const refreshTaskViews = () => revalidatePath('/', 'layout')

const firstIssue = (error: { issues: { message: string }[] }, fallback: string) =>
  error.issues[0]?.message ?? fallback

export async function createTask(input: CreateTaskInput): Promise<ActionResult> {
  const user = await requireUser()

  const parsed = createTaskSchema.safeParse(input)
  if (!parsed.success) return fail(firstIssue(parsed.error, 'Invalid task'))
  const { listId, dueDate, dueTime, ...values } = parsed.data

  if (listId && !(await ownsList(user.id, listId))) return fail('That list no longer exists')

  await db
    .insert(tasks)
    .values({
      ...values,
      listId,
      dueDate,
      // A time only makes sense on a day.
      dueTime: dueDate ? dueTime : null,
      userId: user.id,
    })
    .onConflictDoNothing()

  refreshTaskViews()
  return ok(undefined)
}

export async function updateTask(input: { id: string; patch: TaskPatch }): Promise<ActionResult> {
  const user = await requireUser()

  const parsed = updateTaskSchema.safeParse(input)
  if (!parsed.success) return fail(firstIssue(parsed.error, 'Invalid change'))
  const { id, patch } = parsed.data

  const current = await findOwnedTask(user.id, id)
  if (!current || current.deletedAt) return fail('Task not found')
  if (patch.listId && !(await ownsList(user.id, patch.listId))) {
    return fail('That list no longer exists')
  }

  const values: Partial<typeof tasks.$inferInsert> = { ...patch }
  if (patch.dueDate === null) values.dueTime = null

  // Moving a date later counts as postponing — the basis for gentle nudges.
  const postponed =
    patch.dueDate !== undefined &&
    patch.dueDate !== null &&
    current.dueDate !== null &&
    patch.dueDate > current.dueDate

  await db
    .update(tasks)
    .set({
      ...values,
      ...(postponed ? { postponedCount: sql`${tasks.postponedCount} + 1` } : {}),
    })
    .where(and(eq(tasks.id, id), eq(tasks.userId, user.id)))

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

/** Soft delete — the row stays so Undo can bring it back. */
export async function deleteTask(id: string): Promise<ActionResult> {
  return setDeleted(id, true)
}

export async function restoreTask(id: string): Promise<ActionResult> {
  return setDeleted(id, false)
}

async function setDeleted(id: string, deleted: boolean): Promise<ActionResult> {
  const user = await requireUser()
  if (!idSchema.safeParse(id).success) return fail('Invalid request')

  const updated = await db
    .update(tasks)
    .set({ deletedAt: deleted ? new Date() : null })
    .where(and(eq(tasks.id, id), eq(tasks.userId, user.id)))
    .returning({ id: tasks.id })

  if (updated.length === 0) return fail('Task not found')

  refreshTaskViews()
  return ok(undefined)
}
