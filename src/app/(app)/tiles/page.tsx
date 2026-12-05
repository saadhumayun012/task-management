import type { Metadata } from 'next'
import { Suspense } from 'react'

import { TilesScreen, TilesSkeleton } from '@/features/tasks/screens/tiles-screen'

export const metadata: Metadata = { title: 'Overview' }

export default function TilesPage() {
  return (
    <div className="mx-auto flex w-full max-w-[1080px] flex-col gap-8">
      <Suspense fallback={<TilesSkeleton />}>
        <TilesScreen />
      </Suspense>
    </div>
  )
}
