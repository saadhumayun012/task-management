import type { Metadata } from 'next'
import { Suspense } from 'react'

import { TrashScreen } from '@/features/tasks/screens/trash-screen'
import { PageCard, PanelSkeleton } from '@/shared/ui'

export const metadata: Metadata = { title: 'Trash' }

export default function TrashPage() {
  return (
    <PageCard className="max-w-[560px]">
      <Suspense fallback={<PanelSkeleton label="Loading trash" />}>
        <TrashScreen />
      </Suspense>
    </PageCard>
  )
}
