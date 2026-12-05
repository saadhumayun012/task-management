'use client'

import {
  addDays,
  addMonths,
  format,
  isSameMonth,
  parseISO,
  startOfMonth,
  startOfWeek,
} from 'date-fns'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { useState, type ReactNode } from 'react'

import { cn } from '@/shared/lib/cn'

type Day = 0 | 1 | 2 | 3 | 4 | 5 | 6

type CalendarProps = {
  /** Selected ISO date, or null. */
  value: string | null
  today: string
  onChange: (isoDate: string) => void
  weekStartsOn?: Day
}

const toIso = (date: Date) => format(date, 'yyyy-MM-dd')

/** A compact month grid. Always six rows, so it never jumps in height. */
export function Calendar({ value, today, onChange, weekStartsOn = 1 }: CalendarProps) {
  const [month, setMonth] = useState(() => startOfMonth(parseISO(value ?? today)))

  const gridStart = startOfWeek(month, { weekStartsOn })
  const days = Array.from({ length: 42 }, (_, i) => addDays(gridStart, i))
  const weekdays = days.slice(0, 7).map((d) => format(d, 'EEEEE'))

  return (
    <div className="w-[252px] select-none">
      <div className="flex items-center justify-between pb-2 pl-2">
        <span className="text-sm font-medium" aria-live="polite">
          {format(month, 'MMMM yyyy')}
        </span>
        <div className="flex">
          <MonthButton label="Previous month" onClick={() => setMonth((m) => addMonths(m, -1))}>
            <ChevronLeft aria-hidden />
          </MonthButton>
          <MonthButton label="Next month" onClick={() => setMonth((m) => addMonths(m, 1))}>
            <ChevronRight aria-hidden />
          </MonthButton>
        </div>
      </div>

      <div role="grid" aria-label={format(month, 'MMMM yyyy')} className="grid grid-cols-7">
        {weekdays.map((d, i) => (
          <span
            key={i}
            role="columnheader"
            className="flex h-7 items-center justify-center text-[11px] text-ink-subtle"
          >
            {d}
          </span>
        ))}
        {days.map((day) => {
          const iso = toIso(day)
          const selected = iso === value
          const isToday = iso === today
          const past = iso < today
          return (
            <button
              key={iso}
              type="button"
              role="gridcell"
              aria-selected={selected}
              aria-label={format(day, 'EEEE d MMMM yyyy')}
              onClick={() => onChange(iso)}
              className={cn(
                'relative flex size-9 cursor-pointer items-center justify-center rounded-full text-[13px] transition-colors',
                selected ? 'bg-ink font-medium text-ink-inverse' : 'hover:bg-hover',
                !selected && !isSameMonth(day, month) && 'text-ink-subtle/60',
                !selected && past && isSameMonth(day, month) && 'text-ink-subtle',
                !selected && isToday && 'font-semibold',
              )}
            >
              {format(day, 'd')}
              {isToday && !selected ? (
                <span aria-hidden className="absolute bottom-1 size-1 rounded-full bg-ink" />
              ) : null}
            </button>
          )
        })}
      </div>
    </div>
  )
}

function MonthButton({
  label,
  onClick,
  children,
}: {
  label: string
  onClick: () => void
  children: ReactNode
}) {
  return (
    <button
      type="button"
      aria-label={label}
      onClick={onClick}
      className="flex size-8 cursor-pointer items-center justify-center rounded-full text-ink-muted transition-colors hover:bg-hover hover:text-ink [&_svg]:size-4"
    >
      {children}
    </button>
  )
}
