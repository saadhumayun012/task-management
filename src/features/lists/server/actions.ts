'use server'

import { and, eq, sql } from 'drizzle-orm'
import { revalidatePath } from 'next/cache'
import { z } from 'zod'

import { requireUnlockedUser } from '@/features/privacy/server/lock'
import { fail, ok, type ActionResult } from '@/shared/lib/action-result'
import { db } from '@/server/db'
import { lists } from '@/server/db/schema'

import {
  createListSchema,
  updateListSchema,
  type CreateListInput,
  type UpdateListInput,
} from '../lib/schemas'
import { listNameTaken } from './queries'

const refresh = () => revalidatePath('/', 'layout')
const firstIssue = (error: { issues: { message: string }[] }) =>
  error.issues[0]?.message ?? 'Invalid list'

export async function createList(input: CreateListInput): Promise<ActionResult> {
  const user = await requireUnlockedUser()
  const parsed = createListSchema.safeParse(input)
  if (!parsed.success) return fail(firstIssue(parsed.error))
  const { id, name, color } = parsed.data

  if (await listNameTaken(user.id, name)) return fail(`You already have “${name}”`)

  await db
    .insert(lists)
    .values({
      id,
      name,
      color,
      userId: user.id,
      // New lists go last.
      position: sql`coalesce((select max(position) from list where user_id = ${user.id}), 0) + 1`,
    })
    .onConflictDoNothing()

  refresh()
  return ok(undefined)
}

export async function updateList(input: UpdateListInput): Promise<ActionResult> {
  const user = await requireUnlockedUser()
  const parsed = updateListSchema.safeParse(input)
  if (!parsed.success) return fail(firstIssue(parsed.error))
  const { id, patch } = parsed.data

  if (patch.name && (await listNameTaken(user.id, patch.name, id))) {
    return fail(`You already have “${patch.name}”`)
  }

  const updated = await db
    .update(lists)
    .set(patch)
    .where(and(eq(lists.id, id), eq(lists.userId, user.id)))
    .returning({ id: lists.id })
  if (updated.length === 0) return fail('List not found')

  refresh()
  return ok(undefined)
}

/** Its tasks aren't lost: they move to the Inbox (the foreign key sets them to null). */
export async function deleteList(id: string): Promise<ActionResult> {
  const user = await requireUnlockedUser()
  if (!z.uuid().safeParse(id).success) return fail('Invalid request')

  const deleted = await db
    .delete(lists)
    .where(and(eq(lists.id, id), eq(lists.userId, user.id)))
    .returning({ id: lists.id })
  if (deleted.length === 0) return fail('List not found')

  refresh()
  return ok(undefined)
}
