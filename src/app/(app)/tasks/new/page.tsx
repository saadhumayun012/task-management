import type { Metadata } from 'next'
import { Suspense } from 'react'

import { NewTaskScreen, TaskEditorSkeleton } from '@/features/tasks/screens/task-editor-screens'
import { PageCard } from '@/shared/ui'

export const metadata: Metadata = { title: 'New task' }

export default function NewTaskPage() {
  return (
    <PageCard>
      <Suspense fallback={<TaskEditorSkeleton />}>
        <NewTaskScreen />
      </Suspense>
    </PageCard>
  )
}
