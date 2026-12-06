'use client'

import {
  createContext,
  startTransition,
  use,
  useCallback,
  useMemo,
  useOptimistic,
  type ReactNode,
} from 'react'

import { toast } from '@/shared/lib/toast'

import { deleteTask, restoreTask, setTaskCompleted } from '../server/actions'
import type { IsoDate, ListSummary, TaskItem } from '../types'

type Mutation =
  | { type: 'complete'; id: string; completedAt: string | null; completedOn: string | null }
  | { type: 'remove'; id: string }

function reduce(tasks: TaskItem[], mutation: Mutation): TaskItem[] {
  switch (mutation.type) {
    case 'complete':
      return tasks.map((t) =>
        t.id === mutation.id
          ? { ...t, completedAt: mutation.completedAt, completedOn: mutation.completedOn }
          : t,
      )
    case 'remove':
      return tasks.filter((t) => t.id !== mutation.id)
  }
}

type TasksContextValue = {
  tasks: TaskItem[]
  lists: ListSummary[]
  today: IsoDate
  toggleTask: (task: TaskItem) => void
  /** Moves the task to Trash, with an Undo toast. */
  removeTask: (task: TaskItem) => void
}

const TasksContext = createContext<TasksContextValue | null>(null)

type TasksProviderProps = {
  tasks: TaskItem[]
  lists: ListSummary[]
  today: IsoDate
  children: ReactNode
}

const reportFailure = (result: { ok: boolean; error?: string }) => {
  if (!result.ok) toast({ message: result.error ?? 'Couldn’t save', tone: 'danger' })
  return result.ok
}

/**
 * Client-side home of the task data. Changes show instantly (optimistic)
 * and reconcile when the server's fresh render arrives; on failure the
 * optimistic state simply falls away and a message is shown.
 */
export function TasksProvider({ tasks, lists, today, children }: TasksProviderProps) {
  const [optimisticTasks, apply] = useOptimistic(tasks, reduce)

  const toggleTask = useCallback<TasksContextValue['toggleTask']>(
    (task) => {
      const completed = !task.completedAt
      startTransition(async () => {
        apply({
          type: 'complete',
          id: task.id,
          completedAt: completed ? new Date().toISOString() : null,
          completedOn: completed ? today : null,
        })
        reportFailure(await setTaskCompleted({ id: task.id, completed }))
      })
    },
    [apply, today],
  )

  const removeTask = useCallback<TasksContextValue['removeTask']>(
    (task) => {
      startTransition(async () => {
        apply({ type: 'remove', id: task.id })
        if (!reportFailure(await deleteTask(task.id))) return
        toast({
          message: 'Moved to Trash',
          action: { label: 'Undo', onClick: () => void restoreTask(task.id) },
        })
      })
    },
    [apply],
  )

  const value = useMemo<TasksContextValue>(
    () => ({ tasks: optimisticTasks, lists, today, toggleTask, removeTask }),
    [optimisticTasks, lists, today, toggleTask, removeTask],
  )

  return <TasksContext value={value}>{children}</TasksContext>
}

export function useTasks() {
  const context = use(TasksContext)
  if (!context) throw new Error('useTasks must be used inside <TasksProvider>')
  return context
}
