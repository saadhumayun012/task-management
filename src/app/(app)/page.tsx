import type { Metadata } from 'next'
import { Suspense } from 'react'

import { TaskListScreen, TaskListSkeleton } from '@/features/tasks/screens/task-list-screen'

export const metadata: Metadata = { title: 'Tasks' }

export default function TasksPage({ searchParams }: PageProps<'/'>) {
  return (
    // Width follows the layout (rows vs. a grid of cards), so the screen sets it.
    <Suspense fallback={<TaskListSkeleton />}>
      <TaskListScreen searchParams={searchParams} />
    </Suspense>
  )
}
