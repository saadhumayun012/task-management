import type { GroupMode, WallTime } from '@/features/tasks/types'

export const TIME_FORMATS = ['12h', '24h'] as const
export type TimeFormat = (typeof TIME_FORMATS)[number]

/** 1 = Monday, 0 = Sunday, 6 = Saturday — the three weeks people actually use. */
export const WEEK_STARTS = [1, 0, 6] as const
export type WeekStart = (typeof WEEK_STARTS)[number]

/** Account-wide choices: they follow the user to every device and to background jobs. */
export type Preferences = {
  weekStartsOn: WeekStart
  groupBy: GroupMode
  timeFormat: TimeFormat
  defaultListId: string | null
  /** Completed tasks go to Trash after this many days; null keeps them. */
  autoDeleteDays: number | null
  morningTime: WallTime
}

export const DEFAULT_PREFERENCES: Preferences = {
  weekStartsOn: 1,
  groupBy: 'day',
  timeFormat: '12h',
  defaultListId: null,
  autoDeleteDays: null,
  morningTime: '09:00',
}

/** Never, then roughly 1, 2 and 3 months. Any other number of days is "Custom". */
export const AUTO_DELETE_PRESETS = [null, 30, 60, 90] as const
export const AUTO_DELETE_MAX_DAYS = 3650
