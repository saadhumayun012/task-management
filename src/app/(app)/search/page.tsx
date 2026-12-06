import type { Metadata } from 'next'
import { Suspense } from 'react'

import { SearchScreen } from '@/features/search/screens/search-screen'
import { PageCard, PanelSkeleton } from '@/shared/ui'

export const metadata: Metadata = { title: 'Search' }

export default function SearchPage() {
  return (
    <PageCard className="max-w-[640px]">
      <Suspense fallback={<PanelSkeleton label="Loading search" />}>
        <SearchScreen />
      </Suspense>
    </PageCard>
  )
}
