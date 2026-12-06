import { Suspense } from 'react'

import { TrashScreen } from '@/features/tasks/screens/trash-screen'
import { PanelSkeleton, RouteModal } from '@/shared/ui'

export default function TrashModal() {
  return (
    <RouteModal label="Trash" className="sm:max-w-[560px]">
      <Suspense fallback={<PanelSkeleton label="Loading trash" />}>
        <TrashScreen />
      </Suspense>
    </RouteModal>
  )
}
