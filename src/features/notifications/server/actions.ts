'use server'

import { sql } from 'drizzle-orm'
import { revalidatePath } from 'next/cache'
import { headers } from 'next/headers'
import { z } from 'zod'

import { requireUser } from '@/features/auth/server/session'
import { fail, ok, type ActionResult } from '@/shared/lib/action-result'
import { db } from '@/server/db'
import { pushSubscriptions } from '@/server/db/schema'
import { userTimeZone } from '@/server/db/sql'

import { SNOOZE_KEYS, type SnoozeKey } from '../lib/snooze'

const refresh = () => revalidatePath('/', 'layout')

const snoozeUntil = (userId: string, key: SnoozeKey) => {
  switch (key) {
    case '10m':
      return sql`now() + interval '10 minutes'`
    case '1h':
      return sql`now() + interval '1 hour'`
    case 'tomorrow':
      return sql`(((now() at time zone ${userTimeZone(userId)})::date + 1) + time '09:00') at time zone ${userTimeZone(userId)}`
  }
}

/** Every reminder write is scoped through its task to the signed-in user. */
const ownedBy = (userId: string) =>
  sql`r.task_id in (select id from task where user_id = ${userId})`

export async function dismissNotification(id: string): Promise<ActionResult> {
  const user = await requireUser()
  if (!z.uuid().safeParse(id).success) return fail('Invalid request')

  await db.execute(sql`
    update reminder r set dismissed_at = now(), updated_at = now()
    where r.id = ${id} and ${ownedBy(user.id)}`)

  refresh()
  return ok(undefined)
}

export async function dismissAllNotifications(): Promise<ActionResult> {
  const user = await requireUser()

  await db.execute(sql`
    update reminder r set dismissed_at = now(), updated_at = now()
    where r.remind_at <= now() and r.dismissed_at is null and ${ownedBy(user.id)}`)

  refresh()
  return ok(undefined)
}

const snoozeSchema = z.object({ id: z.uuid(), until: z.enum(SNOOZE_KEYS) })

/** Push the reminder later. It becomes a fixed time, detached from the due date. */
export async function snoozeNotification(input: {
  id: string
  until: SnoozeKey
}): Promise<ActionResult> {
  const user = await requireUser()
  const parsed = snoozeSchema.safeParse(input)
  if (!parsed.success) return fail('Invalid request')

  await db.execute(sql`
    update reminder r
    set remind_at = ${snoozeUntil(user.id, parsed.data.until)},
        offset_minutes = null, sent_at = null, dismissed_at = null, updated_at = now()
    where r.id = ${parsed.data.id} and ${ownedBy(user.id)}`)

  refresh()
  return ok(undefined)
}

const subscriptionSchema = z.object({
  endpoint: z.url().startsWith('https://'),
  keys: z.object({ p256dh: z.string().min(1), auth: z.string().min(1) }),
})

export type PushSubscriptionInput = z.input<typeof subscriptionSchema>

export async function savePushSubscription(input: PushSubscriptionInput): Promise<ActionResult> {
  const user = await requireUser()
  const parsed = subscriptionSchema.safeParse(input)
  if (!parsed.success) return fail('Invalid subscription')
  const { endpoint, keys } = parsed.data
  const userAgent = (await headers()).get('user-agent')?.slice(0, 300) ?? null

  await db
    .insert(pushSubscriptions)
    .values({ userId: user.id, endpoint, p256dh: keys.p256dh, auth: keys.auth, userAgent })
    .onConflictDoUpdate({
      target: pushSubscriptions.endpoint,
      set: { userId: user.id, p256dh: keys.p256dh, auth: keys.auth, userAgent },
    })

  return ok(undefined)
}

export async function removePushSubscription(endpoint: string): Promise<ActionResult> {
  const user = await requireUser()
  await db.execute(sql`
    delete from push_subscription where endpoint = ${endpoint} and user_id = ${user.id}`)
  return ok(undefined)
}
