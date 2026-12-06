'use client'

import { useMemo } from 'react'

import { usePreferences } from '@/features/preferences/components/preferences-provider'
import { cn } from '@/shared/lib/cn'

import { groupTasks } from '../lib/grouping'
import type { GroupMode, TaskGroup } from '../types'
import { TaskRow } from './task-row'
import { useTasks } from './tasks-provider'

/** Sections whose header doesn't name a single day still need dates on rows. */
function rowsNeedDate(group: TaskGroup, mode: GroupMode) {
  return mode !== 'day' || group.key === 'overdue' || group.key === 'done'
}

export function TaskGroups({ mode }: { mode: GroupMode }) {
  const { tasks, today } = useTasks()
  const { weekStartsOn } = usePreferences()
  const groups = useMemo(
    () => groupTasks(tasks, { mode, today, weekStartsOn }),
    [tasks, mode, today, weekStartsOn],
  )

  if (groups.length === 0) return <EmptyState />

  return (
    <div className="flex flex-col gap-9">
      {groups.map((group) => (
        <section key={group.key} aria-labelledby={`group-${group.key}`} className="flex flex-col">
          <header className="flex items-center gap-3 pb-1.5">
            <h2
              id={`group-${group.key}`}
              className={cn(
                'text-[13px] font-semibold',
                group.tone === 'danger' && 'text-danger',
                group.tone === 'muted' && 'text-ink-muted',
              )}
            >
              {group.label}
            </h2>
            {group.hint ? <span className="text-[13px] text-ink-muted">{group.hint}</span> : null}
            <span aria-hidden className="h-px flex-1 bg-line" />
          </header>

          <ul className="flex flex-col">
            {group.tasks.map((task) => (
              <TaskRow key={task.id} task={task} withDate={rowsNeedDate(group, mode)} />
            ))}
          </ul>
        </section>
      ))}
    </div>
  )
}

function EmptyState() {
  return (
    <div className="flex flex-col items-center gap-2 py-24 text-center">
      <p className="text-[15px] text-ink">A clear mind.</p>
      <p className="text-[13px] text-ink-muted">Tap + to add your first task</p>
    </div>
  )
}
