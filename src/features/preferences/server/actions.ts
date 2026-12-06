'use server'

import { revalidatePath } from 'next/cache'
import { cookies } from 'next/headers'
import { z } from 'zod'

import { requireUser } from '@/features/auth/server/session'
import { requireUnlockedUser } from '@/features/privacy/server/lock'
import { ownsList } from '@/features/tasks/server/guards'
import { GROUP_MODES, TASK_DETAILS, TASK_LAYOUTS } from '@/features/tasks/types'
import { fail, ok, type ActionResult } from '@/shared/lib/action-result'
import { isValidTimeZone } from '@/shared/lib/dates'
import { db } from '@/server/db'
import { userSettings } from '@/server/db/schema'
import { purgeExpiredTrash, trashOldCompletedTasks } from '@/features/tasks/server/trash'

import {
  AUTO_DELETE_MAX_DAYS,
  TIME_FORMATS,
  TRASH_RETENTION_MAX_DAYS,
  WEEK_STARTS,
  type Preferences,
} from '../lib/preferences'
import { TIMEZONE_COOKIE } from '../lib/timezone'

const ONE_YEAR = 60 * 60 * 24 * 365

/**
 * Saves the device timezone: the cookie drives rendering, the settings row
 * lets background jobs (reminders) work in the user's local time.
 */
export async function syncTimeZone(timeZone: string) {
  if (!isValidTimeZone(timeZone)) return
  const user = await requireUser()

  ;(await cookies()).set(TIMEZONE_COOKIE, timeZone, {
    path: '/',
    maxAge: ONE_YEAR,
    sameSite: 'lax',
    httpOnly: true,
  })

  await db
    .insert(userSettings)
    .values({ userId: user.id, timezone: timeZone })
    .onConflictDoUpdate({ target: userSettings.userId, set: { timezone: timeZone } })
}

const preferencesPatch = z
  .object({
    weekStartsOn: z.union(WEEK_STARTS.map((day) => z.literal(day))),
    groupBy: z.enum(GROUP_MODES),
    defaultLayout: z.enum(TASK_LAYOUTS),
    timeFormat: z.enum(TIME_FORMATS),
    defaultListId: z.uuid().nullable(),
    autoDeleteDays: z.int().min(1).max(AUTO_DELETE_MAX_DAYS).nullable(),
    trashRetentionDays: z.int().min(1).max(TRASH_RETENTION_MAX_DAYS),
    morningTime: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, 'Invalid time'),
    hiddenTaskDetails: z.array(z.enum(TASK_DETAILS)).max(TASK_DETAILS.length),
  })
  .partial()
  .refine((patch) => Object.keys(patch).length > 0, 'Nothing to update')

/** Change any account-wide preference. Every view re-renders with it. */
export async function updatePreferences(patch: Partial<Preferences>): Promise<ActionResult> {
  const user = await requireUnlockedUser()

  const parsed = preferencesPatch.safeParse(patch)
  if (!parsed.success) return fail(parsed.error.issues[0]?.message ?? 'Invalid setting')
  const values = parsed.data

  if (values.defaultListId && !(await ownsList(user.id, values.defaultListId))) {
    return fail('That list no longer exists')
  }

  await db
    .insert(userSettings)
    .values({ userId: user.id, ...values })
    .onConflictDoUpdate({ target: userSettings.userId, set: values })
  // A shorter "delete completed tasks" period applies now, not at the next hourly run.
  if (values.autoDeleteDays) await trashOldCompletedTasks(user.id)
  // Same for a shorter Trash period: what's now past it goes at once.
  if (values.trashRetentionDays) await purgeExpiredTrash(user.id)

  revalidatePath('/', 'layout')
  return ok(undefined)
}
