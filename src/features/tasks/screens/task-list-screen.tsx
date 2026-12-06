import { format, parseISO } from 'date-fns'

import { TaskViewPage } from '../components/task-view'
import { TasksProvider } from '../components/tasks-provider'
import { parseTaskView } from '../lib/task-view'
import { loadTaskScreenData } from '../server/load-tasks'

type TaskListScreenProps = {
  searchParams: Promise<Record<string, string | string[] | undefined>>
}

/** The one task page: list or grid, grouped and filtered as the URL says. */
export async function TaskListScreen({ searchParams }: TaskListScreenProps) {
  const params = await searchParams
  const data = await loadTaskScreenData({ done: params.status === 'done' })
  if (!data) return null // the shield is sealed
  // The URL wins (so a view can be linked); otherwise the defaults from Settings.
  const view = parseTaskView(params, {
    layout: data.preferences.defaultLayout,
    group: data.preferences.groupBy,
  })

  return (
    <TasksProvider tasks={data.tasks} lists={data.lists} today={data.today}>
      <TaskViewPage
        view={view}
        heading={
          <div className="flex flex-col gap-1.5">
            <p className="text-[13px] text-ink-muted">
              {format(parseISO(data.today), 'EEEE, d MMMM')}
            </p>
            <h1 className="text-[32px] leading-none font-semibold tracking-[-0.02em]">Tasks</h1>
          </div>
        }
      />
    </TasksProvider>
  )
}

export function TaskListSkeleton() {
  return (
    <div
      aria-busy="true"
      aria-label="Loading tasks"
      className="mx-auto flex w-full max-w-[680px] animate-pulse flex-col gap-9"
    >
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
