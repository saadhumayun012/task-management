'use client'

import { Bell, CalendarClock, Check, ChevronLeft } from 'lucide-react'
import { useState } from 'react'

import { usePreferences } from '@/features/preferences/components/preferences-provider'
import { Calendar, Popover, PopoverItem, TimePicker } from '@/shared/ui'

import {
  describeReminder,
  reminderPresets,
  sameReminder,
  suggestReminderTime,
} from '../../lib/reminders'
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
  const preferences = usePreferences()
  return (
    <Popover
      label="Reminder"
      trigger={(props) => (
        <Pill {...props} empty={!reminder}>
          <Bell aria-hidden />
          {reminder ? describeReminder(reminder, today, preferences) : 'Remind'}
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
  const preferences = usePreferences()
  const [picking, setPicking] = useState(false)
  // Counted from the moment the menu opens; it's only open for a moment.
  const [presets] = useState(() => reminderPresets({ date: dueDate, time: dueTime }, preferences))

  if (picking) {
    return (
      <ReminderPicker
        initial={reminder?.kind === 'at' ? reminder : null}
        fallbackDate={dueDate ?? today}
        today={today}
        onBack={() => setPicking(false)}
        onPick={onChange}
        onRemove={reminder ? () => onChange(null) : undefined}
      />
    )
  }

  return (
    <div className="flex w-52 flex-col">
      <PopoverItem onSelect={() => setPicking(true)}>
        <CalendarClock className="size-4 text-ink-muted" aria-hidden />
        Pick a time
      </PopoverItem>
      <div className="my-1 h-px bg-line" />
      {presets.map((preset) => {
        const selected = sameReminder(reminder, preset.reminder)
        return (
          <PopoverItem
            key={preset.key}
            selected={selected}
            onSelect={() => onChange(preset.reminder)}
          >
            {preset.label}
            {selected ? <Check className="ml-auto size-4" aria-hidden /> : null}
          </PopoverItem>
        )
      })}
      {reminder ? <div className="my-1 h-px bg-line" /> : null}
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
  onBack: () => void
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
  const { morningTime, weekStartsOn, timeFormat } = usePreferences()
  const startDate = initial?.date ?? (fallbackDate < today ? today : fallbackDate)
  const [date, setDate] = useState(startDate)
  const [time, setTime] = useState(
    initial?.time ?? suggestReminderTime(startDate, today, morningTime),
  )

  // Read once when the picker opens; it's only ever open for a moment.
  const [openedAt] = useState(Date.now)
  // Wall time in the browser's zone — the same zone the app syncs to the server.
  const inPast = new Date(`${date}T${time}`).getTime() <= openedAt

  return (
    <div className="flex flex-col gap-2 p-1">
      <button
        type="button"
        onClick={onBack}
        className="flex h-7 cursor-pointer items-center gap-1 self-start rounded-md pr-2 text-[13px] text-ink-muted hover:text-ink [&_svg]:size-4"
      >
        <ChevronLeft aria-hidden />
        Back
      </button>

      <TimePicker value={time} onChange={setTime} hour12={timeFormat === '12h'} label="At">
        <span className="text-[13px] text-ink-muted">At</span>
      </TimePicker>

      <div className="h-px bg-line" />

      <Calendar value={date} today={today} onChange={setDate} weekStartsOn={weekStartsOn} />

      <button
        type="button"
        disabled={!time || inPast}
        onClick={() => onPick({ kind: 'at', date, time })}
        className="h-9 cursor-pointer rounded-lg bg-ink text-[13px] font-medium text-ink-inverse transition-colors hover:bg-ink/85 disabled:cursor-not-allowed disabled:opacity-30"
      >
        {inPast ? 'That time has passed' : 'Set'}
      </button>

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
