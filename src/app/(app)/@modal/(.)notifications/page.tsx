import { Suspense } from 'react'

import {
  NotificationsScreen,
  NotificationsSkeleton,
} from '@/features/notifications/screens/notifications-screen'
import { RouteModal } from '@/shared/ui'

export default function NotificationsModal() {
  return (
    <RouteModal label="Notifications" className="sm:max-w-[520px]">
      <Suspense fallback={<NotificationsSkeleton />}>
        <NotificationsScreen />
      </Suspense>
    </RouteModal>
  )
}
