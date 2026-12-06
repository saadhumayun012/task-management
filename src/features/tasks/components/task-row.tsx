'use client'

import { Trash2 } from 'lucide-react'
import Link from 'next/link'
import type { ReactNode } from 'react'

import { routes } from '@/config/routes'
import { cn } from '@/shared/lib/cn'

import type { TaskItem } from '../types'
import { CheckCircle } from './check-circle'
import { TaskMeta, TaskNotesPreview } from './task-meta'
import { useTasks } from './tasks-provider'

type TaskRowProps = {
  task: TaskItem
  /** Show the date in the meta line (off when the section header already says it). */
  withDate: boolean
  compact?: boolean
}

export function TaskRow({ task, withDate, compact = false }: TaskRowProps) {
  const { today, toggleTask, removeTask } = useTasks()
  const done = Boolean(task.completedAt)
  const overdue = !done && task.dueDate !== null && task.dueDate < today

  return (
    <li
      data-tour="task"
      data-card={task.color ?? undefined}
      className={cn(
        'group/row flex items-start gap-3.5 transition-[background-color,box-shadow,opacity] duration-150',
        task.color
          ? // A card: same left edge as plain rows, a little air around it.
            cn('-mx-3 my-1 rounded-2xl px-3 hover:shadow-lift', done && 'opacity-70')
          : '-mx-2 rounded-xl px-2 hover:bg-hover/70',
        compact ? 'py-1.5' : task.color ? 'py-3' : 'py-2.5',
      )}
    >
      <span className={cn(compact ? 'pt-0.5' : 'pt-px')}>
        <CheckCircle
          checked={done}
          overdue={overdue}
          size={compact ? 'sm' : 'md'}
          label={done ? `Mark “${task.title}” as not done` : `Complete “${task.title}”`}
          onToggle={() => toggleTask(task)}
        />
      </span>

      <RowBody task={task}>
        <span
          className={cn(
            'truncate transition-colors duration-200',
            compact ? 'text-sm' : 'text-[15px]',
            done ? 'text-ink-subtle line-through decoration-ink-subtle/60' : 'text-ink',
          )}
        >
          {task.title}
        </span>

        {compact ? null : (
          <>
            <TaskNotesPreview notes={task.notes} />
            <TaskMeta task={task} today={today} withDate={withDate} className="mt-1" />
          </>
        )}
      </RowBody>

      <button
        type="button"
        aria-label={`Delete “${task.title}”`}
        title="Delete"
        onClick={() => removeTask(task)}
        className={cn(
          'flex size-7 shrink-0 cursor-pointer items-center justify-center self-center rounded-full text-ink-subtle/70 transition-colors duration-150 hover:bg-line/70 hover:text-danger',
        )}
      >
        <Trash2 className="size-[15px]" aria-hidden />
      </button>
    </li>
  )
}

const BODY_CLASS = 'flex min-w-0 flex-1 flex-col gap-0.5 outline-none'

/** The clickable part of a row: opens the task. */
function RowBody({ task, children }: { task: TaskItem; children: ReactNode }) {
  return (
    <Link
      href={routes.task(task.id)}
      scroll={false}
      className={cn(BODY_CLASS, 'cursor-default rounded-sm focus-visible:outline-2')}
    >
      {children}
    </Link>
  )
}
