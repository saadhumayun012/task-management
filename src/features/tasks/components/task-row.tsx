'use client'

import { cn } from '@/shared/lib/cn'

import { taskMetaParts } from '../lib/format'
import type { TaskItem } from '../types'
import { CheckCircle } from './check-circle'
import { ListDot } from './list-dot'
import { useTasks } from './tasks-provider'

type TaskRowProps = {
  task: TaskItem
  /** Show the date in the meta line (off when the section header already says it). */
  withDate: boolean
  compact?: boolean
}

export function TaskRow({ task, withDate, compact = false }: TaskRowProps) {
  const { today, toggleTask } = useTasks()
  const done = Boolean(task.completedAt)
  const overdue = !done && task.dueDate !== null && task.dueDate < today
  const meta = taskMetaParts(task, today, withDate || overdue)

  return (
    <li
      className={cn(
        'group/row -mx-2 flex items-start gap-3.5 rounded-xl px-2 transition-[background-color,opacity] duration-150 hover:bg-hover/70',
        compact ? 'py-1.5' : 'py-2.5',
        task.pending && 'opacity-60',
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

      <div className="flex min-w-0 flex-1 flex-col gap-0.5">
        <span
          className={cn(
            'truncate transition-colors duration-200',
            compact ? 'text-sm' : 'text-[15px]',
            done ? 'text-ink-subtle line-through decoration-ink-subtle/60' : 'text-ink',
          )}
        >
          {task.title}
        </span>

        {!compact && meta.length > 0 ? (
          <span
            className={cn(
              'flex items-center gap-1.5 text-[12.5px]',
              overdue ? 'text-danger' : 'text-ink-muted',
            )}
          >
            {task.list ? <ListDot color={task.list.color} /> : null}
            {meta.join(' · ')}
          </span>
        ) : null}
      </div>
    </li>
  )
}
