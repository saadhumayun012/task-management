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

import type { GroupMode, IsoDate, ListSummary, TaskGroup, TaskItem } from '../types'

type Day = 0 | 1 | 2 | 3 | 4 | 5 | 6

export type GroupOptions = {
  mode: GroupMode
  today: IsoDate
  weekStartsOn?: Day
  /** Section order for the "list" grouping. */
  lists?: readonly ListSummary[]
  /**
   * The tasks are all completed (the "Done" filter): dates mean the day each
   * was completed, newest first.
   */
  done?: boolean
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

/** Most recently completed first. */
const byCompletion = (a: TaskItem, b: TaskItem) => (a.completedAt! < b.completedAt! ? 1 : -1)

function doneGroup(done: TaskItem[]): TaskGroup[] {
  if (done.length === 0) return []
  return [
    {
      key: 'done',
      label: 'Done today',
      tone: 'muted',
      tasks: done.sort(byCompletion),
    },
  ]
}

/** One stream, soonest first (overdue at the top, undated at the end). */
function groupNone(tasks: readonly TaskItem[]): TaskGroup[] {
  const open = tasks.filter((t) => !t.completedAt).sort(compareTasks)
  const groups: TaskGroup[] = open.length
    ? [{ key: 'all', label: '', tone: 'default', tasks: open }]
    : []
  return [...groups, ...doneGroup(tasks.filter((t) => t.completedAt))]
}

type Sort = (a: TaskItem, b: TaskItem) => number

/** Inbox first, then lists in their own order; empty lists are left out. */
function byList(tasks: TaskItem[], lists: readonly ListSummary[], sort: Sort): TaskGroup[] {
  const groups: TaskGroup[] = []
  const inbox = tasks.filter((t) => !t.list)
  if (inbox.length) {
    groups.push({ key: 'inbox', label: 'Inbox', tone: 'default', tasks: inbox.sort(sort) })
  }
  for (const list of lists) {
    const inList = tasks.filter((t) => t.list?.id === list.id)
    if (inList.length === 0) continue
    groups.push({
      key: `list-${list.id}`,
      label: list.name,
      color: list.color,
      tone: 'default',
      tasks: inList.sort(sort),
    })
  }
  return groups
}

const PRIORITY_GROUPS = [
  { priority: 'high', label: 'High', tone: 'danger' },
  { priority: 'medium', label: 'Medium', tone: 'default' },
  { priority: 'low', label: 'Low', tone: 'default' },
  { priority: 'none', label: 'No priority', tone: 'muted' },
] as const

/** Most urgent first; empty priorities are left out. */
function byPriority(tasks: TaskItem[], sort: Sort): TaskGroup[] {
  return PRIORITY_GROUPS.flatMap(({ priority, label, tone }) => {
    const matching = tasks.filter((t) => t.priority === priority)
    return matching.length
      ? [{ key: `priority-${priority}`, label, tone, tasks: matching.sort(sort) }]
      : []
  })
}

/** Looking back: when each task was completed, newest first. */
function doneDayBucket(date: Date, today: Date): Bucket {
  const diff = differenceInCalendarDays(date, today)
  const key = format(date, 'yyyy-MM-dd')
  const short = format(date, isSameYear(date, today) ? 'EEE d MMM' : 'EEE d MMM yyyy')

  if (diff === 0) return { key, label: 'Today', hint: short }
  if (diff === -1) return { key, label: 'Yesterday', hint: short }
  if (diff > -7) return { key, label: format(date, 'EEEE'), hint: format(date, 'd MMM') }
  return { key, label: short }
}

function doneWeekBucket(date: Date, today: Date, weekStartsOn: Day): Bucket {
  const bucket = weekBucket(date, today, weekStartsOn)
  const start = startOfWeek(date, { weekStartsOn })
  const weeksAgo = Math.round(
    differenceInCalendarDays(startOfWeek(today, { weekStartsOn }), start) / 7,
  )
  return weeksAgo === 1 ? { ...bucket, label: 'Last week' } : bucket
}

/** Every task here is completed; the date that matters is when. */
function groupDone(tasks: readonly TaskItem[], options: GroupOptions): TaskGroup[] {
  const { mode, today, weekStartsOn = 1, lists = [] } = options
  const done = tasks.filter((t) => t.completedAt)
  if (mode === 'none') {
    return done.length
      ? [{ key: 'all', label: '', tone: 'default', tasks: done.sort(byCompletion) }]
      : []
  }
  if (mode === 'list') return byList(done, lists, byCompletion)
  if (mode === 'priority') return byPriority(done, byCompletion)

  const todayDate = parseISO(today)
  const buckets = new Map<string, Bucket & { tasks: TaskItem[] }>()
  for (const task of done) {
    const date = parseISO(task.completedOn ?? today)
    const bucket =
      mode === 'day'
        ? doneDayBucket(date, todayDate)
        : mode === 'week'
          ? doneWeekBucket(date, todayDate, weekStartsOn)
          : monthBucket(date, todayDate)
    const existing = buckets.get(bucket.key)
    if (existing) existing.tasks.push(task)
    else buckets.set(bucket.key, { ...bucket, tasks: [task] })
  }
  return [...buckets.keys()]
    .sort()
    .reverse()
    .map((key) => {
      const { tasks: bucketTasks, ...bucket } = buckets.get(key)!
      return { ...bucket, tone: 'default' as const, tasks: bucketTasks.sort(byCompletion) }
    })
}

/**
 * Turn a flat task list into the sections the UI shows.
 *
 * By date (day, week, month), the order is fixed:
 *   Overdue → dated buckets (chronological) → No date → Done today
 */
export function groupTasks(tasks: readonly TaskItem[], options: GroupOptions): TaskGroup[] {
  const { mode, today, weekStartsOn = 1, lists = [] } = options
  if (options.done) return groupDone(tasks, options)

  const open = tasks.filter((t) => !t.completedAt)
  const finishedToday = doneGroup(tasks.filter((t) => t.completedAt))
  if (mode === 'none') return groupNone(tasks)
  if (mode === 'list') return [...byList(open, lists, compareTasks), ...finishedToday]
  if (mode === 'priority') return [...byPriority(open, compareTasks), ...finishedToday]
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

  return [...groups, ...doneGroup(done)]
}

/** Week numbers are relative to `today`; exported for the planner views later. */
export function startOfNextWeek(today: IsoDate, weekStartsOn: Day = 1) {
  return format(addWeeks(startOfWeek(parseISO(today), { weekStartsOn }), 1), 'yyyy-MM-dd')
}
