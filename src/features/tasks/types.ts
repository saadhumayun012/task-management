export const PRIORITIES = ['none', 'low', 'medium', 'high'] as const
export type Priority = (typeof PRIORITIES)[number]

export const LIST_COLORS = ['gray', 'blue', 'green', 'orange', 'purple', 'pink', 'teal'] as const
export type ListColor = (typeof LIST_COLORS)[number]

/** Card backgrounds, chosen so text on them stays clearly readable in both themes. */
export const TASK_COLORS = ['rose', 'peach', 'sand', 'mint', 'sky', 'lavender'] as const
export type TaskColor = (typeof TASK_COLORS)[number]

export const GROUP_MODES = ['day', 'week', 'month'] as const
export type GroupMode = (typeof GROUP_MODES)[number]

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
  list: ListSummary | null
  stepsDone: number
  stepsTotal: number
  /** An upcoming reminder is set. */
  hasReminder: boolean
}

export type TaskGroup = {
  key: string
  label: string
  hint?: string
  tone: 'default' | 'danger' | 'muted'
  tasks: TaskItem[]
}

export type TaskStep = {
  id: string
  title: string
  done: boolean
}

/** Everything the task editor shows. */
export type TaskDetail = Omit<TaskItem, 'stepsDone' | 'stepsTotal' | 'hasReminder'> & {
  notes: string | null
  reminder: Reminder | null
  steps: TaskStep[]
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
