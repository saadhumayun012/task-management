import type { Metadata } from 'next'
import { Suspense } from 'react'

import { TaskDetailScreen, TaskEditorSkeleton } from '@/features/tasks/screens/task-editor-screens'
import { PageCard } from '@/shared/ui'

export const metadata: Metadata = { title: 'Task' }

/** Direct visits and refreshes land here; in-app clicks get the modal instead. */
export default function TaskPage({ params }: PageProps<'/tasks/[id]'>) {
  return (
    <PageCard>
      <Suspense fallback={<TaskEditorSkeleton />}>
        <TaskDetailScreen params={params} />
      </Suspense>
    </PageCard>
  )
}
