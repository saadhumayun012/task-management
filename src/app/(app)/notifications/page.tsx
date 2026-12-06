import type { Metadata } from 'next'
import { Suspense } from 'react'

import { NotificationsScreen } from '@/features/notifications/screens/notifications-screen'
import { PageCard, PanelSkeleton } from '@/shared/ui'

export const metadata: Metadata = { title: 'Notifications' }

export default function NotificationsPage() {
  return (
    <PageCard className="max-w-[520px]">
      <Suspense fallback={<PanelSkeleton label="Loading notifications" />}>
        <NotificationsScreen />
      </Suspense>
    </PageCard>
  )
}
