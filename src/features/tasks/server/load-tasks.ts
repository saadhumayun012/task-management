import 'server-only'

import { requireOpenUser } from '@/features/privacy/server/lock'
import { getPreferences } from '@/features/preferences/server/get-preferences'
import { getTimeZone } from '@/features/preferences/server/get-timezone'
import { todayIn } from '@/shared/lib/dates'

import { getActiveTasks, getCompletedTasks, getLists } from './queries'

/**
 * Everything a task screen needs, fetched in parallel. `done` loads finished
 * tasks from every day instead of what's still open. Null behind a sealed
 * shield: nothing is sent.
 */
export async function loadTaskScreenData({ done = false } = {}) {
  const [user, timeZone] = await Promise.all([requireOpenUser(), getTimeZone()])
  if (!user) return null
  const [tasks, lists, preferences] = await Promise.all([
    done ? getCompletedTasks(user.id, timeZone) : getActiveTasks(user.id, timeZone),
    getLists(user.id),
    getPreferences(user.id),
  ])
  return { tasks, lists, preferences, today: todayIn(timeZone) }
}
