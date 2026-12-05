import { webPushConfig } from '@/config/env'
import { requireUser } from '@/features/auth/server/session'
import { getTimeZone } from '@/features/preferences/server/get-timezone'
import { todayIn } from '@/shared/lib/dates'

import { NotificationsPanel } from '../components/notifications-panel'
import { getInbox } from '../server/queries'

export async function NotificationsScreen() {
  const [user, timeZone] = await Promise.all([requireUser(), getTimeZone()])
  const items = await getInbox(user.id)

  return (
    <NotificationsPanel
      items={items}
      today={todayIn(timeZone)}
      pushKey={webPushConfig?.publicKey ?? null}
    />
  )
}

export function NotificationsSkeleton() {
  return (
    <div
      aria-busy="true"
      aria-label="Loading notifications"
      className="flex animate-pulse flex-col gap-4 p-7"
    >
      <div className="h-6 w-36 rounded-lg bg-sunken" />
      <div className="h-14 rounded-2xl bg-sunken" />
      <div className="h-10 rounded-xl bg-sunken" />
    </div>
  )
}
