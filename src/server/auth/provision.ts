import 'server-only'

import { db } from '@/server/db'
import { lists, userSettings } from '@/server/db/schema'

/** Starter lists so the first screen is never an empty void. */
const STARTER_LISTS = [
  { name: 'Work', color: 'blue' },
  { name: 'Personal', color: 'purple' },
] as const

/** Runs once, right after an account is created. */
export async function provisionNewUser(userId: string) {
  await db.transaction(async (tx) => {
    await tx.insert(userSettings).values({ userId }).onConflictDoNothing()
    await tx
      .insert(lists)
      .values(STARTER_LISTS.map((list, index) => ({ ...list, userId, position: index + 1 })))
  })
}
