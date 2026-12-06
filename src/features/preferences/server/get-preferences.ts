import 'server-only'

import { eq } from 'drizzle-orm'
import { cache } from 'react'

import { db } from '@/server/db'
import { userSettings } from '@/server/db/schema'
import { TASK_DETAILS, type TaskDetailKey } from '@/features/tasks/types'
import { toWallTime } from '@/shared/lib/dates'

import {
  DEFAULT_PREFERENCES,
  WEEK_STARTS,
  type Preferences,
  type WeekStart,
} from '../lib/preferences'

/** Read once per request, however many components ask. */
export const getPreferences = cache(async (userId: string): Promise<Preferences> => {
  const [row] = await db
    .select({
      weekStartsOn: userSettings.weekStartsOn,
      groupBy: userSettings.groupBy,
      defaultLayout: userSettings.defaultLayout,
      timeFormat: userSettings.timeFormat,
      defaultListId: userSettings.defaultListId,
      autoDeleteDays: userSettings.autoDeleteDays,
      trashRetentionDays: userSettings.trashRetentionDays,
      morningTime: userSettings.morningTime,
      hiddenTaskDetails: userSettings.hiddenTaskDetails,
    })
    .from(userSettings)
    .where(eq(userSettings.userId, userId))
    .limit(1)
  if (!row) return DEFAULT_PREFERENCES

  return {
    ...row,
    weekStartsOn: WEEK_STARTS.includes(row.weekStartsOn as WeekStart)
      ? (row.weekStartsOn as WeekStart)
      : DEFAULT_PREFERENCES.weekStartsOn,
    morningTime: toWallTime(row.morningTime) ?? DEFAULT_PREFERENCES.morningTime,
    hiddenTaskDetails: row.hiddenTaskDetails.filter((key): key is TaskDetailKey =>
      TASK_DETAILS.includes(key as TaskDetailKey),
    ),
  }
})
