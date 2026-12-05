'use server'

import { cookies } from 'next/headers'

import { requireUser } from '@/features/auth/server/session'
import { isValidTimeZone } from '@/shared/lib/dates'
import { db } from '@/server/db'
import { userSettings } from '@/server/db/schema'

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
