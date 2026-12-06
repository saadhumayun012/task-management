'use client'

import type { IsoDate, ListSummary, Reminder, TaskFields } from '../../types'
import { DatePill } from './date-pill'
import { ListPill } from './list-pill'
import { PriorityPill } from './priority-pill'
import { ReminderPill } from './reminder-pill'

type PropertyPillsProps = {
  fields: Pick<TaskFields, 'dueDate' | 'dueTime' | 'listId' | 'priority'>
  lists: readonly ListSummary[]
  today: IsoDate
  onChange: (patch: Partial<TaskFields>) => void
  reminder: Reminder | null
  onReminderChange: (reminder: Reminder | null) => void
}

/** The row of quiet chips under a task title — reminder first. Shared by editor and composer. */
export function PropertyPills({
  fields,
  lists,
  today,
  onChange,
  reminder,
  onReminderChange,
}: PropertyPillsProps) {
  return (
    <div className="flex flex-wrap gap-2">
      <ReminderPill
        reminder={reminder}
        dueDate={fields.dueDate}
        dueTime={fields.dueTime}
        today={today}
        onChange={onReminderChange}
      />
      <ListPill listId={fields.listId} lists={lists} onChange={(listId) => onChange({ listId })} />
      <PriorityPill priority={fields.priority} onChange={(priority) => onChange({ priority })} />
      <DatePill date={fields.dueDate} time={fields.dueTime} today={today} onChange={onChange} />
    </div>
  )
}
