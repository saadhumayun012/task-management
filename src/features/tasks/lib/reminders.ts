import type { IsoDate, Reminder, WallTime } from '../types'
import { formatRelativeDate, formatTime } from './format'

/** A task with a date but no time is anchored here for reminders. */
export const ALL_DAY_REMINDER_TIME: WallTime = '09:00'

type Preset = { minutes: number; label: string }

const TIMED_PRESETS: readonly Preset[] = [
  { minutes: 0, label: 'At due time' },
  { minutes: 10, label: '10 min before' },
  { minutes: 30, label: '30 min before' },
  { minutes: 60, label: '1 hour before' },
  { minutes: 1440, label: '1 day before' },
]

const ALL_DAY_PRESETS: readonly Preset[] = [
  { minutes: 0, label: 'On the day, 9 AM' },
  { minutes: 1440, label: 'Day before, 9 AM' },
]

/** The relative options that make sense for this task's due date/time. */
export function reminderPresets(dueTime: WallTime | null): readonly Preset[] {
  return dueTime ? TIMED_PRESETS : ALL_DAY_PRESETS
}

function describeOffset(minutes: number, dueTime: WallTime | null) {
  const preset = reminderPresets(dueTime).find((p) => p.minutes === minutes)
  if (preset) return preset.label
  if (minutes % 1440 === 0) return `${minutes / 1440} days before`
  if (minutes % 60 === 0) return `${minutes / 60} hours before`
  return `${minutes} min before`
}

/** The short pill label: "30 min before", "Tomorrow, 9 AM". */
export function describeReminder(reminder: Reminder, today: IsoDate, dueTime: WallTime | null) {
  return reminder.kind === 'before'
    ? describeOffset(reminder.minutes, dueTime)
    : `${formatRelativeDate(reminder.date, today)}, ${formatTime(reminder.time)}`
}

/** A sensible starting time for "pick a time": the next whole hour, or 9 AM on other days. */
export function suggestReminderTime(date: IsoDate, today: IsoDate, now: Date = new Date()) {
  if (date !== today) return ALL_DAY_REMINDER_TIME
  const hour = Math.min(now.getHours() + 1, 23)
  return `${String(hour).padStart(2, '0')}:00`
}
