'use client'

import type { IsoDate, ListSummary, TaskFields } from '../../types'
import { DatePill } from './date-pill'
import { ListPill } from './list-pill'
import { PriorityPill } from './priority-pill'

type PropertyPillsProps = {
  fields: Pick<TaskFields, 'dueDate' | 'dueTime' | 'listId' | 'priority'>
  lists: readonly ListSummary[]
  today: IsoDate
  onChange: (patch: Partial<TaskFields>) => void
}

/** The row of quiet chips under a task title. Shared by editor and composer. */
export function PropertyPills({ fields, lists, today, onChange }: PropertyPillsProps) {
  return (
    <div className="flex flex-wrap gap-2">
      <DatePill date={fields.dueDate} time={fields.dueTime} today={today} onChange={onChange} />
      <ListPill listId={fields.listId} lists={lists} onChange={(listId) => onChange({ listId })} />
      <PriorityPill priority={fields.priority} onChange={(priority) => onChange({ priority })} />
    </div>
  )
}
