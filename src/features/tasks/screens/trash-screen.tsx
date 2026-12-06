import { requireOpenUser } from '@/features/privacy/server/lock'
import { getPreferences } from '@/features/preferences/server/get-preferences'

import { TrashPanel } from '../components/trash-panel'
import { getTrash } from '../server/trash'

export async function TrashScreen() {
  const user = await requireOpenUser()
  if (!user) return null
  const [items, preferences] = await Promise.all([getTrash(user.id), getPreferences(user.id)])
  return <TrashPanel items={items} retentionDays={preferences.trashRetentionDays} />
}
