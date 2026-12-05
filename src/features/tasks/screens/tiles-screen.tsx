import { TilesGrid } from '../components/tiles-grid'
import { TasksProvider } from '../components/tasks-provider'
import { loadTaskScreenData } from '../server/load-tasks'

export async function TilesScreen() {
  const data = await loadTaskScreenData()

  return (
    <TasksProvider tasks={data.tasks} lists={data.lists} today={data.today}>
      <h1 className="text-[32px] leading-none font-semibold tracking-[-0.02em]">Overview</h1>
      <TilesGrid />
    </TasksProvider>
  )
}

export function TilesSkeleton() {
  return (
    <div aria-busy="true" aria-label="Loading" className="flex animate-pulse flex-col gap-8">
      <div className="h-8 w-36 rounded-lg bg-sunken" />
      <div className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,300px),1fr))] gap-4">
        {[0, 1, 2, 3].map((tile) => (
          <div key={tile} className="h-44 rounded-[20px] bg-sunken" />
        ))}
      </div>
    </div>
  )
}
