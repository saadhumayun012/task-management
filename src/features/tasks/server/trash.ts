import 'server-only'

import { and, desc, eq, isNotNull, lt, sql } from 'drizzle-orm'

import { db } from '@/server/db'
import { tasks, userSettings } from '@/server/db/schema'
import { startIntervalJob } from '@/server/jobs/interval-job'

/** Deleted tasks wait this long in Trash before they're gone for good. */
export const TRASH_RETENTION_DAYS = 30

export type TrashItem = {
  id: string
  title: string
  deletedAt: string
  list: { name: string; color: string } | null
}

export async function getTrash(userId: string): Promise<TrashItem[]> {
  const rows = await db.query.tasks.findMany({
    where: and(eq(tasks.userId, userId), isNotNull(tasks.deletedAt)),
    columns: { id: true, title: true, deletedAt: true },
    with: { list: { columns: { name: true, color: true } } },
    orderBy: desc(tasks.deletedAt),
    limit: 200,
  })
  return rows.map((row) => ({ ...row, deletedAt: row.deletedAt!.toISOString() }))
}

export async function getTrashCount(userId: string) {
  const [row] = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(tasks)
    .where(and(eq(tasks.userId, userId), isNotNull(tasks.deletedAt)))
  return row?.count ?? 0
}

/** Permanently remove what has sat in Trash past the retention period. */
async function purgeExpiredTrash() {
  await db
    .delete(tasks)
    .where(lt(tasks.deletedAt, sql`now() - make_interval(days => ${TRASH_RETENTION_DAYS})`))
}

/**
 * The "Delete completed tasks" setting: done tasks older than the user's
 * chosen number of days move to Trash (still restorable until it's purged).
 */
export async function trashOldCompletedTasks(userId?: string) {
  await db.execute(sql`
    update ${tasks} t
       set deleted_at = now()
      from ${userSettings} s
     where s.user_id = t.user_id
       and s.auto_delete_days is not null
       and t.deleted_at is null
       and t.completed_at < now() - make_interval(days => s.auto_delete_days)
       ${userId ? sql`and t.user_id = ${userId}` : sql``}
  `)
}

/** Hourly housekeeping: tidy completed tasks into Trash, then empty what has expired. */
export function startTrashPurge() {
  startIntervalJob('trash-housekeeping', 60 * 60 * 1000, async () => {
    await trashOldCompletedTasks()
    await purgeExpiredTrash()
  })
}
