import type { Metadata } from 'next'
import { Suspense } from 'react'

import { TaskListScreen, TaskListSkeleton } from '@/features/tasks/screens/task-list-screen'

export const metadata: Metadata = { title: 'Tasks' }

export default function TasksPage({ searchParams }: PageProps<'/'>) {
  return (
    <div className="mx-auto flex w-full max-w-[680px] flex-col gap-9">
      <Suspense fallback={<TaskListSkeleton />}>
        <TaskListScreen searchParams={searchParams} />
      </Suspense>
    </div>
  )
}
