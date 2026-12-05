import {
  addWeeks,
  differenceInCalendarDays,
  endOfWeek,
  format,
  isSameMonth,
  isSameYear,
  parseISO,
  startOfWeek,
} from 'date-fns'

import type { GroupMode, IsoDate, TaskGroup, TaskItem } from '../types'

type Day = 0 | 1 | 2 | 3 | 4 | 5 | 6

export type GroupOptions = {
  mode: GroupMode
  today: IsoDate
  weekStartsOn?: Day
}

const PRIORITY_RANK = { high: 0, medium: 1, low: 2, none: 3 } as const

/**
 * Order inside a group: by date, then timed tasks in time order, then
 * all-day ones; ties broken by priority, then title for stability.
 */
export function compareTasks(a: TaskItem, b: TaskItem) {
  if (a.dueDate !== b.dueDate) return (a.dueDate ?? '9999') < (b.dueDate ?? '9999') ? -1 : 1
  if (a.dueTime !== b.dueTime) return (a.dueTime ?? '99') < (b.dueTime ?? '99') ? -1 : 1
  const byPriority = PRIORITY_RANK[a.priority] - PRIORITY_RANK[b.priority]
  if (byPriority !== 0) return byPriority
  return a.title.localeCompare(b.title)
}

type Bucket = { key: string; label: string; hint?: string }

function dayBucket(date: Date, today: Date): Bucket {
  const diff = differenceInCalendarDays(date, today)
  const key = format(date, 'yyyy-MM-dd')
  const short = format(date, isSameYear(date, today) ? 'EEE d MMM' : 'EEE d MMM yyyy')

  if (diff === 0) return { key, label: 'Today', hint: short }
  if (diff === 1) return { key, label: 'Tomorrow', hint: short }
  if (diff < 7) return { key, label: format(date, 'EEEE'), hint: format(date, 'd MMM') }
  return { key, label: short }
}

function weekBucket(date: Date, today: Date, weekStartsOn: Day): Bucket {
  const start = startOfWeek(date, { weekStartsOn })
  const end = endOfWeek(date, { weekStartsOn })
  const thisWeek = startOfWeek(today, { weekStartsOn })
  const weeksAway = Math.round(differenceInCalendarDays(start, thisWeek) / 7)
  const range = isSameMonth(start, end)
    ? `${format(start, 'd')} – ${format(end, 'd MMM')}`
    : `${format(start, 'd MMM')} – ${format(end, 'd MMM')}`

  const key = format(start, 'yyyy-MM-dd')
  if (weeksAway === 0) return { key, label: 'This week', hint: range }
  if (weeksAway === 1) return { key, label: 'Next week', hint: range }
  return { key, label: `Week of ${format(start, 'd MMM')}`, hint: range }
}

function monthBucket(date: Date, today: Date): Bucket {
  return {
    key: format(date, 'yyyy-MM'),
    label: format(date, 'MMMM'),
    hint: isSameYear(date, today) ? undefined : format(date, 'yyyy'),
  }
}

/**
 * Turn a flat task list into the sections the UI shows.
 *
 * Fixed order, whatever the mode:
 *   Overdue → dated buckets (chronological) → No date → Done today
 */
export function groupTasks(tasks: readonly TaskItem[], options: GroupOptions): TaskGroup[] {
  const { mode, today, weekStartsOn = 1 } = options
  const todayDate = parseISO(today)

  const overdue: TaskItem[] = []
  const undated: TaskItem[] = []
  const done: TaskItem[] = []
  const buckets = new Map<string, Bucket & { tasks: TaskItem[] }>()

  for (const task of tasks) {
    if (task.completedAt) {
      done.push(task)
      continue
    }
    if (!task.dueDate) {
      undated.push(task)
      continue
    }
    if (task.dueDate < today) {
      overdue.push(task)
      continue
    }

    const date = parseISO(task.dueDate)
    const bucket =
      mode === 'day'
        ? dayBucket(date, todayDate)
        : mode === 'week'
          ? weekBucket(date, todayDate, weekStartsOn)
          : monthBucket(date, todayDate)

    const existing = buckets.get(bucket.key)
    if (existing) existing.tasks.push(task)
    else buckets.set(bucket.key, { ...bucket, tasks: [task] })
  }

  const groups: TaskGroup[] = []

  if (overdue.length) {
    groups.push({
      key: 'overdue',
      label: 'Overdue',
      tone: 'danger',
      tasks: overdue.sort(compareTasks),
    })
  }

  for (const key of [...buckets.keys()].sort()) {
    const { tasks: bucketTasks, ...bucket } = buckets.get(key)!
    groups.push({ ...bucket, tone: 'default', tasks: bucketTasks.sort(compareTasks) })
  }

  if (undated.length) {
    groups.push({
      key: 'undated',
      label: 'No date',
      tone: 'muted',
      tasks: undated.sort(compareTasks),
    })
  }

  if (done.length) {
    groups.push({
      key: 'done',
      label: 'Done today',
      tone: 'muted',
      tasks: done.sort((a, b) => (a.completedAt! < b.completedAt! ? 1 : -1)),
    })
  }

  return groups
}

/** Week numbers are relative to `today`; exported for the planner views later. */
export function startOfNextWeek(today: IsoDate, weekStartsOn: Day = 1) {
  return format(addWeeks(startOfWeek(parseISO(today), { weekStartsOn }), 1), 'yyyy-MM-dd')
}
