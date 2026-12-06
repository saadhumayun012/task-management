import {
  GROUP_MODES,
  PRIORITIES,
  TASK_LAYOUTS,
  type GroupMode,
  type Priority,
  type TaskItem,
  type TaskLayout,
} from '../types'

/** Tasks without a list, as a filter value. */
export const INBOX = 'inbox'

/**
 * What the task page shows. All of it lives in the URL — back/forward work
 * and a bookmark reopens the same view; filters never outlive the URL.
 */
export type TaskView = {
  layout: TaskLayout
  group: GroupMode
  /** List ids (or `inbox`); empty = every list. */
  lists: string[]
  /** Empty = every priority. */
  priorities: Priority[]
  /** Completed tasks from every day, instead of what's open. */
  done: boolean
}

type Params = Record<string, string | string[] | undefined>

const first = (value: string | string[] | undefined) => (Array.isArray(value) ? value[0] : value)
const csv = (value: string | string[] | undefined) =>
  (first(value) ?? '').split(',').filter(Boolean)

export function parseTaskView(
  params: Params,
  defaults: { layout: TaskLayout; group: GroupMode },
): TaskView {
  const layout = first(params.view) as TaskLayout
  const group = first(params.group) as GroupMode
  return {
    layout: TASK_LAYOUTS.includes(layout) ? layout : defaults.layout,
    group: GROUP_MODES.includes(group) ? group : defaults.group,
    lists: [...new Set(csv(params.list))],
    priorities: [...new Set(csv(params.priority))].filter((p): p is Priority =>
      PRIORITIES.includes(p as Priority),
    ),
    done: first(params.status) === 'done',
  }
}

/** The URL for this view with some of it changed. Empty filters are left out. */
export function taskViewHref(view: TaskView, patch: Partial<TaskView> = {}) {
  const next = { ...view, ...patch }
  const params = new URLSearchParams({ view: next.layout, group: next.group })
  if (next.lists.length) params.set('list', next.lists.join(','))
  if (next.priorities.length) params.set('priority', next.priorities.join(','))
  if (next.done) params.set('status', 'done')
  return `/?${params.toString().replaceAll('%2C', ',')}`
}

export const hasFilters = (view: TaskView) =>
  view.lists.length > 0 || view.priorities.length > 0 || view.done

/** Every filter off. */
export const NO_FILTERS = { lists: [], priorities: [], done: false } satisfies Partial<TaskView>

export function filterTasks(tasks: readonly TaskItem[], view: TaskView) {
  if (!hasFilters(view)) return tasks
  return tasks.filter(
    (task) =>
      // Un-ticking a task in the Done view takes it out of the view at once.
      (!view.done || task.completedAt !== null) &&
      (view.lists.length === 0 || view.lists.includes(task.list?.id ?? INBOX)) &&
      (view.priorities.length === 0 || view.priorities.includes(task.priority)),
  )
}

/** Add the value if absent, remove it if present. */
export function toggle<T>(values: readonly T[], value: T) {
  return values.includes(value) ? values.filter((v) => v !== value) : [...values, value]
}
