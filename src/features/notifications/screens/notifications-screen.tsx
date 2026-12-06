import { requireOpenUser } from '@/features/privacy/server/lock'
import { getTimeZone } from '@/features/preferences/server/get-timezone'
import { todayIn } from '@/shared/lib/dates'

import { NotificationsPanel } from '../components/notifications-panel'
import { getInbox } from '../server/queries'

export async function NotificationsScreen() {
  const [user, timeZone] = await Promise.all([requireOpenUser(), getTimeZone()])
  if (!user) return null
  const items = await getInbox(user.id)

  return <NotificationsPanel items={items} today={todayIn(timeZone)} />
}
