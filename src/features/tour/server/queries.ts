import 'server-only'

import { eq } from 'drizzle-orm'

import { db } from '@/server/db'
import { userSettings } from '@/server/db/schema'

/** Has this account already seen the welcome tour? */
export async function getTourSeen(userId: string) {
  const [row] = await db
    .select({ seen: userSettings.tourSeen })
    .from(userSettings)
    .where(eq(userSettings.userId, userId))
    .limit(1)
  return row?.seen ?? false
}
