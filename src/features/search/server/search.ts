import 'server-only'

import { and, asc, eq, sql, type SQL } from 'drizzle-orm'

import { db } from '@/server/db'
import { lists, tasks } from '@/server/db/schema'
import { toWallTime } from '@/shared/lib/dates'

import type { SearchResult } from '../types'

export const SEARCH_LIMIT = 50
export const MAX_SEARCH_WORDS = 8

/** "Client  Deck" → ["client", "deck"]: every word must be in the title. */
export function searchWords(query: string) {
  return [...new Set(query.toLowerCase().split(/\s+/).filter(Boolean))]
    .slice(0, MAX_SEARCH_WORDS)
    .map((word) => word.slice(0, 64))
}

const escapeLike = (value: string) => value.replace(/[\\%_]/g, (char) => `\\${char}`)

/**
 * Titles containing every word, any case. One query on the title trigram
 * index; titles starting with the first word come first.
 */
export async function searchTasks(
  userId: string,
  timeZone: string,
  words: string[],
): Promise<SearchResult[]> {
  if (words.length === 0) return []
  const matches: SQL[] = words.map((word) => sql`${tasks.title} ilike ${`%${escapeLike(word)}%`}`)

  const rows = await db
    .select({
      id: tasks.id,
      title: tasks.title,
      priority: tasks.priority,
      dueDate: tasks.dueDate,
      dueTime: tasks.dueTime,
      completedAt: tasks.completedAt,
      deletedAt: tasks.deletedAt,
      // Local wall time, so it reads the same on the server and in the browser.
      remindAt: sql<string | null>`(
        select to_char(min(r.remind_at) at time zone ${timeZone}, 'YYYY-MM-DD"T"HH24:MI')
        from reminder r
        where r.task_id = ${tasks.id} and r.remind_at > now() and r.dismissed_at is null
      )`,
      list: { id: lists.id, name: lists.name, color: lists.color },
    })
    .from(tasks)
    .leftJoin(lists, eq(lists.id, tasks.listId))
    .where(and(eq(tasks.userId, userId), ...matches))
    .orderBy(
      sql`${tasks.title} ilike ${`${escapeLike(words[0]!)}%`} desc`,
      sql`${tasks.dueDate} asc nulls last`,
      asc(tasks.createdAt),
    )
    .limit(SEARCH_LIMIT)

  return rows.map(({ completedAt, deletedAt, dueTime, remindAt, list, ...row }) => ({
    ...row,
    dueTime: toWallTime(dueTime),
    status: deletedAt ? 'trash' : completedAt ? 'done' : 'open',
    remindAt: remindAt ? { date: remindAt.slice(0, 10), time: remindAt.slice(11, 16) } : null,
    list: list?.id ? list : null,
  }))
}
