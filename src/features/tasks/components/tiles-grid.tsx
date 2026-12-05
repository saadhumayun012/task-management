'use client'

import { useMemo } from 'react'

import { cn } from '@/shared/lib/cn'

import { compareTasks } from '../lib/grouping'
import type { ListColor, TaskItem } from '../types'
import { ListDot } from './list-dot'
import { TaskRow } from './task-row'
import { useTasks } from './tasks-provider'

const VISIBLE_PER_TILE = 5

type Tile = {
  key: string
  name: string
  color: ListColor | null
  tasks: TaskItem[]
  wide?: boolean
  tall?: boolean
}

/** A bird's-eye view: Today first, then one tile per list, then whatever has no date. */
export function TilesGrid() {
  const { tasks, lists, today } = useTasks()

  const tiles = useMemo<Tile[]>(() => {
    const open = tasks.filter((t) => !t.completedAt).sort(compareTasks)
    const result: Tile[] = [
      {
        key: 'today',
        name: 'Today',
        color: null,
        tasks: open.filter((t) => t.dueDate !== null && t.dueDate <= today),
        tall: true,
      },
      {
        key: 'inbox',
        name: 'Inbox',
        color: 'gray',
        tasks: open.filter((t) => !t.list),
      },
      ...lists.map((list) => ({
        key: list.id,
        name: list.name,
        color: list.color,
        tasks: open.filter((t) => t.list?.id === list.id),
      })),
      {
        key: 'undated',
        name: 'No date',
        color: null,
        tasks: open.filter((t) => !t.dueDate),
        wide: true,
      },
    ]
    return result.filter((tile) => tile.key === 'today' || tile.tasks.length > 0)
  }, [tasks, lists, today])

  return (
    <div className="grid grid-flow-dense auto-rows-min grid-cols-[repeat(auto-fill,minmax(min(100%,300px),1fr))] gap-4">
      {tiles.map((tile) => {
        const limit = tile.tall ? VISIBLE_PER_TILE * 2 : VISIBLE_PER_TILE
        return (
          <section
            key={tile.key}
            aria-labelledby={`tile-${tile.key}`}
            className={cn(
              'flex flex-col gap-3 rounded-[20px] border border-line bg-surface p-5 transition-shadow duration-200 hover:shadow-float',
              tile.tall && 'row-span-2',
              tile.wide && 'sm:col-span-2',
            )}
          >
            <header className="flex items-center gap-2.5">
              {tile.color ? <ListDot color={tile.color} className="size-2" /> : null}
              <h2 id={`tile-${tile.key}`} className="text-[15px] font-semibold">
                {tile.name}
              </h2>
              <span className="ml-auto text-[13px] text-ink-muted">{tile.tasks.length}</span>
            </header>

            {tile.tasks.length === 0 ? (
              <p className="py-6 text-center text-[13px] text-ink-muted">Nothing due. Enjoy it.</p>
            ) : (
              <ul className="flex flex-col">
                {tile.tasks.slice(0, limit).map((task) => (
                  <TaskRow key={task.id} task={task} withDate compact />
                ))}
              </ul>
            )}

            {tile.tasks.length > limit ? (
              <p className="mt-auto text-[13px] text-ink-muted">
                + {tile.tasks.length - limit} more
              </p>
            ) : null}
          </section>
        )
      })}
    </div>
  )
}
