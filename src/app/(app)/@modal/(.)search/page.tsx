import { Suspense } from 'react'

import { SearchScreen } from '@/features/search/screens/search-screen'
import { PanelSkeleton, RouteModal } from '@/shared/ui'

export default function SearchModal() {
  return (
    <RouteModal label="Search" className="sm:max-w-[640px]">
      <Suspense fallback={<PanelSkeleton label="Loading search" />}>
        <SearchScreen />
      </Suspense>
    </RouteModal>
  )
}
