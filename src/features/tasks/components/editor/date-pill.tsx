'use client'

import { CalendarDays, X } from 'lucide-react'
import { useId } from 'react'

import { usePreferences } from '@/features/preferences/components/preferences-provider'
import { shiftIsoDate } from '@/shared/lib/dates'
import { Calendar, Popover } from '@/shared/ui'

import { formatRelativeDate, formatTime } from '../../lib/format'
import { startOfNextWeek } from '../../lib/grouping'
import type { IsoDate, WallTime } from '../../types'
import { Pill } from './pill'

type DatePillProps = {
  date: IsoDate | null
  time: WallTime | null
  today: IsoDate
  onChange: (value: { dueDate: IsoDate | null; dueTime: WallTime | null }) => void
}

export function DatePill({ date, time, today, onChange }: DatePillProps) {
  const timeId = useId()
  const { timeFormat, weekStartsOn } = usePreferences()
  const overdue = date !== null && date < today
  const label = date
    ? [formatRelativeDate(date, today), time && formatTime(time, timeFormat)]
        .filter(Boolean)
        .join(', ')
    : 'Date'

  const quick = [
    { label: 'Today', value: today },
    { label: 'Tomorrow', value: shiftIsoDate(today, 1) },
    { label: 'Next week', value: startOfNextWeek(today, weekStartsOn) },
  ]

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
          <div className="flex gap-1">
            {quick.map((option) => (
              <button
                key={option.label}
                type="button"
                onClick={() => {
                  onChange({ dueDate: option.value, dueTime: time })
                  close()
                }}
                className="h-8 flex-1 cursor-pointer rounded-lg text-[13px] transition-colors hover:bg-hover aria-pressed:bg-sunken aria-pressed:font-medium"
                aria-pressed={date === option.value}
              >
                {option.label}
              </button>
            ))}
          </div>

          <div className="h-px bg-line" />

          <Calendar
            weekStartsOn={weekStartsOn}
            value={date}
            today={today}
            onChange={(value) => onChange({ dueDate: value, dueTime: time })}
          />

          <div className="h-px bg-line" />

          <div className="flex items-center gap-2 px-1">
            <label htmlFor={timeId} className="text-[13px] text-ink-muted">
              Time
            </label>
            <input
              id={timeId}
              type="time"
              value={time ?? ''}
              disabled={!date}
              onChange={(event) => onChange({ dueDate: date, dueTime: event.target.value || null })}
              className="h-8 flex-1 rounded-lg border border-line bg-surface px-2 text-[13px] outline-none focus:border-ink disabled:opacity-40"
            />
            {date ? (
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
            ) : null}
          </div>
        </div>
      )}
    </Popover>
  )
}
