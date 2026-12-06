'use server'

import { and, eq, isNotNull, isNull, sql } from 'drizzle-orm'
import { revalidatePath } from 'next/cache'

import { requireUnlockedUser } from '@/features/privacy/server/lock'
import { fail, ok, type ActionResult } from '@/shared/lib/action-result'
import { db } from '@/server/db'
import { tasks } from '@/server/db/schema'

import {
  createTaskSchema,
  idSchema,
  setReminderSchema,
  setTaskCompletedSchema,
  updateTaskSchema,
  type CreateTaskInput,
  type TaskPatch,
} from '../lib/schemas'
import type { Reminder } from '../types'
import { findOwnedTask, ownsList } from './guards'
import { replaceReminder, syncRelativeReminders } from './reminders'

/** Every view that shows tasks shares the app layout, so one call refreshes them all. */
const refreshTaskViews = () => revalidatePath('/', 'layout')

const firstIssue = (error: { issues: { message: string }[] }, fallback: string) =>
  error.issues[0]?.message ?? fallback

export async function createTask(input: CreateTaskInput): Promise<ActionResult> {
  const user = await requireUnlockedUser()

  const parsed = createTaskSchema.safeParse(input)
  if (!parsed.success) return fail(firstIssue(parsed.error, 'Invalid task'))
  const { listId, dueDate, dueTime, reminder, ...values } = parsed.data

  if (listId && !(await ownsList(user.id, listId))) return fail('That list no longer exists')

  await db.transaction(async (tx) => {
    const inserted = await tx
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
      .returning({ id: tasks.id })

    // A retried create (same id) must not duplicate the reminder.
    if (inserted.length > 0 && reminder) {
      await replaceReminder(tx, user.id, values.id, reminder)
    }
  })

  refreshTaskViews()
  return ok(undefined)
}

export async function updateTask(input: { id: string; patch: TaskPatch }): Promise<ActionResult> {
  const user = await requireUnlockedUser()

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

  await db.transaction(async (tx) => {
    await tx
      .update(tasks)
      .set({
        ...values,
        ...(postponed ? { postponedCount: sql`${tasks.postponedCount} + 1` } : {}),
      })
      .where(and(eq(tasks.id, id), eq(tasks.userId, user.id)))

    if (patch.dueDate !== undefined || patch.dueTime !== undefined) {
      await syncRelativeReminders(tx, user.id, id)
    }
  })

  refreshTaskViews()
  return ok(undefined)
}

export async function setTaskCompleted(input: {
  id: string
  completed: boolean
}): Promise<ActionResult> {
  const user = await requireUnlockedUser()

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

export async function setReminder(input: {
  taskId: string
  reminder: Reminder | null
}): Promise<ActionResult> {
  const user = await requireUnlockedUser()

  const parsed = setReminderSchema.safeParse(input)
  if (!parsed.success) return fail(firstIssue(parsed.error, 'Invalid reminder'))
  const { taskId, reminder } = parsed.data

  const task = await findOwnedTask(user.id, taskId)
  if (!task || task.deletedAt) return fail('Task not found')
  if (reminder?.kind === 'before' && !task.dueDate) return fail('Set a date first')

  await db.transaction((tx) => replaceReminder(tx, user.id, taskId, reminder))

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
  const user = await requireUnlockedUser()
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

/** Gone for good: the task and its reminders (they cascade). */
export async function deleteTaskForever(id: string): Promise<ActionResult> {
  const user = await requireUnlockedUser()
  if (!idSchema.safeParse(id).success) return fail('Invalid request')

  // Only from Trash: a live task always goes through the soft delete first.
  const removed = await db
    .delete(tasks)
    .where(and(eq(tasks.id, id), eq(tasks.userId, user.id), isNotNull(tasks.deletedAt)))
    .returning({ id: tasks.id })
  if (removed.length === 0) return fail('Task not found')

  refreshTaskViews()
  return ok(undefined)
}

export async function emptyTrash(): Promise<ActionResult> {
  const user = await requireUnlockedUser()
  await db.delete(tasks).where(and(eq(tasks.userId, user.id), isNotNull(tasks.deletedAt)))
  refreshTaskViews()
  return ok(undefined)
}
