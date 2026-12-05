import { Suspense } from 'react'

import { NewTaskScreen, TaskEditorSkeleton } from '@/features/tasks/screens/task-editor-screens'
import { RouteModal } from '@/shared/ui'

export default function NewTaskModal() {
  return (
    <RouteModal label="New task">
      <Suspense fallback={<TaskEditorSkeleton />}>
        <NewTaskScreen />
      </Suspense>
    </RouteModal>
  )
}
