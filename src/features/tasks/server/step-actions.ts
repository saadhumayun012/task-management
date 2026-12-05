'use server'

import { and, eq, exists, max } from 'drizzle-orm'
import { revalidatePath } from 'next/cache'

import { requireUser } from '@/features/auth/server/session'
import { fail, ok, type ActionResult } from '@/shared/lib/action-result'
import { db } from '@/server/db'
import { taskSteps, tasks } from '@/server/db/schema'

import { addStepSchema, idSchema, updateStepSchema } from '../lib/schemas'
import { findOwnedTask } from './guards'

const refreshTaskViews = () => revalidatePath('/', 'layout')

/** A step belongs to the user through its task. */
const stepOwnedBy = (userId: string) =>
  exists(
    db
      .select({ id: tasks.id })
      .from(tasks)
      .where(and(eq(tasks.id, taskSteps.taskId), eq(tasks.userId, userId))),
  )

export async function addStep(input: {
  id: string
  taskId: string
  title: string
}): Promise<ActionResult> {
  const user = await requireUser()

  const parsed = addStepSchema.safeParse(input)
  if (!parsed.success) return fail('Invalid step')
  const { id, taskId, title } = parsed.data

  const task = await findOwnedTask(user.id, taskId)
  if (!task || task.deletedAt) return fail('Task not found')

  // Append after the last step.
  const [last] = await db
    .select({ position: max(taskSteps.position) })
    .from(taskSteps)
    .where(eq(taskSteps.taskId, taskId))

  await db
    .insert(taskSteps)
    .values({ id, taskId, title, position: (last?.position ?? 0) + 1 })
    .onConflictDoNothing()

  refreshTaskViews()
  return ok(undefined)
}

export async function updateStep(input: {
  id: string
  patch: { title?: string; done?: boolean }
}): Promise<ActionResult> {
  const user = await requireUser()

  const parsed = updateStepSchema.safeParse(input)
  if (!parsed.success) return fail('Invalid step')
  const { id, patch } = parsed.data

  const updated = await db
    .update(taskSteps)
    .set(patch)
    .where(and(eq(taskSteps.id, id), stepOwnedBy(user.id)))
    .returning({ id: taskSteps.id })

  if (updated.length === 0) return fail('Step not found')

  refreshTaskViews()
  return ok(undefined)
}

export async function deleteStep(id: string): Promise<ActionResult> {
  const user = await requireUser()
  if (!idSchema.safeParse(id).success) return fail('Invalid request')

  await db.delete(taskSteps).where(and(eq(taskSteps.id, id), stepOwnedBy(user.id)))

  refreshTaskViews()
  return ok(undefined)
}
