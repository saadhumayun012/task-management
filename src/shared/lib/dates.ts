import { addDays, format, parseISO } from 'date-fns'

/** Today's calendar date (`YYYY-MM-DD`) in the given IANA timezone. */
export function todayIn(timeZone: string, now: Date = new Date()): string {
  // en-CA formats as YYYY-MM-DD.
  return new Intl.DateTimeFormat('en-CA', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(now)
}

export function isValidTimeZone(value: string | undefined): value is string {
  if (!value) return false
  try {
    new Intl.DateTimeFormat('en-US', { timeZone: value })
    return true
  } catch {
    return false
  }
}

/** Shift an ISO date by whole days, staying in calendar space (no timezone drift). */
export function shiftIsoDate(isoDate: string, days: number): string {
  return format(addDays(parseISO(isoDate), days), 'yyyy-MM-dd')
}

/** `14:05` → `14:05`; `09:00:00` → `09:00`. */
export function toWallTime(value: string | null): string | null {
  return value ? value.slice(0, 5) : null
}
