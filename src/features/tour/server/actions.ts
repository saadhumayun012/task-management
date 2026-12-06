'use server'

import { requireUser } from '@/features/auth/server/session'
import { db } from '@/server/db'
import { userSettings } from '@/server/db/schema'

/** The tour was finished or closed: don't show it on its own again. */
export async function finishTour() {
  const user = await requireUser()
  await db
    .insert(userSettings)
    .values({ userId: user.id, tourSeen: true })
    .onConflictDoUpdate({ target: userSettings.userId, set: { tourSeen: true } })
}
