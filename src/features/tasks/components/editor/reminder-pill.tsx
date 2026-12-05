'use client'

import { Bell, CalendarClock, Check, ChevronLeft } from 'lucide-react'
import { useId, useState } from 'react'

import { Calendar, Popover, PopoverItem } from '@/shared/ui'

import { describeReminder, reminderPresets, suggestReminderTime } from '../../lib/reminders'
import type { IsoDate, Reminder, WallTime } from '../../types'
import { Pill } from './pill'

type ReminderPillProps = {
  reminder: Reminder | null
  dueDate: IsoDate | null
  dueTime: WallTime | null
  today: IsoDate
  onChange: (reminder: Reminder | null) => void
}

export function ReminderPill({ reminder, dueDate, dueTime, today, onChange }: ReminderPillProps) {
  return (
    <Popover
      label="Reminder"
      trigger={(props) => (
        <Pill {...props} empty={!reminder}>
          <Bell aria-hidden />
          {reminder ? describeReminder(reminder, today, dueTime) : 'Remind'}
        </Pill>
      )}
    >
      {(close) => (
        <ReminderMenu
          reminder={reminder}
          dueDate={dueDate}
          dueTime={dueTime}
          today={today}
          onChange={(next) => {
            onChange(next)
            close()
          }}
        />
      )}
    </Popover>
  )
}

function ReminderMenu({ reminder, dueDate, dueTime, today, onChange }: ReminderPillProps) {
  // Without a due date there's nothing to be "before" — go straight to picking a time.
  const [picking, setPicking] = useState(!dueDate || reminder?.kind === 'at')

  if (picking) {
    return (
      <ReminderPicker
        initial={reminder?.kind === 'at' ? reminder : null}
        fallbackDate={dueDate ?? today}
        today={today}
        onBack={dueDate ? () => setPicking(false) : undefined}
        onPick={onChange}
        onRemove={reminder ? () => onChange(null) : undefined}
      />
    )
  }

  return (
    <div className="flex w-52 flex-col">
      {reminderPresets(dueTime).map((preset) => {
        const selected = reminder?.kind === 'before' && reminder.minutes === preset.minutes
        return (
          <PopoverItem
            key={preset.minutes}
            selected={selected}
            onSelect={() => onChange({ kind: 'before', minutes: preset.minutes })}
          >
            {preset.label}
            {selected ? <Check className="ml-auto size-4" aria-hidden /> : null}
          </PopoverItem>
        )
      })}
      <div className="my-1 h-px bg-line" />
      <PopoverItem onSelect={() => setPicking(true)}>
        <CalendarClock className="size-4 text-ink-muted" aria-hidden />
        Pick a time
      </PopoverItem>
      {reminder ? (
        <PopoverItem onSelect={() => onChange(null)}>
          <span className="text-ink-muted">Remove reminder</span>
        </PopoverItem>
      ) : null}
    </div>
  )
}

type ReminderPickerProps = {
  initial: { date: IsoDate; time: WallTime } | null
  fallbackDate: IsoDate
  today: IsoDate
  onBack?: () => void
  onPick: (reminder: Reminder) => void
  onRemove?: () => void
}

function ReminderPicker({
  initial,
  fallbackDate,
  today,
  onBack,
  onPick,
  onRemove,
}: ReminderPickerProps) {
  const timeId = useId()
  const startDate = initial?.date ?? (fallbackDate < today ? today : fallbackDate)
  const [date, setDate] = useState(startDate)
  const [time, setTime] = useState(initial?.time ?? suggestReminderTime(startDate, today))

  // Read once when the picker opens; it's only ever open for a moment.
  const [openedAt] = useState(Date.now)
  // Wall time in the browser's zone — the same zone the app syncs to the server.
  const inPast = new Date(`${date}T${time}`).getTime() <= openedAt

  return (
    <div className="flex flex-col gap-2 p-1">
      {onBack ? (
        <button
          type="button"
          onClick={onBack}
          className="flex h-7 cursor-pointer items-center gap-1 self-start rounded-md pr-2 text-[13px] text-ink-muted hover:text-ink [&_svg]:size-4"
        >
          <ChevronLeft aria-hidden />
          Presets
        </button>
      ) : null}

      <Calendar value={date} today={today} onChange={setDate} />

      <div className="h-px bg-line" />

      <div className="flex items-center gap-2 px-1">
        <label htmlFor={timeId} className="text-[13px] text-ink-muted">
          At
        </label>
        <input
          id={timeId}
          type="time"
          value={time}
          required
          onChange={(event) => setTime(event.target.value)}
          className="h-8 flex-1 rounded-lg border border-line bg-surface px-2 text-[13px] outline-none focus:border-ink"
        />
        <button
          type="button"
          disabled={!time || inPast}
          title={inPast ? 'That time has passed' : undefined}
          onClick={() => onPick({ kind: 'at', date, time })}
          className="h-8 cursor-pointer rounded-lg bg-ink px-3 text-[13px] font-medium text-ink-inverse transition-colors hover:bg-ink/85 disabled:cursor-not-allowed disabled:opacity-30"
        >
          Set
        </button>
      </div>

      {onRemove ? (
        <button
          type="button"
          onClick={onRemove}
          className="h-8 cursor-pointer rounded-lg text-[13px] text-ink-muted transition-colors hover:bg-hover hover:text-ink"
        >
          Remove reminder
        </button>
      ) : null}
    </div>
  )
}
