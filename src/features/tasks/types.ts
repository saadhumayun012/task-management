export const PRIORITIES = ['none', 'low', 'medium', 'high'] as const
export type Priority = (typeof PRIORITIES)[number]

export const LIST_COLORS = ['gray', 'blue', 'green', 'orange', 'purple', 'pink', 'teal'] as const
export type ListColor = (typeof LIST_COLORS)[number]

/** Card backgrounds, chosen so text on them stays clearly readable in both themes. */
export const TASK_COLORS = ['rose', 'peach', 'sand', 'mint', 'sky', 'lavender'] as const
export type TaskColor = (typeof TASK_COLORS)[number]

export const GROUP_MODES = ['none', 'day', 'week', 'month', 'list', 'priority'] as const
export type GroupMode = (typeof GROUP_MODES)[number]

/** How tasks are laid out: rows, or a grid of cards. */
export const TASK_LAYOUTS = ['list', 'grid'] as const
export type TaskLayout = (typeof TASK_LAYOUTS)[number]

/** ISO calendar date, `YYYY-MM-DD`. */
export type IsoDate = string
/** Wall-clock time, `HH:MM`. */
export type WallTime = string

export type ListSummary = {
  id: string
  name: string
  color: ListColor
}

/** The serialisable shape every task UI works with. */
export type TaskItem = {
  id: string
  title: string
  priority: Priority
  color: TaskColor | null
  dueDate: IsoDate | null
  dueTime: WallTime | null
  recurrence: string | null
  completedAt: string | null
  /** The day it was completed, in the user's timezone. */
  completedOn: IsoDate | null
  list: ListSummary | null
  /** When the next reminder rings, in the user's wall time, if one is coming up. */
  remindAt: { date: IsoDate; time: WallTime } | null
  /** The start of the notes, for a preview; null when there are none. */
  notes: string | null
}

export type TaskGroup = {
  key: string
  /** Empty = no header (the "None" grouping). */
  label: string
  /** A list's colour, when the group is a list. */
  color?: ListColor
  hint?: string
  tone: 'default' | 'danger' | 'muted'
  tasks: TaskItem[]
}

/** Everything the task editor shows. */
export type TaskDetail = Omit<TaskItem, 'remindAt' | 'notes' | 'completedOn'> & {
  notes: string | null
  reminder: Reminder | null
  postponedCount: number
  createdAt: string
}

/** The editable fields, as the editor and composer exchange them. */
export type TaskFields = {
  title: string
  notes: string | null
  listId: string | null
  priority: Priority
  color: TaskColor | null
  dueDate: IsoDate | null
  dueTime: WallTime | null
}

/**
 * When to be reminded. `before` follows the task: move the due date and the
 * reminder moves with it. `at` is a fixed moment, in the user's wall time.
 */
export type Reminder =
  { kind: 'before'; minutes: number } | { kind: 'at'; date: IsoDate; time: WallTime }

/** The details a task row or card can show; each can be hidden in Settings. */
export const TASK_DETAILS = ['list', 'date', 'priority', 'reminder', 'notes'] as const
export type TaskDetailKey = (typeof TASK_DETAILS)[number]
