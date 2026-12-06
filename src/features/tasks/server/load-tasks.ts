import 'server-only'

import { requireUser } from '@/features/auth/server/session'
import { getPreferences } from '@/features/preferences/server/get-preferences'
import { getTimeZone } from '@/features/preferences/server/get-timezone'
import { todayIn } from '@/shared/lib/dates'

import { getActiveTasks, getLists } from './queries'

/** Everything a task screen needs, fetched in parallel. */
export async function loadTaskScreenData() {
  const [user, timeZone] = await Promise.all([requireUser(), getTimeZone()])
  const [tasks, lists, preferences] = await Promise.all([
    getActiveTasks(user.id, timeZone),
    getLists(user.id),
    getPreferences(user.id),
  ])
  return { tasks, lists, preferences, today: todayIn(timeZone) }
}
