'use client'

import { Trash2 } from 'lucide-react'
import Link from 'next/link'

import { routes } from '@/config/routes'
import { cn } from '@/shared/lib/cn'

import type { TaskItem } from '../types'
import { CheckCircle } from './check-circle'
import { TaskMeta, TaskNotesPreview } from './task-meta'
import { useTasks } from './tasks-provider'

type TaskCardProps = {
  task: TaskItem
  withDate: boolean
}

/** A task as a card, for the grid layout. The whole card opens the task. */
export function TaskCard({ task, withDate }: TaskCardProps) {
  const { today, toggleTask, removeTask } = useTasks()
  const done = Boolean(task.completedAt)
  const overdue = !done && task.dueDate !== null && task.dueDate < today

  return (
    <li
      data-tour="task"
      data-card={task.color ?? undefined}
      className={cn(
        'relative flex min-h-[116px] flex-col gap-3 rounded-2xl p-4 transition-[box-shadow,opacity] duration-150 hover:shadow-float',
        task.color ? null : 'border border-line bg-surface',
        done && 'opacity-70',
      )}
    >
      <div className="flex items-start gap-3">
        {/* Above the card-wide link, so they stay clickable on their own. */}
        <span className="relative z-10 pt-px">
          <CheckCircle
            checked={done}
            overdue={overdue}
            label={done ? `Mark “${task.title}” as not done` : `Complete “${task.title}”`}
            onToggle={() => toggleTask(task)}
          />
        </span>
        <Link
          href={routes.task(task.id)}
          scroll={false}
          className={cn(
            'line-clamp-3 min-w-0 flex-1 cursor-default text-[15px] leading-snug outline-none',
            // Stretch the link over the whole card.
            'after:absolute after:inset-0 after:rounded-2xl focus-visible:after:outline-2 focus-visible:after:outline-ink',
            done ? 'text-ink-subtle line-through decoration-ink-subtle/60' : 'text-ink',
          )}
        >
          {task.title}
        </Link>
      </div>
      <TaskNotesPreview notes={task.notes} className="-mt-1.5 pl-8" />

      <div className="mt-auto flex items-end gap-2">
        <TaskMeta task={task} today={today} withDate={withDate} className="flex-1" />
        <button
          type="button"
          aria-label={`Delete “${task.title}”`}
          title="Delete"
          onClick={() => removeTask(task)}
          className="relative z-10 -mr-1.5 -mb-1 ml-auto flex size-7 shrink-0 cursor-pointer items-center justify-center rounded-full text-ink-subtle/70 transition-colors hover:bg-line/70 hover:text-danger"
        >
          <Trash2 className="size-[15px]" aria-hidden />
        </button>
      </div>
    </li>
  )
}
