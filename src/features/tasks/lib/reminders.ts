import type { TimeFormat } from '@/features/preferences/lib/preferences'

import type { IsoDate, Reminder, WallTime } from '../types'
import { formatRelativeDate, formatTime } from './format'

/** What reminder labels depend on: the user's morning time and clock format. */
export type ReminderContext = { morningTime: WallTime; timeFormat: TimeFormat }

export type ReminderPreset = { key: string; label: string; reminder: Reminder }

const pad = (n: number) => String(n).padStart(2, '0')
const localDate = (d: Date): IsoDate =>
  `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
const localTime = (d: Date): WallTime => `${pad(d.getHours())}:${pad(d.getMinutes())}`

/** Date and wall time of a moment in the browser's zone (the zone the app syncs). */
export function wallClock(moment: Date = new Date()) {
  return { date: localDate(moment), time: localTime(moment) }
}

export function reminderAt(moment: Date): Reminder {
  return { kind: 'at', ...wallClock(moment) }
}

const FROM_NOW = [
  { minutes: 10, label: 'In 10 min' },
  { minutes: 30, label: 'In 30 min' },
  { minutes: 60, label: 'In 1 hour' },
  { minutes: 180, label: 'In 3 hours' },
] as const

/**
 * Quick choices, counted from now: a reminder is about *when to be nudged*,
 * whatever the task's date. "At due time" joins them while that is still ahead.
 */
export function reminderPresets(
  due: { date: IsoDate | null; time: WallTime | null },
  context: ReminderContext,
  now: Date = new Date(),
): ReminderPreset[] {
  const presets: ReminderPreset[] = FROM_NOW.map(({ minutes, label }) => ({
    key: `in-${minutes}`,
    label,
    reminder: reminderAt(new Date(now.getTime() + minutes * 60_000)),
  }))

  const tomorrow = new Date(now)
  tomorrow.setDate(now.getDate() + 1)
  presets.push({
    key: 'tomorrow',
    label: `Tomorrow, ${formatTime(context.morningTime, context.timeFormat)}`,
    reminder: { kind: 'at', date: localDate(tomorrow), time: context.morningTime },
  })

  if (
    due.date &&
    due.time &&
    new Date(`${due.date}T${due.time}`).getTime() > now.getTime() + 60_000
  ) {
    presets.unshift({ key: 'due', label: 'At due time', reminder: { kind: 'before', minutes: 0 } })
  }
  return presets
}

/** Reminders made before presets were counted from now. */
function describeOffset(minutes: number) {
  if (minutes === 0) return 'At due time'
  if (minutes % 1440 === 0) return `${minutes / 1440} day${minutes === 1440 ? '' : 's'} before`
  if (minutes % 60 === 0) return `${minutes / 60} hour${minutes === 60 ? '' : 's'} before`
  return `${minutes} min before`
}

/** The short pill label: "Today, 4:30 PM", "At due time". */
export function describeReminder(reminder: Reminder, today: IsoDate, context: ReminderContext) {
  if (reminder.kind === 'at') {
    return `${formatRelativeDate(reminder.date, today)}, ${formatTime(reminder.time, context.timeFormat)}`
  }
  return describeOffset(reminder.minutes)
}

/** Same moment, ignoring how it was made — to tick the matching preset. */
export function sameReminder(a: Reminder | null, b: Reminder) {
  if (!a || a.kind !== b.kind) return false
  return a.kind === 'at' && b.kind === 'at'
    ? a.date === b.date && a.time === b.time
    : a.kind === 'before' && b.kind === 'before' && a.minutes === b.minutes
}

/** A sensible starting time for "pick a time": the next whole hour today, the morning otherwise. */
export function suggestReminderTime(
  date: IsoDate,
  today: IsoDate,
  morningTime: WallTime,
  now: Date = new Date(),
) {
  if (date !== today) return morningTime
  const hour = Math.min(now.getHours() + 1, 23)
  return `${pad(hour)}:00`
}
