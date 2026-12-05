'use client'

import {
  createContext,
  startTransition,
  use,
  useCallback,
  useMemo,
  useOptimistic,
  useState,
  type ReactNode,
} from 'react'

import { createTask, setTaskCompleted } from '../server/actions'
import type { IsoDate, ListSummary, TaskItem } from '../types'
import type { CreateTaskInput } from '../lib/schemas'

type Mutation =
  { type: 'add'; task: TaskItem } | { type: 'complete'; id: string; completedAt: string | null }

function reduce(tasks: TaskItem[], mutation: Mutation): TaskItem[] {
  switch (mutation.type) {
    case 'add':
      return [...tasks, mutation.task]
    case 'complete':
      return tasks.map((t) =>
        t.id === mutation.id ? { ...t, completedAt: mutation.completedAt } : t,
      )
  }
}

type TasksContextValue = {
  tasks: TaskItem[]
  lists: ListSummary[]
  today: IsoDate
  error: string | null
  dismissError: () => void
  addTask: (input: Omit<CreateTaskInput, 'id'>) => void
  toggleTask: (task: TaskItem) => void
}

const TasksContext = createContext<TasksContextValue | null>(null)

type TasksProviderProps = {
  tasks: TaskItem[]
  lists: ListSummary[]
  today: IsoDate
  children: ReactNode
}

/**
 * Client-side home of the task data. Mutations show instantly (optimistic)
 * and reconcile when the server's fresh render arrives; on failure the
 * optimistic state simply falls away and a message is shown.
 */
export function TasksProvider({ tasks, lists, today, children }: TasksProviderProps) {
  const [optimisticTasks, apply] = useOptimistic(tasks, reduce)
  const [error, setError] = useState<string | null>(null)

  const addTask = useCallback<TasksContextValue['addTask']>(
    (input) => {
      const id = crypto.randomUUID()
      const list = lists.find((l) => l.id === input.listId) ?? null
      startTransition(async () => {
        apply({
          type: 'add',
          task: {
            id,
            title: input.title,
            priority: input.priority ?? 'none',
            dueDate: input.dueDate ?? null,
            dueTime: input.dueTime ?? null,
            recurrence: null,
            completedAt: null,
            list,
            stepsDone: 0,
            stepsTotal: 0,
            hasReminder: false,
            pending: true,
          },
        })
        const result = await createTask({ ...input, id })
        if (!result.ok) setError(result.error)
      })
    },
    [apply, lists],
  )

  const toggleTask = useCallback<TasksContextValue['toggleTask']>(
    (task) => {
      const completed = !task.completedAt
      startTransition(async () => {
        apply({
          type: 'complete',
          id: task.id,
          completedAt: completed ? new Date().toISOString() : null,
        })
        const result = await setTaskCompleted({ id: task.id, completed })
        if (!result.ok) setError(result.error)
      })
    },
    [apply],
  )

  const value = useMemo<TasksContextValue>(
    () => ({
      tasks: optimisticTasks,
      lists,
      today,
      error,
      dismissError: () => setError(null),
      addTask,
      toggleTask,
    }),
    [optimisticTasks, lists, today, error, addTask, toggleTask],
  )

  return <TasksContext value={value}>{children}</TasksContext>
}

export function useTasks() {
  const context = use(TasksContext)
  if (!context) throw new Error('useTasks must be used inside <TasksProvider>')
  return context
}
