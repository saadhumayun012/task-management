import type { Metadata } from 'next'
import { Suspense } from 'react'

import {
  NotificationsScreen,
  NotificationsSkeleton,
} from '@/features/notifications/screens/notifications-screen'
import { PageCard } from '@/shared/ui'

export const metadata: Metadata = { title: 'Notifications' }

export default function NotificationsPage() {
  return (
    <PageCard className="max-w-[520px]">
      <Suspense fallback={<NotificationsSkeleton />}>
        <NotificationsScreen />
      </Suspense>
    </PageCard>
  )
}
