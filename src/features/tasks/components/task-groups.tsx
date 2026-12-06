'use client'

import Link from 'next/link'
import { useMemo } from 'react'

import { usePreferences } from '@/features/preferences/components/preferences-provider'
import { cn } from '@/shared/lib/cn'

import { groupTasks } from '../lib/grouping'
import { NO_FILTERS, filterTasks, hasFilters, taskViewHref, type TaskView } from '../lib/task-view'
import type { TaskGroup } from '../types'
import { ListDot } from './list-dot'
import { TaskCard } from './task-card'
import { TaskRow } from './task-row'
import { useTasks } from './tasks-provider'

/**
 * Rows need their own date unless the section header already names the day.
 * In the Done view headers name the day it was completed, not the due date.
 */
function itemsNeedDate(group: TaskGroup, view: TaskView) {
  return view.done || view.group !== 'day' || group.key === 'overdue' || group.key === 'done'
}

export function TaskGroups({ view }: { view: TaskView }) {
  const { tasks, lists, today } = useTasks()
  const { weekStartsOn } = usePreferences()
  const groups = useMemo(
    () =>
      groupTasks(filterTasks(tasks, view), {
        mode: view.group,
        today,
        weekStartsOn,
        lists,
        done: view.done,
      }),
    [tasks, view, today, weekStartsOn, lists],
  )

  if (groups.length === 0) {
    if (view.done && view.lists.length + view.priorities.length === 0) return <NoneDone />
    return hasFilters(view) ? <NoMatches view={view} /> : <EmptyState />
  }

  const grid = view.layout === 'grid'
  return (
    <div className="flex flex-col gap-9">
      {groups.map((group) => (
        <section
          key={group.key}
          aria-labelledby={group.label ? `group-${group.key}` : undefined}
          aria-label={group.label ? undefined : 'Tasks'}
          className="flex flex-col"
        >
          {group.label ? <GroupHeader group={group} grid={grid} /> : null}
          <ul
            className={
              grid
                ? 'grid grid-cols-[repeat(auto-fill,minmax(min(100%,220px),1fr))] gap-3'
                : 'flex flex-col'
            }
          >
            {group.tasks.map((task) =>
              grid ? (
                <TaskCard key={task.id} task={task} withDate={itemsNeedDate(group, view)} />
              ) : (
                <TaskRow key={task.id} task={task} withDate={itemsNeedDate(group, view)} />
              ),
            )}
          </ul>
        </section>
      ))}
    </div>
  )
}

function GroupHeader({ group, grid }: { group: TaskGroup; grid: boolean }) {
  return (
    <header className={cn('flex items-center gap-3', grid ? 'pb-3' : 'pb-1.5')}>
      {group.color ? <ListDot color={group.color} className="size-2" /> : null}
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
      <span className="text-[13px] text-ink-subtle">{group.tasks.length}</span>
      <span aria-hidden className="h-px flex-1 bg-line" />
    </header>
  )
}

function NoMatches({ view }: { view: TaskView }) {
  return (
    <div className="flex flex-col items-center gap-2 py-24 text-center">
      <p className="text-[15px] text-ink">Nothing matches these filters.</p>
      <Link
        href={taskViewHref(view, NO_FILTERS)}
        replace
        scroll={false}
        className="text-[13px] text-ink-muted underline-offset-4 hover:text-ink hover:underline"
      >
        Clear filters
      </Link>
    </div>
  )
}

function NoneDone() {
  return (
    <div className="flex flex-col items-center gap-2 py-24 text-center">
      <p className="text-[15px] text-ink">Nothing completed yet.</p>
      <p className="text-[13px] text-ink-muted">
        Finished tasks show here, by the day you did them
      </p>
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
