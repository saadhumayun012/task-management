import { Suspense } from 'react'

import { NotificationsScreen } from '@/features/notifications/screens/notifications-screen'
import { PanelSkeleton, RouteModal } from '@/shared/ui'

export default function NotificationsModal() {
  return (
    <RouteModal label="Notifications" className="sm:max-w-[520px]">
      <Suspense fallback={<PanelSkeleton label="Loading notifications" />}>
        <NotificationsScreen />
      </Suspense>
    </RouteModal>
  )
}
