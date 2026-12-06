import { differenceInCalendarDays, format, isSameYear, parseISO } from 'date-fns'

import type { TimeFormat } from '@/features/preferences/lib/preferences'

import type { IsoDate, WallTime } from '../types'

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
