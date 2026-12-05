export const PRIORITIES = ['none', 'low', 'medium', 'high'] as const
export type Priority = (typeof PRIORITIES)[number]

export const LIST_COLORS = ['gray', 'blue', 'green', 'orange', 'purple', 'pink', 'teal'] as const
export type ListColor = (typeof LIST_COLORS)[number]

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
  dueDate: IsoDate | null
  dueTime: WallTime | null
  recurrence: string | null
  completedAt: string | null
  list: ListSummary | null
  stepsDone: number
  stepsTotal: number
  /** Client-only: true while the server hasn't confirmed it yet. */
  pending?: boolean
}

export type TaskGroup = {
  key: string
  label: string
  hint?: string
  tone: 'default' | 'danger' | 'muted'
  tasks: TaskItem[]
}
