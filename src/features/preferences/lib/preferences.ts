import type { GroupMode, TaskDetailKey, TaskLayout, WallTime } from '@/features/tasks/types'

export const TIME_FORMATS = ['12h', '24h'] as const
export type TimeFormat = (typeof TIME_FORMATS)[number]

/** 1 = Monday, 0 = Sunday, 6 = Saturday — the three weeks people actually use. */
export const WEEK_STARTS = [1, 0, 6] as const
export type WeekStart = (typeof WEEK_STARTS)[number]

/** Account-wide choices: they follow the user to every device and to background jobs. */
export type Preferences = {
  weekStartsOn: WeekStart
  groupBy: GroupMode
  defaultLayout: TaskLayout
  timeFormat: TimeFormat
  defaultListId: string | null
  /** Completed tasks go to Trash after this many days; null keeps them. */
  autoDeleteDays: number | null
  /** Days a deleted task waits in Trash before it's gone for good. */
  trashRetentionDays: number
  morningTime: WallTime
  /** Details left off task rows and cards. */
  hiddenTaskDetails: TaskDetailKey[]
}

export const DEFAULT_PREFERENCES: Preferences = {
  weekStartsOn: 1,
  groupBy: 'day',
  defaultLayout: 'list',
  timeFormat: '12h',
  defaultListId: null,
  autoDeleteDays: null,
  trashRetentionDays: 15,
  morningTime: '09:00',
  hiddenTaskDetails: [],
}

/** Never, then roughly 1, 2 and 3 months. Any other number of days is "Custom". */
export const AUTO_DELETE_PRESETS = [null, 30, 60, 90] as const
export const AUTO_DELETE_MAX_DAYS = 3650

/** How long Trash keeps things. Any other number of days is "Custom". */
export const TRASH_RETENTION_PRESETS = [7, 15, 30, 60] as const
export const TRASH_RETENTION_MAX_DAYS = 365
