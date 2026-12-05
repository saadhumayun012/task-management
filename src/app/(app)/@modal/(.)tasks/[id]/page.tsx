import { Suspense } from 'react'

import { TaskDetailScreen, TaskEditorSkeleton } from '@/features/tasks/screens/task-editor-screens'
import { RouteModal } from '@/shared/ui'

export default function TaskModal({ params }: PageProps<'/tasks/[id]'>) {
  return (
    <RouteModal label="Task">
      <Suspense fallback={<TaskEditorSkeleton />}>
        <TaskDetailScreen params={params} />
      </Suspense>
    </RouteModal>
  )
}
