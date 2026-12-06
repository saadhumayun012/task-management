'use client'

import { CalendarDays, X } from 'lucide-react'

import { usePreferences } from '@/features/preferences/components/preferences-provider'
import { Calendar, Popover, TimePicker } from '@/shared/ui'

import { formatRelativeDate, formatTime } from '../../lib/format'
import type { IsoDate, WallTime } from '../../types'
import { Pill } from './pill'

type DatePillProps = {
  date: IsoDate | null
  time: WallTime | null
  today: IsoDate
  onChange: (value: { dueDate: IsoDate | null; dueTime: WallTime | null }) => void
}

export function DatePill({ date, time, today, onChange }: DatePillProps) {
  const { timeFormat, weekStartsOn } = usePreferences()
  const overdue = date !== null && date < today
  const label = date
    ? [formatRelativeDate(date, today), time && formatTime(time, timeFormat)]
        .filter(Boolean)
        .join(', ')
    : 'Date'

  return (
    <Popover
      label="Due date"
      trigger={(props) => (
        <Pill {...props} empty={!date} tone={overdue ? 'danger' : 'default'}>
          <CalendarDays aria-hidden />
          {label}
        </Pill>
      )}
    >
      {(close) => (
        <div className="flex flex-col gap-2 p-1">
          <TimePicker
            value={time}
            // A time on its own means today.
            onChange={(value) => onChange({ dueDate: date ?? today, dueTime: value })}
            hour12={timeFormat === '12h'}
            label="Time"
          >
            <span className="text-[13px] text-ink-muted">Time</span>
          </TimePicker>

          <div className="h-px bg-line" />

          <Calendar
            weekStartsOn={weekStartsOn}
            value={date}
            today={today}
            onChange={(value) => onChange({ dueDate: value, dueTime: time })}
          />

          {date ? (
            <div className="flex justify-end gap-1 px-1">
              {time ? (
                <button
                  type="button"
                  onClick={() => onChange({ dueDate: date, dueTime: null })}
                  className="flex h-8 cursor-pointer items-center rounded-lg px-2 text-[13px] text-ink-muted transition-colors hover:bg-hover hover:text-ink"
                >
                  All day
                </button>
              ) : null}
              <button
                type="button"
                onClick={() => {
                  onChange({ dueDate: null, dueTime: null })
                  close()
                }}
                className="flex h-8 cursor-pointer items-center gap-1 rounded-lg px-2 text-[13px] text-ink-muted transition-colors hover:bg-hover hover:text-ink"
              >
                <X className="size-3.5" aria-hidden />
                Clear
              </button>
            </div>
          ) : null}
        </div>
      )}
    </Popover>
  )
}
