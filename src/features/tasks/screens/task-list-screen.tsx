import { format, parseISO } from 'date-fns'

import { routes } from '@/config/routes'
import { Segmented } from '@/shared/ui'

import { TaskGroups } from '../components/task-groups'
import { TasksProvider } from '../components/tasks-provider'
import { loadTaskScreenData } from '../server/load-tasks'
import { GROUP_MODES, type GroupMode } from '../types'

const GROUP_ITEMS = [
  { value: 'day', label: 'Day', href: `${routes.home}?group=day` },
  { value: 'week', label: 'Week', href: `${routes.home}?group=week` },
  { value: 'month', label: 'Month', href: `${routes.home}?group=month` },
] as const

/** The URL wins (so a view can be linked); otherwise the default from Settings. */
function parseGroupMode(value: string | string[] | undefined, fallback: GroupMode): GroupMode {
  return GROUP_MODES.includes(value as GroupMode) ? (value as GroupMode) : fallback
}

type TaskListScreenProps = {
  searchParams: Promise<Record<string, string | string[] | undefined>>
}

export async function TaskListScreen({ searchParams }: TaskListScreenProps) {
  const [{ group }, data] = await Promise.all([searchParams, loadTaskScreenData()])
  const mode = parseGroupMode(group, data.preferences.groupBy)

  return (
    <TasksProvider tasks={data.tasks} lists={data.lists} today={data.today}>
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div className="flex flex-col gap-1.5">
          <p className="text-[13px] text-ink-muted">
            {format(parseISO(data.today), 'EEEE, d MMMM')}
          </p>
          <h1 className="text-[32px] leading-none font-semibold tracking-[-0.02em]">Tasks</h1>
        </div>
        <Segmented label="Group by" items={GROUP_ITEMS} value={mode} />
      </header>

      <TaskGroups mode={mode} />
    </TasksProvider>
  )
}

export function TaskListSkeleton() {
  return (
    <div aria-busy="true" aria-label="Loading tasks" className="flex animate-pulse flex-col gap-9">
      <div className="flex flex-col gap-2.5">
        <div className="h-3.5 w-36 rounded bg-sunken" />
        <div className="h-8 w-28 rounded-lg bg-sunken" />
      </div>
      {[0, 1].map((section) => (
        <div key={section} className="flex flex-col gap-4">
          <div className="h-3 w-20 rounded bg-sunken" />
          {[0, 1, 2].map((row) => (
            <div key={row} className="flex items-center gap-3.5">
              <div className="size-5 rounded-full bg-sunken" />
              <div
                className="h-3.5 flex-1 rounded bg-sunken"
                style={{ maxWidth: `${70 - row * 12}%` }}
              />
            </div>
          ))}
        </div>
      ))}
    </div>
  )
}
