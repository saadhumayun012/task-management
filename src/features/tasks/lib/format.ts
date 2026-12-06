import { differenceInCalendarDays, format, isSameYear, parseISO } from 'date-fns'

import type { TimeFormat } from '@/features/preferences/lib/preferences'

import type { IsoDate, TaskItem, WallTime } from '../types'

/** `15:30` → "3:30 PM" (12h) or "15:30" (24h). Whole hours drop the minutes in 12h: "3 PM". */
export function formatTime(time: WallTime, timeFormat: TimeFormat = '12h') {
  if (timeFormat === '24h') return time.slice(0, 5)
  const [h, m] = time.split(':').map(Number) as [number, number]
  const suffix = h < 12 ? 'AM' : 'PM'
  const hour = h % 12 || 12
  return m === 0 ? `${hour} ${suffix}` : `${hour}:${String(m).padStart(2, '0')} ${suffix}`
}

export function formatRelativeDate(date: IsoDate, today: IsoDate) {
  const target = parseISO(date)
  const base = parseISO(today)
  const diff = differenceInCalendarDays(target, base)
  if (diff === 0) return 'Today'
  if (diff === 1) return 'Tomorrow'
  if (diff === -1) return 'Yesterday'
  if (diff > 1 && diff < 7) return format(target, 'EEE')
  return format(target, isSameYear(target, base) ? 'd MMM' : 'd MMM yyyy')
}

/**
 * The one quiet line under a task title — only what helps decide what to
 * do next. `withDate` is off where the section header already says the day.
 */
export function taskMetaParts(
  task: TaskItem,
  today: IsoDate,
  withDate: boolean,
  timeFormat: TimeFormat = '12h',
): string[] {
  const parts: string[] = []
  if (task.list) parts.push(task.list.name)
  if (task.dueDate && withDate) parts.push(formatRelativeDate(task.dueDate, today))
  if (task.dueTime) parts.push(formatTime(task.dueTime, timeFormat))
  if (task.stepsTotal > 0) parts.push(`${task.stepsDone}/${task.stepsTotal}`)
  if (task.recurrence) parts.push('Repeats')
  return parts
}
