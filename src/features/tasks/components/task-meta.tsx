'use client'

import { Bell, Repeat } from 'lucide-react'
import type { ReactNode } from 'react'

import { usePreferences } from '@/features/preferences/components/preferences-provider'
import { cn } from '@/shared/lib/cn'

import { formatRelativeDate, formatTime } from '../lib/format'
import type { IsoDate, Priority, TaskItem } from '../types'

const PRIORITY_LABEL: Record<Exclude<Priority, 'none'>, string> = {
  high: 'High',
  medium: 'Medium',
  low: 'Low',
}

type TaskMetaProps = {
  task: TaskItem
  today: IsoDate
  /** Include the date (off when a section header already says it). */
  withDate: boolean
  className?: string
}

/**
 * Small pills under a title: list, when it's due, priority, when it reminds.
 * Each can be hidden in Settings → Appearance.
 */
export function TaskMeta({ task, today, withDate, className }: TaskMetaProps) {
  const { timeFormat, hiddenTaskDetails } = usePreferences()
  const shown = (key: (typeof hiddenTaskDetails)[number]) => !hiddenTaskDetails.includes(key)
  const done = Boolean(task.completedAt)
  const overdue = !done && task.dueDate !== null && task.dueDate < today

  const when = [
    task.dueDate && (withDate || overdue) ? formatRelativeDate(task.dueDate, today) : null,
    task.dueTime ? formatTime(task.dueTime, timeFormat) : null,
  ]
    .filter(Boolean)
    .join(', ')

  const reminder =
    task.remindAt && !done
      ? [
          task.remindAt.date === today ? null : formatRelativeDate(task.remindAt.date, today),
          formatTime(task.remindAt.time, timeFormat),
        ]
          .filter(Boolean)
          .join(', ')
      : null

  const pills: ReactNode[] = []
  if (shown('list') && task.list) {
    pills.push(<MetaPill key="list">{task.list.name}</MetaPill>)
  }
  if (shown('date') && when) {
    pills.push(
      <MetaPill key="date" tone={overdue ? 'danger' : 'default'}>
        {when}
      </MetaPill>,
    )
  }
  if (shown('date') && task.recurrence) {
    pills.push(
      <MetaPill key="repeat" label="Repeats">
        <Repeat aria-hidden />
      </MetaPill>,
    )
  }
  if (shown('priority') && task.priority !== 'none') {
    pills.push(
      <MetaPill
        key="priority"
        tone={task.priority === 'high' && !done ? 'danger' : 'default'}
        label={`${PRIORITY_LABEL[task.priority]} priority`}
      >
        {PRIORITY_LABEL[task.priority]}
      </MetaPill>,
    )
  }
  if (shown('reminder') && reminder) {
    pills.push(
      <MetaPill key="reminder" label={`Reminds ${reminder}`}>
        <Bell aria-hidden />
        {reminder}
      </MetaPill>,
    )
  }

  if (pills.length === 0) return null
  return <span className={cn('flex min-w-0 flex-wrap items-center gap-1', className)}>{pills}</span>
}

type MetaPillProps = {
  children: ReactNode
  tone?: 'default' | 'danger'
  /** Spoken instead of the visible text, when that alone is unclear. */
  label?: string
}

function MetaPill({ children, tone = 'default', label }: MetaPillProps) {
  return (
    <span
      aria-label={label}
      title={label}
      className={cn(
        'inline-flex h-5 max-w-full shrink-0 items-center gap-1 rounded-md px-1.5 text-[11.5px] leading-none font-medium whitespace-nowrap [&_svg]:size-3 [&_svg]:shrink-0',
        tone === 'danger' ? 'bg-danger/10 text-danger' : 'bg-sunken text-ink-muted',
      )}
    >
      {children}
    </span>
  )
}

/** The first lines of a task's notes, so you can tell tasks apart at a glance. */
export function TaskNotesPreview({
  notes,
  className,
}: {
  notes: string | null
  className?: string
}) {
  const { hiddenTaskDetails } = usePreferences()
  if (!notes || hiddenTaskDetails.includes('notes')) return null
  return (
    <span
      className={cn(
        'line-clamp-2 text-[13px] leading-snug whitespace-pre-line text-ink-muted',
        className,
      )}
    >
      {notes}
    </span>
  )
}
